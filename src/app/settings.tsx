import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, Switch, View } from 'react-native';

import { showPrivacyOptions, useAds } from '../ads/ads';
import { useT, type Key } from '../i18n';
import { resetProgress, updateSettings, useStore, type Settings } from '../state/store';
import { Button, Dialog, Icon, Row, Screen, Txt, type IconName } from '../ui/components';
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

const TOGGLE_ICONS: Record<Toggle, IconName> = {
  sound: 'volume-medium-outline',
  vibration: 'phone-portrait-outline',
  timer: 'time-outline',
  mistakeLimit: 'heart-outline',
  autoCheck: 'close-circle-outline',
  highlightAreas: 'grid-outline',
  highlightSame: 'copy-outline',
  highlightConflicts: 'alert-circle-outline',
  autoRemoveNotes: 'sparkles-outline',
  smartNotes: 'pencil-outline',
  hideUsedNumbers: 'eye-off-outline',
};

export default function SettingsScreen() {
  const t = useT();
  const theme = useTheme();
  const settings = useStore((s) => s.settings);
  const { privacyOptions } = useAds();
  const [confirming, setConfirming] = useState(false);
  const policyUrl: string | undefined = Constants.expoConfig?.extra?.privacyPolicyUrl;

  const icon = (name: IconName) => <Icon name={name} size={22} color={theme.ink} />;

  const toggles = (keys: Toggle[]) =>
    keys.map((key) => (
      <Row
        key={key}
        icon={icon(TOGGLE_ICONS[key])}
        label={t(key as Key)}
        right={
          <Switch
            accessibilityLabel={t(key as Key)}
            value={settings[key]}
            onValueChange={(value) => updateSettings({ [key]: value })}
            trackColor={{ true: theme.primary, false: theme.line }}
            thumbColor={theme.surface}
          />
        }
      />
    ));

  const heading = (key: Key) => (
    <View style={styles.heading}>
      <Txt size={13} muted bold>
        {t(key)}
      </Txt>
    </View>
  );

  return (
    <Screen title={t('settings')}>
      <View>
        <Row icon={icon('diamond-outline')} label={t('premium')} onPress={() => router.push('/premium')} />
        <Row icon={icon('stats-chart-outline')} label={t('stats')} onPress={() => router.push('/stats')} />
        <Row icon={icon('bulb-outline')} label={t('howTo')} onPress={() => router.push('/howto')} />

        {heading('appearance')}
        <View style={styles.pickers}>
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
        </View>

        {heading('feedback')}
        {toggles(SOUND)}
        {heading('gameplay')}
        {toggles(GAMEPLAY)}

        {heading('privacy')}
        <View style={styles.pickers}>
          <Txt size={13} muted>
            {t('privacySummary')}
          </Txt>
        </View>
        {policyUrl ? (
          <Row
            icon={icon('shield-checkmark-outline')}
            label={t('privacyPolicy')}
            onPress={() => Linking.openURL(policyUrl).catch(() => {})}
          />
        ) : null}
        {privacyOptions && <Row icon={icon('options-outline')} label={t('adChoices')} onPress={showPrivacyOptions} />}
        <Row icon={icon('document-text-outline')} label={t('licences')} onPress={() => router.push('/licences')} />
        <Row icon={icon('trash-outline')} label={t('reset')} onPress={() => setConfirming(true)} />
      </View>

      <Txt size={12} muted center>
        Sudoku {Constants.expoConfig?.version}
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
  heading: { paddingTop: 22, paddingBottom: 6 },
  pickers: { gap: 8, paddingBottom: 8 },
});
