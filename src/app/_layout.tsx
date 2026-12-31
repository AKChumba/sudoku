import { Fraunces_600SemiBold, useFonts } from '@expo-google-fonts/fraunces';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { initAds, preloadAds } from '../ads/ads';
import { flush, hydrate, useStore } from '../state/store';
import { useTheme } from '../ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Layout() {
  const theme = useTheme();
  const ready = useStore((s) => s.ready);
  const [fontsLoaded, fontError] = useFonts({ Fraunces_600SemiBold });
  const show = ready && (fontsLoaded || !!fontError);

  useEffect(() => {
    hydrate();
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') {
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
    initAds();
  }, [show]);

  if (!show) return null;
  return (
    <SafeAreaProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg }, animation: 'fade' }} />
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
    </SafeAreaProvider>
  );
}
