import { api } from './api';

/**
 * StoreKit layer (react-native-iap). Products must first be created in
 * App Store Connect and mirrored in the `products` table. Until then every
 * call reports unavailable honestly — a purchase is never faked, and nothing
 * is granted before the server verifies the transaction with Apple.
 */
export const PRODUCT_IDS = {
  seasonPass: 'com.sultan509.aivrr.season.lastsignal',
  premiumMonthly: 'com.sultan509.aivrr.premium.monthly',
  premiumYearly: 'com.sultan509.aivrr.premium.yearly',
} as const;

export async function purchase(productId: string): Promise<{ ok: boolean; reason?: string }> {
  try {
    const iap = await import('react-native-iap');
    await iap.initConnection();
    const products = await iap.getProducts({ skus: [productId] });
    if (!products || products.length === 0) return { ok: false, reason: 'product_not_configured' };
    const result: any = await iap.requestPurchase({ request: { apple: { sku: productId } }, type: 'in-app' });
    const txId = result?.transactionId ?? result?.[0]?.transactionId;
    if (!txId) return { ok: false, reason: 'no_transaction' };
    const verified = await api.verifyPurchase(String(txId), productId);
    if (!verified.ok) return { ok: false, reason: verified.reason };
    await iap.finishTransaction({ purchase: result, isConsumable: false });
    return { ok: true };
  } catch (e: any) {
    return { ok: false, reason: e?.message ?? 'storekit_unavailable' };
  }
}

export async function restorePurchases(): Promise<{ ok: boolean; reason?: string; count?: number }> {
  try {
    const iap = await import('react-native-iap');
    await iap.initConnection();
    const purchases: any[] = await iap.getAvailablePurchases();
    let verified = 0;
    for (const p of purchases) {
      const r = await api.verifyPurchase(String(p.transactionId), String(p.productId));
      if (r.ok) verified++;
    }
    return { ok: true, count: verified };
  } catch (e: any) {
    return { ok: false, reason: e?.message ?? 'storekit_unavailable' };
  }
}
