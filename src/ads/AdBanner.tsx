import { useState } from 'react';
import { View } from 'react-native';

import { useStore } from '../state/store';
import { useAds } from './ads';
import { AD_UNITS } from './config';
import { sdk } from './sdk';

/** Anchored banner for menu screens. Takes no space until an ad has loaded. */
export function AdBanner() {
  const { initialised } = useAds();
  const [loaded, setLoaded] = useState(false);
  const premium = useStore((s) => s.premium);
  if (!sdk || !initialised || premium) return null;
  const { BannerAd, BannerAdSize } = sdk;
  return (
    <View style={{ alignItems: 'center', height: loaded ? undefined : 0, overflow: 'hidden' }}>
      <BannerAd
        unitId={AD_UNITS.banner}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdLoaded={() => setLoaded(true)}
        onAdFailedToLoad={() => setLoaded(false)}
      />
    </View>
  );
}
