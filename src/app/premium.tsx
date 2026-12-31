import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { useT, type Key } from '../i18n';
import { savingVsWeekly, type PlanId } from '../premium/entitlement';
import { billingSupported, buyPremium, loadPlans, restorePremium, usePremiumStore } from '../premium/premium';
import { updateSettings, useStore } from '../state/store';
import { Button, Icon, Row, Screen, Txt, type IconName } from '../ui/components';
import { Segmented } from '../ui/Segmented';
import { COLOURS, useTheme, type Colour } from '../ui/theme';

const GOLD = '#FFB81C';
const GOLD_SOFT = '#FFE9AE';
const GOLD_INK = '#5A2A00';

const BENEFITS: { icon: IconName; label: Key }[] = [
  { icon: 'ban-outline', label: 'premiumNoAds' },
  { icon: 'bulb-outline', label: 'premiumHints' },
  { icon: 'heart-outline', label: 'premiumLives' },
  { icon: 'color-palette-outline', label: 'premiumColours' },
];

const NAMES: Record<PlanId, Key> = { weekly: 'week', monthly: 'month', yearly: 'year' };

const open = (url: string) => Linking.openURL(url).catch(() => {});

export default function Premium() {
  const t = useT();
  const theme = useTheme();
  const premium = useStore((s) => s.premium);
  const colour = useStore((s) => s.settings.colour);
  const { plans, busy, notice } = usePremiumStore();
  const [chosen, setChosen] = useState<PlanId>('yearly');
  const plan = plans.find((p) => p.id === chosen) ?? plans[0];
  const weekly = plans.find((p) => p.id === 'weekly')?.price ?? 0;
  const { privacyPolicyUrl, termsUrl } = Constants.expoConfig?.extra ?? {};
  const manageUrl = `https://play.google.com/store/account/subscriptions?sku=premium&package=${Constants.expoConfig?.android?.package}`;

  useEffect(() => {
    loadPlans();
  }, []);

  return (
    <Screen title="">
      <View style={styles.title}>
        <MaterialCommunityIcons name="crown" size={34} color={GOLD} />
        <Txt display size={28}>
          {t('premium')}
        </Txt>
      </View>
      {premium && (
        <Txt center bold>
          {t('premiumOwned')}
        </Txt>
      )}

      <View style={[styles.benefits, { borderColor: theme.line }]}>
        {BENEFITS.map(({ icon, label }) => (
          <Row key={label} icon={<Icon name={icon} size={24} color={theme.ink} />} label={t(label)} />
        ))}
      </View>

      {premium ? (
        <>
          <Txt bold>{t('colour')}</Txt>
          <Segmented<Colour>
            value={colour}
            onChange={(value) => updateSettings({ colour: value })}
            options={COLOURS.map((value) => ({ value, label: t(value) }))}
          />
          <Button label={t('manageSub')} variant="secondary" onPress={() => open(manageUrl)} />
        </>
      ) : plan ? (
        <>
          <View style={styles.plans}>
            {plans.map((p) => {
              const active = p.id === plan.id;
              const saving = savingVsWeekly(p.id, p.price, weekly);
              return (
                <Pressable
                  key={p.id}
                  onPress={() => setChosen(p.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.plan,
                    { borderColor: active ? GOLD : theme.line, backgroundColor: active ? GOLD_SOFT : theme.surface },
                  ]}>
                  <Txt size={14} bold center colour={active ? GOLD_INK : theme.ink}>
                    {t(NAMES[p.id])}
                  </Txt>
                  <Txt size={17} display center colour={active ? GOLD_INK : theme.ink}>
                    {p.displayPrice}
                  </Txt>
                  <Txt size={11} center colour={active ? GOLD_INK : theme.muted}>
                    {saving ? `${t('save')} ${saving}%` : ' '}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            disabled={busy}
            onPress={() => buyPremium(plan)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.subscribe, (pressed || busy) && { opacity: 0.7 }]}>
            <Txt size={18} display colour={GOLD_INK}>
              {t('subscribe')}
            </Txt>
          </Pressable>
          <Txt size={12} muted center>
            {t('premiumRenews')}
          </Txt>
        </>
      ) : (
        <Txt muted center>
          {t(billingSupported ? 'premiumLoading' : 'premiumUnavailable')}
        </Txt>
      )}

      {!premium && billingSupported && (
        <Button label={t('premiumRestore')} variant="plain" onPress={() => !busy && restorePremium()} />
      )}
      {notice && (
        <Txt muted center>
          {t(notice)}
        </Txt>
      )}
      <View style={styles.legal}>
        {privacyPolicyUrl ? <Button label={t('privacyPolicy')} variant="plain" onPress={() => open(privacyPolicyUrl)} /> : null}
        {termsUrl ? <Button label={t('terms')} variant="plain" onPress={() => open(termsUrl)} /> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  benefits: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 14 },
  plans: { flexDirection: 'row', gap: 10 },
  plan: { flex: 1, borderWidth: 1.5, borderRadius: 16, paddingVertical: 20, paddingHorizontal: 4, gap: 8 },
  subscribe: { minHeight: 56, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: GOLD },
  legal: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
});
