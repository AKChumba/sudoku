// Google Play Billing for the Premium subscription. What the player owns is
// cached on the device, so Premium keeps working offline.
import { requireOptionalNativeModule } from 'expo';
import { useSyncExternalStore } from 'react';

import { setPremium } from '../state/store';
import { ownedPremium, PLANS, PREMIUM_SKU, type PlanId } from './entitlement';

export type Plan = { id: PlanId; displayPrice: string; price: number; offerToken: string };

type Status = {
  /** Plans on sale, with prices already formatted in the player's currency. */
  plans: Plan[];
  busy: boolean;
  notice: 'premiumPending' | 'premiumError' | 'premiumNone' | null;
};

let status: Status = { plans: [], busy: false, notice: null };
const listeners = new Set<() => void>();
const update = (patch: Partial<Status>) => {
  status = { ...status, ...patch };
  listeners.forEach((l) => l());
};

export const usePremiumStore = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
  );

/** Expo Go has no billing code, so the library is only loaded in real builds. */
const iap: typeof import('expo-iap') | null = requireOptionalNativeModule('ExpoIap') ? require('expo-iap') : null;
export const billingSupported = !!iap;

let connecting: Promise<boolean> | null = null;

function connect(): Promise<boolean> {
  if (!iap) return Promise.resolve(false);
  connecting ??= (async () => {
    try {
      await iap.initConnection();
      iap.purchaseUpdatedListener(async (purchase) => {
        if (purchase.productId !== PREMIUM_SKU) return;
        if (!ownedPremium([purchase])) return update({ busy: false, notice: 'premiumPending' });
        setPremium(true);
        update({ busy: false, notice: null });
        // Google refunds purchases that are not acknowledged within three days.
        await iap.finishTransaction({ purchase, isConsumable: false }).catch(() => {});
      });
      iap.purchaseErrorListener((error) => {
        update({ busy: false, notice: error.code === iap.ErrorCode.UserCancelled ? null : 'premiumError' });
        if (error.code === iap.ErrorCode.AlreadyOwned) refreshPremium();
      });
      return true;
    } catch (e) {
      console.warn('Billing unavailable', e);
      connecting = null;
      return false;
    }
  })();
  return connecting;
}

/**
 * Asks Play what is owned. A successful answer is authoritative (it also removes
 * refunded purchases); a failed one leaves the cached value alone.
 */
export async function refreshPremium(): Promise<boolean> {
  if (!(await connect())) return false;
  try {
    const purchase = ownedPremium((await iap!.getAvailablePurchases()) ?? []);
    setPremium(!!purchase);
    if (purchase) await iap!.finishTransaction({ purchase, isConsumable: false }).catch(() => {});
    return !!purchase;
  } catch (e) {
    console.warn('Could not check purchases', e);
    return false;
  }
}

export async function loadPlans() {
  if (!(await connect())) return;
  try {
    const products = await iap!.fetchProducts({ skus: [PREMIUM_SKU], type: 'subs' });
    const product = products?.[0];
    const offers = product && 'subscriptionOffers' in product ? (product.subscriptionOffers ?? []) : [];
    const plans = PLANS.flatMap((id) => {
      // The base plan's own price, not a trial or discount layered on top of it.
      const of = offers.filter((o) => o.basePlanIdAndroid === id);
      const offer = of.find((o) => o.id === id) ?? of[0];
      return offer?.offerTokenAndroid
        ? [{ id, displayPrice: offer.displayPrice, price: offer.price, offerToken: offer.offerTokenAndroid }]
        : [];
    });
    update({ plans });
  } catch (e) {
    console.warn('Could not load the plans', e);
  }
}

export async function buyPremium(plan: Plan) {
  update({ busy: true, notice: null });
  if (!(await connect())) return update({ busy: false, notice: 'premiumError' });
  try {
    await iap!.requestPurchase({
      type: 'subs',
      request: {
        google: { skus: [PREMIUM_SKU], subscriptionOffers: [{ sku: PREMIUM_SKU, offerToken: plan.offerToken }] },
      },
    });
  } catch (e) {
    const cancelled = (e as { code?: string })?.code === iap!.ErrorCode.UserCancelled;
    update({ busy: false, notice: cancelled ? null : 'premiumError' });
  }
}

export async function restorePremium() {
  update({ busy: true, notice: null });
  const owned = await refreshPremium();
  update({ busy: false, notice: owned ? null : 'premiumNone' });
}
