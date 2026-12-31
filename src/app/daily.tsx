import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { dayKey, parseDayKey } from '../game/dates';
import { dailyLevel } from '../game/daily';
import { dailyStreakDays, solvedDailies, streaks } from '../game/stats';
import { useLanguage, useT } from '../i18n';
import { openDaily, useStore } from '../state/store';
import { Button, Card, IconButton, Screen, Txt } from '../ui/components';
import { useTheme } from '../ui/theme';

const LOCALES = { en: 'en-GB', ja: 'ja-JP', vi: 'vi-VN' } as const;
const MONTHS_BACK = 11;

export default function Daily() {
  const t = useT();
  const theme = useTheme();
  const locale = LOCALES[useLanguage()];
  const records = useStore((s) => s.records);
  const [today, setToday] = useState(() => dayKey(new Date()));
  const [selected, setSelected] = useState(today);
  const [offset, setOffset] = useState(0);
  useFocusEffect(useCallback(() => setToday(dayKey(new Date())), []));

  const solved = solvedDailies(records);
  const streak = streaks(dailyStreakDays(records), today);
  const now = parseDayKey(today);
  const first = new Date(now.getFullYear(), now.getMonth() - offset, 1, 12);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7; // Monday-first grid

  const play = () => {
    openDaily(selected);
    router.push({ pathname: '/game', params: { slot: selected } });
  };

  return (
    <Screen title={t('daily')} banner tabs>
      <View style={styles.row}>
        {[
          [t('streak'), streak.current],
          [t('bestStreak'), streak.best],
          [t('solved'), solved.size],
        ].map(([label, value]) => (
          <View key={label} style={styles.flex}>
            <Card>
              <Txt display size={26} center>
                {value}
              </Txt>
              <Txt size={12} muted center>
                {label}
              </Txt>
            </Card>
          </View>
        ))}
      </View>

      <Card>
        <View style={styles.month}>
          {offset < MONTHS_BACK ? (
            <IconButton icon="chevron-back" label={t('month')} onPress={() => setOffset(offset + 1)} />
          ) : (
            <View style={styles.spacer} />
          )}
          <Txt display size={20}>
            {first.toLocaleDateString(locale, { month: 'long', year: 'numeric' })}
          </Txt>
          {offset > 0 ? (
            <IconButton icon="chevron-forward" label={t('month')} onPress={() => setOffset(offset - 1)} />
          ) : (
            <View style={styles.spacer} />
          )}
        </View>
        <View style={styles.grid}>
          {Array.from({ length: lead }, (_, i) => (
            <View key={`pad${i}`} style={styles.day} />
          ))}
          {Array.from({ length: days }, (_, i) => {
            const key = dayKey(new Date(first.getFullYear(), first.getMonth(), i + 1, 12));
            const future = key > today;
            const done = solved.has(key);
            return (
              <View key={key} style={styles.day}>
                <Pressable
                  disabled={future}
                  onPress={() => setSelected(key)}
                  accessibilityRole="button"
                  accessibilityLabel={done ? `${key}, ${t('solved')}` : key}
                  style={[
                    styles.dot,
                    done && { backgroundColor: theme.primary },
                    selected === key && { borderColor: theme.accent, borderWidth: 2.5 },
                  ]}>
                  <Txt colour={done ? theme.onPrimary : future ? theme.line : theme.ink} bold={key === today}>
                    {i + 1}
                  </Txt>
                </Pressable>
              </View>
            );
          })}
        </View>
      </Card>

      <Txt muted center>
        {parseDayKey(selected).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })} ·{' '}
        {t(dailyLevel(selected))}
      </Txt>
      {solved.has(selected) ? (
        <Txt display size={20} center>
          {t('solved')} ✓
        </Txt>
      ) : (
        <Button label={t('start')} icon="play" onPress={play} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
  month: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  spacer: { width: 48, height: 48 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  day: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  dot: { width: '86%', aspectRatio: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
});
