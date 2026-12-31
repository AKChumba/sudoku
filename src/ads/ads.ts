// Consent, SDK start-up and full-screen ads. Every path resolves: a missing
// network or a failed request must never block the game.
import { useSyncExternalStore } from 'react';
import type { InterstitialAd, RewardedAd } from 'react-native-google-mobile-ads';

import { getState, recordAdShown } from '../state/store';
import { AD_UNITS } from './config';
import { shouldShowInterstitial } from './policy';
import { sdk } from './sdk';

type AdsState = { initialised: boolean; rewardedReady: boolean; privacyOptions: boolean };

let state: AdsState = { initialised: false, rewardedReady: false, privacyOptions: false };
const listeners = new Set<() => void>();
const update = (patch: Partial<AdsState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

export const useAds = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );

type Slot<T> = { ad: T | null; loaded: boolean };
const interstitial: Slot<InterstitialAd> = { ad: null, loaded: false };
const rewarded: Slot<RewardedAd> = { ad: null, loaded: false };

function discard<T extends InterstitialAd | RewardedAd>(slot: Slot<T>) {
  slot.ad?.removeAllListeners();
  slot.ad?.destroy();
  slot.ad = null;
  slot.loaded = false;
  if (slot === (rewarded as unknown)) update({ rewardedReady: false });
}

function loadInterstitial() {
  if (!state.initialised || interstitial.ad) return;
  const ad = sdk!.InterstitialAd.createForAdRequest(AD_UNITS.interstitial);
  interstitial.ad = ad;
  ad.addAdEventListener(sdk!.AdEventType.LOADED, () => (interstitial.loaded = true));
  ad.addAdEventListener(sdk!.AdEventType.ERROR, () => discard(interstitial));
  ad.load();
}

function loadRewarded() {
  if (!state.initialised || rewarded.ad) return;
  const ad = sdk!.RewardedAd.createForAdRequest(AD_UNITS.rewarded);
  rewarded.ad = ad;
  ad.addAdEventListener(sdk!.RewardedAdEventType.LOADED, () => {
    rewarded.loaded = true;
    update({ rewardedReady: true });
  });
  ad.addAdEventListener(sdk!.AdEventType.ERROR, () => discard(rewarded));
  ad.load();
}

/** Retries anything that failed earlier, for example while offline. */
export function preloadAds() {
  loadInterstitial();
  loadRewarded();
}

let starting = false;

export async function initAds() {
  if (!sdk || state.initialised || starting || getState().premium) return;
  starting = true;
  try {
    try {
      // Shows Google's UMP form when the user's region requires it.
      await sdk!.AdsConsent.gatherConsent();
    } catch (e) {
      console.warn('Consent update failed', e);
    }
    // Falls back to the consent stored from a previous session.
    const info = await sdk!.AdsConsent.getConsentInfo();
    update({
      privacyOptions:
        info.privacyOptionsRequirementStatus ===
        sdk!.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
    });
    if (!info.canRequestAds) return;
    await sdk!.default().setRequestConfiguration({ maxAdContentRating: sdk!.MaxAdContentRating.PG });
    await sdk!.default().initialize();
    update({ initialised: true });
    preloadAds();
  } catch (e) {
    console.warn('Ads unavailable', e);
  } finally {
    starting = false;
  }
}

export async function showPrivacyOptions() {
  try {
    await sdk!.AdsConsent.showPrivacyOptionsForm();
  } catch (e) {
    console.warn('Privacy options unavailable', e);
  }
}

/** Resolves once the ad is closed, or at once if none is due or ready. */
export function maybeShowInterstitial(): Promise<void> {
  if (getState().premium) return Promise.resolve();
  const ad = interstitial.ad;
  if (!ad || !interstitial.loaded || !shouldShowInterstitial(getState().ads, Date.now())) {
    loadInterstitial();
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const done = () => {
      discard(interstitial);
      loadInterstitial();
      resolve();
    };
    ad.addAdEventListener(sdk!.AdEventType.OPENED, () => recordAdShown('interstitial'));
    ad.addAdEventListener(sdk!.AdEventType.CLOSED, done);
    ad.addAdEventListener(sdk!.AdEventType.ERROR, done);
    ad.show().catch(done);
  });
}

/** Resolves true only if the user actually earned the reward. */
export function showRewarded(): Promise<boolean> {
  const ad = rewarded.ad;
  if (!ad || !rewarded.loaded) {
    loadRewarded();
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    let earned = false;
    const done = () => {
      discard(rewarded);
      loadRewarded();
      resolve(earned);
    };
    ad.addAdEventListener(sdk!.RewardedAdEventType.EARNED_REWARD, () => (earned = true));
    ad.addAdEventListener(sdk!.AdEventType.OPENED, () => recordAdShown('rewarded'));
    ad.addAdEventListener(sdk!.AdEventType.CLOSED, done);
    ad.addAdEventListener(sdk!.AdEventType.ERROR, done);
    ad.show().catch(done);
  });
}
