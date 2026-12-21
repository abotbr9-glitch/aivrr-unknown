// Verifies a StoreKit transaction with the App Store Server API, then grants.
// Requires secrets: APPLE_ISSUER_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY (.p8 contents),
// APPLE_BUNDLE_ID. Without them it returns 501 honestly — nothing is granted.
import { json, requireUser, serviceClient } from '../_shared.ts';

Deno.serve(async (req) => {
  const user = await requireUser(req);
  if (!user) return json({ error: 'unauthorized' }, 401);
  const { transaction_id, product_id } = await req.json().catch(() => ({}));
  if (!transaction_id || !product_id) return json({ error: 'transaction_id and product_id required' }, 400);
  const issuer = Deno.env.get('APPLE_ISSUER_ID');
  const keyId = Deno.env.get('APPLE_KEY_ID');
  const privateKey = Deno.env.get('APPLE_PRIVATE_KEY');
  const bundleId = Deno.env.get('APPLE_BUNDLE_ID');
  if (!issuer || !keyId || !privateKey || !bundleId) {
    return json({ error: 'apple_verification_not_configured' }, 501);
  }
  // TODO(launch): sign ES256 JWT for App Store Server API, GET
  // /inApps/v1/transactions/{transaction_id}, verify bundleId + productId +
  // revocationDate, then upsert purchases/subscriptions as verified.
  // Deliberately not stubbed as success.
  void serviceClient;
  return json({ error: 'apple_verification_not_implemented' }, 501);
});
