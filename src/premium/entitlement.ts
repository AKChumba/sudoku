/** The subscription to create in Play Console, with one base plan per id below. */
export const PREMIUM_SKU = 'premium';

export const PLANS = ['weekly', 'monthly', 'yearly'] as const;
export type PlanId = (typeof PLANS)[number];

const WEEKS: Record<PlanId, number> = { weekly: 1, monthly: 365.25 / 12 / 7, yearly: 365.25 / 7 };

/** Percentage saved against paying weekly, from the real store prices. 0 when there is none. */
export function savingVsWeekly(plan: PlanId, price: number, weeklyPrice: number): number {
  if (!weeklyPrice || !price) return 0;
  return Math.max(0, Math.floor((1 - price / (weeklyPrice * WEEKS[plan])) * 100));
}

/** A pending payment (cash, slow methods) must not unlock anything yet. */
export function ownedPremium<T extends { productId: string; purchaseState: string }>(purchases: T[]): T | undefined {
  return purchases.find((p) => p.productId === PREMIUM_SKU && p.purchaseState === 'purchased');
}
