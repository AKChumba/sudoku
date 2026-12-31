import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentProps } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { maybeShowInterstitial, showRewarded, useAds } from '../ads/ads';
import { candidates, DIGITS, isFull, type Pos } from '../game/engine';
import * as Session from '../game/session';
import { formatTime, levelStats } from '../game/stats';
import { useT, type Key } from '../i18n';
import { finishGame, getState, saveGame, startClassic, useStore } from '../state/store';
import { Board } from '../ui/Board';
import { Button, Dialog, IconButton, Txt } from '../ui/components';
import { feedback } from '../ui/feedback';
import { FONT, useTheme } from '../ui/theme';

type Result = { game: Session.Game; won: boolean; newBest: boolean };

export default function GameScreen() {
  const { slot = 'classic' } = useLocalSearchParams<{ slot?: string }>();
  const t = useT();
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const settings = useStore((s) => s.settings);
  const game = useStore((s) => s.games[slot]);
  const { rewardedReady } = useAds();
  const premium = useStore((s) => s.premium);

  const [selected, setSelected] = useState<Pos | null>(null);
  const [noteMode, setNoteMode] = useState(false);
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(true);
  const [hintOffer, setHintOffer] = useState(false);
  const [adFailed, setAdFailed] = useState(false);
  const [message, setMessage] = useState<Key | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const adShowing = useRef(false);
  const leaving = useRef(false);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      // A full-screen ad also backgrounds the app; that is not a pause.
      if (status !== 'active' && !adShowing.current) setPaused(true);
    });
    return () => subscription.remove();
  }, []);

  const running = !!game && game.status === 'playing' && focused && !paused && !hintOffer;
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const now = getState().games[slot];
      if (now && !adShowing.current && AppState.currentState === 'active') saveGame(slot, Session.tick(now));
    }, 1000);
    return () => clearInterval(id);
  }, [running, slot]);

  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => setMessage(null), 2500);
    return () => clearTimeout(id);
  }, [message]);

  const rules: Session.Rules = {
    mistakeLimit: settings.mistakeLimit,
    autoCheck: settings.autoCheck,
    autoRemoveNotes: settings.autoRemoveNotes,
  };

  const apply = (change: (g: Session.Game) => Session.Game, cue: 'tap' | 'note' = 'tap') => {
    const before = getState().games[slot];
    if (!before) return;
    const next = change(before);
    if (next === before) return;
    saveGame(slot, next);
    if (next.status === 'won') {
      const previousBest = levelStats(getState().records, 'all')[next.level].best;
      setResult({ game: next, won: true, newBest: previousBest !== null && next.seconds < previousBest });
      finishGame(slot, 'won');
      feedback('win');
      return;
    }
    feedback(next.mistakes > before.mistakes ? 'error' : cue);
    if (isFull(next.board) && !isFull(before.board)) setMessage('wrongSomewhere');
  };

  const endAsLost = () => {
    const now = getState().games[slot];
    if (!now) return;
    setResult({ game: now, won: false, newBest: false });
    finishGame(slot, 'lost');
  };

  const onDigit = (digit: number) => {
    if (!selected) return setMessage('selectCell');
    if (noteMode) {
      const now = getState().games[slot];
      const removing = now?.notes[selected.row][selected.col].includes(digit);
      if (settings.smartNotes && !removing && now && !candidates(now.board, selected).includes(digit)) return;
      apply((g) => Session.toggleNote(g, selected, digit), 'note');
    } else {
      apply((g) => Session.enterDigit(g, selected, digit, rules));
    }
  };

  const onHint = () => {
    if (!game) return;
    if (!selected || !Session.canHint(game, selected)) return setMessage('selectCell');
    if (premium && game.hintsLeft <= 0) return apply((g) => Session.applyHint(Session.grantHint(g), selected, rules));
    if (game.hintsLeft <= 0) {
      setAdFailed(false);
      return setHintOffer(true);
    }
    apply((g) => Session.applyHint(g, selected, rules));
  };

  const watchForReward = async (grant: (g: Session.Game) => Session.Game) => {
    adShowing.current = true;
    const earned = await showRewarded();
    adShowing.current = false;
    if (!earned) return setAdFailed(true);
    setHintOffer(false);
    apply(grant);
  };

  /** Leaving the result screen is the only place an interstitial can appear. */
  const leave = async (then: () => void) => {
    if (leaving.current) return;
    leaving.current = true;
    adShowing.current = true;
    await maybeShowInterstitial();
    adShowing.current = false;
    leaving.current = false;
    then();
  };

  const shown = game ?? result?.game;
  if (!shown) {
    return (
      <SafeAreaView style={[styles.screen, styles.centre, { backgroundColor: theme.bg }]}>
        <Button label={t('home')} onPress={() => router.dismissTo('/')} />
      </SafeAreaView>
    );
  }

  const landscape = width > height;
  const boardSize = Math.floor(
    landscape ? Math.min(height - 110, width * 0.55, 640) : Math.min(width - 20, height * 0.55, 640),
  );

  const placed = (digit: number) =>
    shown.board.reduce(
      (total, row, r) => total + row.filter((v, c) => v === digit && shown.solution[r][c] === digit).length,
      0,
    );
  const noteBlocked = (digit: number) =>
    noteMode && settings.smartNotes && !!selected && !candidates(shown.board, selected).includes(digit);

  const tool = (icon: ComponentProps<typeof MaterialCommunityIcons>['name'], label: string, onPress: () => void, active = false, badge?: string) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge}` : label}
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [styles.tool, pressed && { opacity: 0.5 }]}>
      <View style={[styles.toolIcon, { backgroundColor: active ? theme.primary : theme.soft }]}>
        <MaterialCommunityIcons name={icon} size={26} color={active ? theme.onPrimary : theme.ink} />
        {badge !== undefined && (
          <View style={[styles.badge, { backgroundColor: theme.primary }]}>
            <Text style={[styles.badgeText, { color: theme.onPrimary }]}>{badge}</Text>
          </View>
        )}
      </View>
      <Txt size={12} muted>
        {label}
      </Txt>
    </Pressable>
  );

  const info = (
    <View style={[styles.info, { width: boardSize }]}>
      <Txt size={14} muted bold>
        {t(shown.level)}
      </Txt>
      <Txt size={14} muted bold>
        {t('mistakes')} {shown.mistakes}
        {settings.mistakeLimit ? `/${shown.mistakeAllowance}` : ''}
      </Txt>
      <Txt size={14} muted bold>
        {settings.timer ? formatTime(shown.seconds) : ''}
      </Txt>
    </View>
  );

  const controls = (
    <View style={[styles.controls, { width: landscape ? Math.min(width - boardSize - 48, 420) : boardSize }]}>
      <View style={styles.tools}>
        {tool('undo', t('undo'), () => apply(Session.undo))}
        {tool('eraser', t('erase'), () =>
          selected ? apply((g) => Session.erase(g, selected, rules)) : setMessage('selectCell'),
        )}
        {tool('pencil-outline', t('notes'), () => setNoteMode((n) => !n), noteMode)}
        {tool('lightbulb-on-outline', t('hint'), onHint, false, premium ? '∞' : String(shown.hintsLeft))}
      </View>
      <View style={[styles.pad, { backgroundColor: theme.soft }]}>
        {DIGITS.map((digit) => {
          const used = settings.hideUsedNumbers && placed(digit) === 9;
          const disabled = used || noteBlocked(digit);
          return (
            <Pressable
              key={digit}
              disabled={disabled}
              onPress={() => onDigit(digit)}
              accessibilityRole="button"
              accessibilityLabel={String(digit)}
              style={({ pressed }) => [
                styles.key,
                landscape && styles.keyLandscape,
                { opacity: used ? 0 : disabled ? 0.3 : 1 },
                pressed && { backgroundColor: theme.same },
              ]}>
              <Text allowFontScaling={false} style={{ fontSize: 28, color: theme.primary, fontFamily: FONT.regular }}>
                {digit}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.bg }]}>
      <View style={styles.header}>
        <IconButton icon="chevron-back" label={t('back')} onPress={() => router.dismissTo('/')} />
        <Txt display size={20}>
          {shown.daily ?? 'Sudoku'}
        </Txt>
        <IconButton icon="pause" label={t('pause')} onPress={() => setPaused(true)} />
      </View>

      <ScrollView contentContainerStyle={[styles.body, landscape && styles.bodyLandscape]}>
        <View style={styles.centre}>
          {info}
          {/* The grid is hidden while paused so the clock cannot be gamed. */}
          <View style={{ opacity: paused ? 0 : 1 }}>
            <Board game={shown} selected={selected} settings={settings} size={boardSize} onSelect={setSelected} />
          </View>
          <View style={styles.message} accessibilityLiveRegion="polite">
            {message && (
              <Txt size={14} muted>
                {t(message)}
              </Txt>
            )}
          </View>
        </View>
        {controls}
      </ScrollView>

      <Dialog visible={paused && !result && focused} title={t('paused')} onDismiss={() => setPaused(false)}>
        <Button label={t('resume')} icon="play" onPress={() => setPaused(false)} />
        <Button label={t('settings')} variant="secondary" onPress={() => router.push('/settings')} />
        <Button label={t('home')} variant="plain" onPress={() => router.dismissTo('/')} />
      </Dialog>

      <Dialog
        visible={hintOffer && focused}
        title={t('outOfHints')}
        body={adFailed || !rewardedReady ? t('noAd') : t('outOfHintsBody')}
        onDismiss={() => setHintOffer(false)}>
        {rewardedReady && (
          <Button label={t('watchAd')} icon="play-circle-outline" onPress={() => watchForReward(Session.grantHint)} />
        )}
        <Button label={t('cancel')} variant="plain" onPress={() => setHintOffer(false)} />
      </Dialog>

      <Dialog
        visible={game?.status === 'outOfLives' && focused && !paused}
        title={t('outOfLives')}
        body={premium ? t('premiumContinue') : rewardedReady ? t('outOfLivesBody') : t('outOfLivesOffline')}
        onDismiss={() => router.dismissTo('/')}>
        {premium ? (
          <Button label={t('resume')} icon="play" onPress={() => apply(Session.grantExtraLife)} />
        ) : (
          rewardedReady && (
            <Button label={t('watchAd')} icon="play-circle-outline" onPress={() => watchForReward(Session.grantExtraLife)} />
          )
        )}
        <Button label={t('endGame')} variant="secondary" onPress={endAsLost} />
      </Dialog>

      <Dialog
        visible={!!result && focused}
        title={result?.won ? t('wonTitle') : t('outOfLives')}
        body={result?.won ? t(result.newBest ? 'newBest' : 'wonBody') : undefined}
        onDismiss={() => leave(() => router.dismissTo('/'))}>
        {result && (
          <View style={styles.summary}>
            {[
              [t('time'), formatTime(result.game.seconds)],
              [t('mistakes'), String(result.game.mistakes)],
              [t('hintsUsed'), String(result.game.hintsUsed)],
            ].map(([label, value]) => (
              <View key={label} style={styles.centre}>
                <Txt display size={24}>
                  {value}
                </Txt>
                <Txt size={12} muted>
                  {label}
                </Txt>
              </View>
            ))}
          </View>
        )}
        {result && !result.game.daily && (
          <Button
            label={t('newGame')}
            onPress={() =>
              leave(() => {
                startClassic(result.game.level);
                setSelected(null);
                setResult(null);
              })
            }
          />
        )}
        <Button label={t('home')} variant="secondary" onPress={() => leave(() => router.dismissTo('/'))} />
      </Dialog>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  centre: { alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  body: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 12 },
  bodyLandscape: { flexDirection: 'row', gap: 24 },
  info: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, paddingHorizontal: 2 },
  message: { height: 28, justifyContent: 'center' },
  controls: { gap: 16 },
  tools: { flexDirection: 'row', justifyContent: 'space-around' },
  tool: { alignItems: 'center', gap: 4, minWidth: 64 },
  toolIcon: { width: 54, height: 54, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -2, right: -4, minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { fontSize: 11, fontFamily: FONT.bold },
  pad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 2, borderRadius: 14, padding: 4 },
  key: { flexGrow: 1, flexBasis: 0, minHeight: 56, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  keyLandscape: { flexBasis: '30%' },
  summary: { flexDirection: 'row', justifyContent: 'space-around' },
});
