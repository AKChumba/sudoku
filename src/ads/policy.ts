// Interstitial frequency cap. Interstitials are only requested between games.
export const INTERSTITIAL_MIN_GAMES = 2;
export const INTERSTITIAL_MIN_GAP_MS = 3 * 60_000;
export const AFTER_REWARDED_GAP_MS = 60_000;

export type AdHistory = {
  finishedSinceInterstitial: number;
  lastInterstitialAt: number;
  lastRewardedAt: number;
};

export const emptyAdHistory: AdHistory = {
  finishedSinceInterstitial: 0,
  lastInterstitialAt: 0,
  lastRewardedAt: 0,
};

export const shouldShowInterstitial = (h: AdHistory, now: number): boolean =>
  h.finishedSinceInterstitial >= INTERSTITIAL_MIN_GAMES &&
  now - h.lastInterstitialAt >= INTERSTITIAL_MIN_GAP_MS &&
  now - h.lastRewardedAt >= AFTER_REWARDED_GAP_MS;
