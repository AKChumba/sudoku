// Offline persistence. Everything lives on the device; there is no account or server.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { emptyAdHistory, type AdHistory } from '../ads/policy';
import { dayKey } from '../game/dates';
import { generateDaily, dailyLevel } from '../game/daily';
import { generatePuzzle, type Level } from '../game/engine';
import { createGame, type Game } from '../game/session';
import type { GameRecord, Outcome } from '../game/stats';

export type Settings = {
  theme: 'system' | 'light' | 'dark';
  language: 'system' | 'en' | 'ja' | 'vi';
  sound: boolean;
  vibration: boolean;
  timer: boolean;
  mistakeLimit: boolean;
  autoCheck: boolean;
  highlightAreas: boolean;
  highlightSame: boolean;
  highlightConflicts: boolean;
  autoRemoveNotes: boolean;
  smartNotes: boolean;
  hideUsedNumbers: boolean;
  /** Accent colour; anything but blue needs Premium. */
  colour: 'blue' | 'teal' | 'violet' | 'rose';
};

export const defaultSettings: Settings = {
  theme: 'light',
  language: 'system',
  sound: true,
  vibration: true,
  timer: true,
  mistakeLimit: true,
  autoCheck: true,
  highlightAreas: true,
  highlightSame: true,
  highlightConflicts: true,
  autoRemoveNotes: true,
  smartNotes: false,
  hideUsedNumbers: true,
  colour: 'blue',
};

/** Slot "classic" holds the free-play game; every daily puzzle has its own date slot. */
export type Slot = 'classic' | (string & {});

type State = {
  ready: boolean;
  settings: Settings;
  games: Partial<Record<string, Game>>;
  records: GameRecord[];
  ads: AdHistory;
  /** Cached Play entitlement; see premium/premium.ts. */
  premium: boolean;
};

const KEYS = {
  settings: 'kitocha.settings.v2',
  games: 'kitocha.games',
  records: 'kitocha.records',
  ads: 'kitocha.ads',
  premium: 'kitocha.premium',
} as const;
type Key = keyof typeof KEYS;

const MAX_RECORDS = 5000;

let state: State = {
  ready: false,
  settings: defaultSettings,
  games: {},
  records: [],
  ads: emptyAdHistory,
  premium: false,
};

const listeners = new Set<() => void>();
const dirty = new Set<Key>();
let timer: ReturnType<typeof setTimeout> | null = null;
let writing: Promise<void> = Promise.resolve();

/** Writes pending changes now. Writes are chained so they can never land out of order. */
export function flush(): Promise<void> {
  if (timer) clearTimeout(timer);
  timer = null;
  const keys = [...dirty];
  dirty.clear();
  for (const key of keys) {
    const value = JSON.stringify(state[key]);
    writing = writing
      .then(() => AsyncStorage.setItem(KEYS[key], value))
      .catch((e) => {
        dirty.add(key);
        console.warn('Could not save', key, e);
      });
  }
  return writing;
}

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  for (const key of Object.keys(patch)) if (key in KEYS) dirty.add(key as Key);
  if (dirty.size && !timer) timer = setTimeout(flush, 250);
  listeners.forEach((l) => l());
}

export async function hydrate() {
  if (state.ready) return;
  const read = async <T>(key: Key, fallback: T): Promise<T> => {
    try {
      const raw = await AsyncStorage.getItem(KEYS[key]);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch (e) {
      console.warn('Could not read', key, e);
      return fallback;
    }
  };
  const [settings, games, records, ads, premium] = await Promise.all([
    read<Partial<Settings>>('settings', {}),
    read<State['games']>('games', {}),
    read<GameRecord[]>('records', []),
    read<Partial<AdHistory>>('ads', {}),
    read<boolean>('premium', false),
  ]);
  state = {
    ready: true,
    settings: { ...defaultSettings, ...settings },
    games,
    records,
    ads: { ...emptyAdHistory, ...ads },
    premium,
  };
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const getState = () => state;
export const useStore = <T>(select: (s: State) => T): T =>
  useSyncExternalStore(subscribe, () => select(state));

export const updateSettings = (patch: Partial<Settings>) =>
  set({ settings: { ...state.settings, ...patch } });

export const setPremium = (premium: boolean) => {
  if (premium !== state.premium) set({ premium });
};

const toRecord = (game: Game, outcome: Outcome): GameRecord => ({
  id: game.id,
  level: game.level,
  daily: game.daily,
  outcome,
  seconds: game.seconds,
  mistakes: game.mistakes,
  hints: game.hintsUsed,
  endedAt: new Date().toISOString(),
});

const addRecord = (game: Game, outcome: Outcome) => {
  if (state.records.some((r) => r.id === game.id)) return state.records;
  return [toRecord(game, outcome), ...state.records].slice(0, MAX_RECORDS);
};

const withoutSlot = (slot: Slot) => {
  const games = { ...state.games };
  delete games[slot];
  return games;
};

/** Closes a game: records it once, frees its slot and counts it towards the ad cap. */
export function finishGame(slot: Slot, outcome: Outcome) {
  const game = state.games[slot];
  if (!game) return;
  set({
    records: addRecord(game, outcome),
    games: withoutSlot(slot),
    ads: { ...state.ads, finishedSinceInterstitial: state.ads.finishedSinceInterstitial + 1 },
  });
}

export function saveGame(slot: Slot, game: Game) {
  if (state.games[slot]?.id === game.id) set({ games: { ...state.games, [slot]: game } });
}

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function startClassic(level: Level) {
  const old = state.games.classic;
  const records =
    old && old.touched
      ? addRecord(old, old.status === 'outOfLives' ? 'lost' : 'abandoned')
      : state.records;
  const game = createGame(newId(), level, null, generatePuzzle(level));
  set({ games: { ...state.games, classic: game }, records });
}

/** Starts the current free-play puzzle again from its givens. */
export function restartClassic() {
  const old = state.games.classic;
  if (!old) return;
  const records = old.touched ? addRecord(old, old.status === 'outOfLives' ? 'lost' : 'abandoned') : state.records;
  set({ games: { ...state.games, classic: createGame(newId(), old.level, null, old) }, records });
}

export function openDaily(date: string): Slot {
  if (!state.games[date]) {
    const game = createGame(newId(), dailyLevel(date), date, generateDaily(date));
    set({ games: { ...state.games, [date]: game } });
  }
  return date;
}

export const recordAdShown = (kind: 'interstitial' | 'rewarded') =>
  set({
    ads:
      kind === 'interstitial'
        ? { ...state.ads, finishedSinceInterstitial: 0, lastInterstitialAt: Date.now() }
        : { ...state.ads, lastRewardedAt: Date.now() },
  });

export function resetProgress() {
  set({ games: {}, records: [] });
}
