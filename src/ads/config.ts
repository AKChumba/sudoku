import Constants from 'expo-constants';

import { sdk } from './sdk';

type Units = { banner?: string; interstitial?: string; rewarded?: string };

// Injected at build time by app.config.ts from environment variables.
const configured: Units = Constants.expoConfig?.extra?.adUnits ?? {};

/**
 * Debug builds always use Google's test units so development can never generate
 * invalid traffic. Release builds use the configured units, or the test units
 * when none are configured.
 */
const pick = (id: string | undefined, test = '') => (__DEV__ || !id ? test : id);

export const AD_UNITS = {
  banner: pick(configured.banner, sdk?.TestIds.ADAPTIVE_BANNER),
  interstitial: pick(configured.interstitial, sdk?.TestIds.INTERSTITIAL),
  rewarded: pick(configured.rewarded, sdk?.TestIds.REWARDED),
};
