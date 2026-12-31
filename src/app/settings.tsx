import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, Switch, View } from 'react-native';

import { showPrivacyOptions, useAds } from '../ads/ads';
import { useT, type Key } from '../i18n';
import { resetProgress, updateSettings, useStore, type Settings } from '../state/store';
import { Button, Card, Dialog, Screen, Txt } from '../ui/components';
import { Segmented } from '../ui/Segmented';
import { useTheme } from '../ui/theme';

type Toggle = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];

const SOUND: Toggle[] = ['sound', 'vibration'];
const GAMEPLAY: Toggle[] = [
  'timer',
  'mistakeLimit',
  'autoCheck',
  'highlightAreas',
  'highlightSame',
  'highlightConflicts',
  'autoRemoveNotes',
  'smartNotes',
  'hideUsedNumbers',
];

export default function SettingsScreen() {
  const t = useT();
  const theme = useTheme();
  const settings = useStore((s) => s.settings);
  const { privacyOptions } = useAds();
  const [confirming, setConfirming] = useState(false);
  const policyUrl: string | undefined = Constants.expoConfig?.extra?.privacyPolicyUrl;

  const toggles = (title: Key, keys: Toggle[]) => (
    <Card>
      <Txt display size={20}>
        {t(title)}
      </Txt>
      {keys.map((key) => (
        <View key={key} style={styles.row}>
          <View style={styles.flex}>
            <Txt>{t(key as Key)}</Txt>
          </View>
          <Switch
            accessibilityLabel={t(key as Key)}
            value={settings[key]}
            onValueChange={(value) => updateSettings({ [key]: value })}
            trackColor={{ true: theme.primary, false: theme.line }}
            thumbColor={theme.surface}
          />
        </View>
      ))}
    </Card>
  );

  return (
    <Screen title={t('settings')}>
      <Card>
        <Txt display size={20}>
          {t('appearance')}
        </Txt>
        <Segmented
          value={settings.theme}
          onChange={(value) => updateSettings({ theme: value })}
          options={(['system', 'light', 'dark'] as const).map((v) => ({ value: v, label: t(v) }))}
        />
        <Txt bold>{t('language')}</Txt>
        <Segmented
          value={settings.language}
          onChange={(value) => updateSettings({ language: value })}
          options={[
            { value: 'system', label: t('system') },
            { value: 'en', label: 'English' },
            { value: 'ja', label: '日本語' },
            { value: 'vi', label: 'Tiếng Việt' },
          ]}
        />
      </Card>

      {toggles('feedback', SOUND)}
      {toggles('gameplay', GAMEPLAY)}

      <Card>
        <Txt display size={20}>
          {t('privacy')}
        </Txt>
        <Txt muted>{t('privacySummary')}</Txt>
        {policyUrl ? (
          <Button label={t('privacyPolicy')} variant="secondary" onPress={() => Linking.openURL(policyUrl).catch(() => {})} />
        ) : null}
        {privacyOptions && <Button label={t('adChoices')} variant="secondary" onPress={showPrivacyOptions} />}
        <Button label={t('licences')} variant="plain" onPress={() => router.push('/licences')} />
        <Button label={t('reset')} variant="plain" onPress={() => setConfirming(true)} />
      </Card>

      <Txt size={12} muted center>
        Kitocha Sudoku {Constants.expoConfig?.version} · © Kitocha Games
      </Txt>

      <Dialog visible={confirming} title={t('reset')} body={t('resetBody')} onDismiss={() => setConfirming(false)}>
        <Button
          label={t('delete')}
          onPress={() => {
            resetProgress();
            setConfirming(false);
          }}
        />
        <Button label={t('cancel')} variant="plain" onPress={() => setConfirming(false)} />
      </Dialog>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  flex: { flex: 1 },
});
