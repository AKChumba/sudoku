import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { addDays, dayKey, parseDayKey } from '../game/dates';
import { LEVELS } from '../game/engine';
import { formatTime, levelStats, streaks, winDays, type Period } from '../game/stats';
import { useT, type Key } from '../i18n';
import { useStore } from '../state/store';
import { Card, Screen, Txt } from '../ui/components';
import { Segmented } from '../ui/Segmented';
import { useTheme } from '../ui/theme';

const PERIODS: Period[] = ['week', 'month', 'year', 'all'];

export default function Stats() {
  const t = useT();
  const theme = useTheme();
  const records = useStore((s) => s.records);
  const [period, setPeriod] = useState<Period>('all');
  const stats = levelStats(records, period);
  const today = dayKey(new Date());
  const days = winDays(records);
  const streak = streaks(days, today);

  const week = Array.from({ length: 7 }, (_, i) => {
    const key = addDays(today, i - 6);
    return { key, count: days.filter((d) => d === key).length };
  });
  const peak = Math.max(1, ...week.map((d) => d.count));

  return (
    <Screen title={t('stats')} banner tabs>
      <View style={styles.row}>
        {[
          [t('streak'), streak.current],
          [t('bestStreak'), streak.best],
          [t('solved'), days.length],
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
        <Txt bold>{t('last7')}</Txt>
        <View style={styles.chart}>
          {week.map((d) => (
            <View key={d.key} style={styles.bar}>
              <Txt size={12} muted>
                {d.count || ''}
              </Txt>
              <View
                style={{
                  width: '60%',
                  height: 4 + (d.count / peak) * 70,
                  borderRadius: 4,
                  backgroundColor: d.count ? theme.primary : theme.line,
                }}
              />
              <Txt size={12} muted>
                {parseDayKey(d.key).getDate()}
              </Txt>
            </View>
          ))}
        </View>
      </Card>

      <Segmented value={period} onChange={setPeriod} options={PERIODS.map((p) => ({ value: p, label: t(p) }))} />

      {LEVELS.map((level) => {
        const s = stats[level];
        return (
          <Card key={level}>
            <Txt display size={20}>
              {t(level)}
            </Txt>
            <View style={styles.row}>
              {(
                [
                  ['played', s.started],
                  ['winRate', s.started ? `${Math.round(s.winRate * 100)}%` : '–'],
                  ['bestTime', formatTime(s.best)],
                  ['avgTime', formatTime(s.average)],
                ] as [Key, string | number][]
              ).map(([label, value]) => (
                <View key={label} style={styles.flex}>
                  <Txt size={18} bold>
                    {value}
                  </Txt>
                  <Txt size={11} muted>
                    {t(label)}
                  </Txt>
                </View>
              ))}
            </View>
          </Card>
        );
      })}

      <Card>
        <Txt bold>{t('recent')}</Txt>
        {records.length === 0 && <Txt muted>{t('noGames')}</Txt>}
        {records.slice(0, 15).map((r) => (
          <View key={r.id} style={styles.history}>
            <View style={styles.flex}>
              <Txt>
                {t(r.level)}
                {r.daily ? ` · ${r.daily}` : ''}
              </Txt>
              <Txt size={12} muted>
                {dayKey(new Date(r.endedAt))} · {t(r.outcome)}
              </Txt>
            </View>
            <Txt bold colour={r.outcome === 'won' ? theme.primary : theme.muted}>
              {formatTime(r.seconds)}
            </Txt>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
  chart: { flexDirection: 'row', alignItems: 'flex-end' },
  bar: { flex: 1, alignItems: 'center', gap: 4 },
  history: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
});
