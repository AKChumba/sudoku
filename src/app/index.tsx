import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { dayKey } from '../game/dates';
import { dailyLevel } from '../game/daily';
import { LEVELS, type Level } from '../game/engine';
import { dailyStreakDays, formatTime, solvedDailies, streaks } from '../game/stats';
import { useLanguage, useT } from '../i18n';
import { startClassic, useStore } from '../state/store';
import { Button, Card, Dialog, Icon, Screen, Txt, type IconName } from '../ui/components';
import { useTheme } from '../ui/theme';

const LOCALES = { en: 'en-GB', ja: 'ja-JP', vi: 'vi-VN' } as const;

export default function Home() {
  const t = useT();
  const theme = useTheme();
  const language = useLanguage();
  const current = useStore((s) => s.games.classic);
  const records = useStore((s) => s.records);
  const timerOn = useStore((s) => s.settings.timer);
  const [picking, setPicking] = useState(false);
  const [today, setToday] = useState(() => dayKey(new Date()));
  // The app can stay open across midnight.
  useFocusEffect(useCallback(() => setToday(dayKey(new Date())), []));

  const streak = streaks(dailyStreakDays(records), today);
  const dailyDone = solvedDailies(records).has(today);
  const dateLabel = new Date().toLocaleDateString(LOCALES[language], { weekday: 'long', day: 'numeric', month: 'long' });

  const start = (level: Level) => {
    setPicking(false);
    startClassic(level);
    router.push({ pathname: '/game', params: { slot: 'classic' } });
  };

  const links: { icon: IconName; label: string; href: '/stats' | '/settings' | '/howto' }[] = [
    { icon: 'stats-chart-outline', label: t('stats'), href: '/stats' },
    { icon: 'options-outline', label: t('settings'), href: '/settings' },
    { icon: 'help-circle-outline', label: t('howTo'), href: '/howto' },
  ];

  return (
    <Screen banner>
      <View style={styles.brand}>
        <View style={styles.mark}>
          {[1, 0, 1, 1, 2, 0, 1, 0, 1].map((kind, i) => (
            <View
              key={i}
              style={[
                styles.tile,
                { backgroundColor: kind === 1 ? theme.primary : kind === 2 ? theme.accent : theme.line },
              ]}
            />
          ))}
        </View>
        <Txt size={13} muted bold>
          KITOCHA GAMES
        </Txt>
        <Txt display size={40}>
          Sudoku
        </Txt>
        <Txt muted center>
          {t('tagline')}
        </Txt>
      </View>

      <Card onPress={() => router.push('/daily')}>
        <View style={styles.row}>
          <View style={styles.flex}>
            <Txt size={13} muted bold>
              {dateLabel}
            </Txt>
            <Txt display size={22}>
              {t('daily')}
            </Txt>
            <Txt muted>
              {t(dailyLevel(today))} · {dailyDone ? t('dailySolved') : t('dailyPlay')}
            </Txt>
          </View>
          <View style={styles.streak}>
            <Icon name={dailyDone ? 'checkmark-circle' : 'flame'} size={28} color={theme.accent} />
            <Txt display size={24}>
              {streak.current}
            </Txt>
            <Txt size={11} muted>
              {t('streak')}
            </Txt>
          </View>
        </View>
      </Card>

      {current && (
        <Button
          label={`${t('continue')} · ${t(current.level)}${timerOn ? ` · ${formatTime(current.seconds)}` : ''}`}
          icon="play"
          onPress={() => router.push({ pathname: '/game', params: { slot: 'classic' } })}
        />
      )}
      <Button label={t('newGame')} variant={current ? 'secondary' : 'primary'} icon="add" onPress={() => setPicking(true)} />

      <View style={styles.links}>
        {links.map((link) => (
          <View key={link.href} style={styles.flex}>
            <Card onPress={() => router.push(link.href)}>
              <View style={styles.link}>
                <Icon name={link.icon} size={24} color={theme.primary} />
                <Txt size={13} center>
                  {link.label}
                </Txt>
              </View>
            </Card>
          </View>
        ))}
      </View>

      <Dialog
        visible={picking}
        title={current?.touched ? t('replaceTitle') : t('chooseLevel')}
        body={current?.touched ? t('replaceBody') : undefined}
        onDismiss={() => setPicking(false)}>
        {LEVELS.map((level) => (
          <Button key={level} label={t(level)} variant="secondary" onPress={() => start(level)} />
        ))}
        <Button label={t('cancel')} variant="plain" onPress={() => setPicking(false)} />
      </Dialog>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: 'center', gap: 2, paddingVertical: 12 },
  mark: { width: 54, flexDirection: 'row', flexWrap: 'wrap', gap: 3, marginBottom: 10 },
  tile: { width: 16, height: 16, borderRadius: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  streak: { alignItems: 'center', minWidth: 72 },
  links: { flexDirection: 'row', gap: 10 },
  link: { alignItems: 'center', gap: 6 },
});
