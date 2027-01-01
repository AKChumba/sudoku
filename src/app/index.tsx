import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState, type ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { dayKey } from '../game/dates';
import { dailyLevel } from '../game/daily';
import { LEVELS, type Level } from '../game/engine';
import { formatTime, solvedDailies } from '../game/stats';
import { useLanguage, useT, type Key } from '../i18n';
import { restartClassic, startClassic, useStore } from '../state/store';
import { Button, Dialog, Icon, IconButton, Row, Screen, Sheet, Txt } from '../ui/components';
import { useTheme } from '../ui/theme';

const LOCALES = { en: 'en-GB', ja: 'ja-JP', vi: 'vi-VN' } as const;

type Glyph = ComponentProps<typeof MaterialCommunityIcons>['name'];

const LEVEL_ICON: Record<Level, Glyph> = {
  easy: 'signal-cellular-1',
  medium: 'signal-cellular-2',
  hard: 'signal-cellular-3',
  expert: 'crown-outline',
};

const QUICK: { level: Level; title: Key; glyph: Glyph }[] = [
  { level: 'easy', title: 'warmUp', glyph: 'leaf' },
  { level: 'hard', title: 'challenge', glyph: 'lightning-bolt-outline' },
  { level: 'expert', title: 'brainBurner', glyph: 'fire' },
];

export default function Home() {
  const t = useT();
  const theme = useTheme();
  const language = useLanguage();
  const current = useStore((s) => s.games.classic);
  const records = useStore((s) => s.records);
  const timerOn = useStore((s) => s.settings.timer);
  const [picking, setPicking] = useState(false);
  const [asking, setAsking] = useState<Level | null>(null);
  const [today, setToday] = useState(() => dayKey(new Date()));
  // The app can stay open across midnight.
  useFocusEffect(useCallback(() => setToday(dayKey(new Date())), []));

  const dailyDone = solvedDailies(records).has(today);
  const dateLabel = new Date().toLocaleDateString(LOCALES[language], { day: 'numeric', month: 'short', year: 'numeric' });

  const openGame = () => router.push({ pathname: '/game', params: { slot: 'classic' } });
  const start = (level: Level) => {
    setPicking(false);
    setAsking(null);
    startClassic(level);
    openGame();
  };

  const glyph = (name: Glyph) => (
    <View style={[styles.glyph, { backgroundColor: theme.soft }]}>
      <MaterialCommunityIcons name={name} size={24} color={theme.primary} />
    </View>
  );

  return (
    <Screen banner tabs>
      <View style={styles.top}>
        <IconButton icon="settings-outline" label={t('settings')} onPress={() => router.push('/settings')} />
        <View style={styles.flex} />
        <IconButton icon="diamond-outline" label={t('premium')} onPress={() => router.push('/premium')} />
        <IconButton icon="trophy-outline" label={t('stats')} onPress={() => router.push('/stats')} />
        <IconButton icon="help-circle-outline" label={t('howTo')} onPress={() => router.push('/howto')} />
      </View>

      <View style={styles.brand}>
        <Txt display size={50}>
          sudoku.
        </Txt>
        <Txt muted center>
          {t('tagline')}
        </Txt>
      </View>

      <View style={styles.cards}>
        {QUICK.map(({ level, title, glyph: name }) => (
          <Pressable
            key={level}
            accessibilityRole="button"
            accessibilityLabel={`${t(title)}, ${t(level)}`}
            onPress={() => (current?.touched ? setAsking(level) : start(level))}
            style={({ pressed }) => [styles.card, { backgroundColor: theme.surface }, pressed && { opacity: 0.7 }]}>
            {glyph(name)}
            <Txt size={14} bold center>
              {t(title)}
            </Txt>
            <Txt size={12} muted>
              {t(level)}
            </Txt>
            <View style={[styles.pill, { backgroundColor: theme.primary }]}>
              <Txt size={13} bold colour={theme.onPrimary}>
                {t('play')}
              </Txt>
            </View>
          </Pressable>
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/daily')}
        style={({ pressed }) => [styles.daily, { backgroundColor: theme.primary }, pressed && { opacity: 0.8 }]}>
        <Icon name={dailyDone ? 'checkmark-circle' : 'calendar'} size={38} color={theme.onPrimary} />
        <View style={styles.flex}>
          <Txt size={18} bold colour={theme.onPrimary}>
            {t('daily')}
          </Txt>
          <Txt size={14} colour={theme.onPrimary}>
            {dateLabel} · {dailyDone ? t('dailySolved') : t(dailyLevel(today))}
          </Txt>
        </View>
        <View style={[styles.go, { backgroundColor: theme.surface }]}>
          <Icon name="chevron-forward" size={22} color={theme.primary} />
        </View>
      </Pressable>

      <View style={styles.spacer} />

      {current && (
        <Button
          variant="secondary"
          label={`${t('continue')} · ${t(current.level)}${timerOn ? ` · ${formatTime(current.seconds)}` : ''}`}
          icon="play"
          onPress={openGame}
        />
      )}
      <Button label={t('newGame')} onPress={() => setPicking(true)} />
      {!current && <Button label={t('howTo')} variant="secondary" onPress={() => router.push('/howto')} />}

      <Sheet visible={picking} title={t('newGame')} onDismiss={() => setPicking(false)}>
        {current?.touched && (
          <Txt size={13} muted center>
            {t('replaceBody')}
          </Txt>
        )}
        {LEVELS.map((level) => (
          <Row
            key={level}
            icon={glyph(LEVEL_ICON[level])}
            label={t(level)}
            onPress={() => start(level)}
            right={<View />}
          />
        ))}
        {current && (
          <Row
            icon={glyph('restart')}
            label={t('restart')}
            onPress={() => {
              setPicking(false);
              restartClassic();
              openGame();
            }}
            right={<View />}
          />
        )}
      </Sheet>

      <Dialog visible={!!asking} title={t('replaceTitle')} body={t('replaceBody')} onDismiss={() => setAsking(null)}>
        <Button label={t('start')} onPress={() => asking && start(asking)} />
        <Button label={t('cancel')} variant="plain" onPress={() => setAsking(null)} />
      </Dialog>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', marginHorizontal: -8, marginTop: -12 },
  flex: { flex: 1 },
  brand: { alignItems: 'center', paddingVertical: 8 },
  cards: { flexDirection: 'row', gap: 10 },
  card: { flex: 1, alignItems: 'center', gap: 6, borderRadius: 18, paddingVertical: 16, paddingHorizontal: 6, elevation: 3 },
  glyph: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  pill: { alignSelf: 'stretch', alignItems: 'center', borderRadius: 999, paddingVertical: 7, marginHorizontal: 8, marginTop: 'auto' },
  daily: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 18, padding: 16 },
  go: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  spacer: { flexGrow: 1, minHeight: 16 },
});
