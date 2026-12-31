// Statistics derived from finished-game records. The per-level aggregation follows
// FinbertMDS/sudoku-apps (MIT, packages/shared-utils/statsUtil.ts).
import { addDays, dayKey } from './dates.ts';
import { LEVELS, type Level } from './engine.ts';

export type Outcome = 'won' | 'lost' | 'abandoned';

export type GameRecord = {
  id: string;
  level: Level;
  daily: string | null;
  outcome: Outcome;
  seconds: number;
  mistakes: number;
  hints: number;
  endedAt: string;
};

export type Period = 'week' | 'month' | 'year' | 'all';

export type LevelStats = {
  started: number;
  won: number;
  winRate: number;
  best: number | null;
  average: number | null;
};

export function inPeriod(iso: string, period: Period, now = new Date()): boolean {
  if (period === 'all') return true;
  const date = new Date(iso);
  if (period === 'year') return date.getFullYear() === now.getFullYear();
  if (period === 'month') {
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  }
  // Weeks start on Monday.
  const monday = addDays(dayKey(now), -((now.getDay() + 6) % 7));
  return dayKey(date) >= monday;
}

export function levelStats(records: GameRecord[], period: Period, now = new Date()) {
  const filtered = records.filter((r) => inPeriod(r.endedAt, period, now));
  return Object.fromEntries(
    LEVELS.map((level) => {
      const games = filtered.filter((r) => r.level === level);
      const times = games.filter((r) => r.outcome === 'won').map((r) => r.seconds);
      const stats: LevelStats = {
        started: games.length,
        won: times.length,
        winRate: games.length ? times.length / games.length : 0,
        best: times.length ? Math.min(...times) : null,
        average: times.length ? Math.floor(times.reduce((a, b) => a + b, 0) / times.length) : null,
      };
      return [level, stats];
    }),
  ) as Record<Level, LevelStats>;
}

/** Current and best runs of consecutive days. A run stays alive until a full day is missed. */
export function streaks(days: Iterable<string>, today: string) {
  const set = new Set(days);
  let best = 0;
  for (const day of set) {
    if (set.has(addDays(day, -1))) continue;
    let length = 1;
    while (set.has(addDays(day, length))) length++;
    best = Math.max(best, length);
  }
  let cursor = set.has(today) ? today : addDays(today, -1);
  let current = 0;
  while (set.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }
  return { current, best };
}

export const winDays = (records: GameRecord[]) =>
  records.filter((r) => r.outcome === 'won').map((r) => dayKey(new Date(r.endedAt)));

export const solvedDailies = (records: GameRecord[]) =>
  new Set(records.filter((r) => r.outcome === 'won' && r.daily).map((r) => r.daily!));

/** Daily streak only counts puzzles solved on their own date. */
export const dailyStreakDays = (records: GameRecord[]) =>
  records
    .filter((r) => r.outcome === 'won' && r.daily === dayKey(new Date(r.endedAt)))
    .map((r) => r.daily!);

export function formatTime(seconds: number | null): string {
  if (seconds === null) return '–';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = String(seconds % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}
