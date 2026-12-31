import { Montserrat_400Regular } from '@expo-google-fonts/montserrat/400Regular';
import { Montserrat_600SemiBold } from '@expo-google-fonts/montserrat/600SemiBold';
import { Montserrat_700Bold } from '@expo-google-fonts/montserrat/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { initAds, preloadAds } from '../ads/ads';
import { refreshPremium } from '../premium/premium';
import { flush, hydrate, useStore } from '../state/store';
import { useTheme } from '../ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Layout() {
  const theme = useTheme();
  const ready = useStore((s) => s.ready);
  const [fontsLoaded, fontError] = useFonts({ Montserrat_400Regular, Montserrat_600SemiBold, Montserrat_700Bold });
  const show = ready && (fontsLoaded || !!fontError);

  useEffect(() => {
    hydrate();
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') {
        refreshPremium();
        initAds();
        preloadAds();
      } else {
        flush();
      }
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!show) return;
    SplashScreen.hideAsync().catch(() => {});
    // Ask Play first, so a returning Premium player never sees an ad.
    refreshPremium().finally(initAds);
  }, [show]);

  if (!show) return null;
  return (
    <SafeAreaProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg }, animation: 'fade' }} />
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
    </SafeAreaProvider>
  );
}
