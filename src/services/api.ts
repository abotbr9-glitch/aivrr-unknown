import { getSupabase } from './supabase';

/**
 * Server API layer. Every function fails honestly with { ok:false, reason }
 * when Supabase is not configured — nothing here fabricates success.
 * Sensitive operations (evidence unlock by server time, puzzle scoring,
 * purchase verification, account deletion) run in Edge Functions.
 */
export type ApiResult<T = unknown> = { ok: true; data: T } | { ok: false; reason: string };

const notConfigured = (): ApiResult<never> => ({ ok: false, reason: 'supabase_not_configured' });

async function invoke<T>(fn: string, body: Record<string, unknown>): Promise<ApiResult<T>> {
  const sb = getSupabase();
  if (!sb) return notConfigured();
  const { data, error } = await sb.functions.invoke(fn, { body });
  if (error) return { ok: false, reason: error.message };
  return { ok: true, data: data as T };
}

export const api = {
  async signUp(email: string, password: string, username: string): Promise<ApiResult> {
    const sb = getSupabase(); if (!sb) return notConfigured();
    const { data, error } = await sb.auth.signUp({ email, password, options: { data: { username } } });
    return error ? { ok: false, reason: error.message } : { ok: true, data };
  },
  async signIn(email: string, password: string): Promise<ApiResult> {
    const sb = getSupabase(); if (!sb) return notConfigured();
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    return error ? { ok: false, reason: error.message } : { ok: true, data };
  },
  async signInWithApple(idToken: string, nonce: string): Promise<ApiResult> {
    const sb = getSupabase(); if (!sb) return notConfigured();
    const { data, error } = await sb.auth.signInWithIdToken({ provider: 'apple', token: idToken, nonce });
    return error ? { ok: false, reason: error.message } : { ok: true, data };
  },
  async resetPassword(email: string): Promise<ApiResult> {
    const sb = getSupabase(); if (!sb) return notConfigured();
    const { error } = await sb.auth.resetPasswordForEmail(email);
    return error ? { ok: false, reason: error.message } : { ok: true, data: null };
  },
  async signOut(): Promise<ApiResult> {
    const sb = getSupabase(); if (!sb) return notConfigured();
    const { error } = await sb.auth.signOut();
    return error ? { ok: false, reason: error.message } : { ok: true, data: null };
  },
  /** Server-time evidence unlock. The phone clock is never trusted. */
  unlockEvidence: (caseId: string) => invoke('unlock-evidence', { case_id: caseId }),
  /** Server-side puzzle check + points. Answer never compared on device in production. */
  submitPuzzle: (puzzleId: string, answer: string) => invoke('submit-puzzle', { puzzle_id: puzzleId, answer }),
  /** Verifies a StoreKit transaction with Apple via the server before granting anything. */
  verifyPurchase: (transactionId: string, productId: string) =>
    invoke('verify-purchase', { transaction_id: transactionId, product_id: productId }),
  deleteAccount: () => invoke('delete-account', {}),
  async listCases(): Promise<ApiResult> {
    const sb = getSupabase(); if (!sb) return notConfigured();
    const { data, error } = await sb.from('cases').select('*').order('starts_at');
    return error ? { ok: false, reason: error.message } : { ok: true, data };
  },
  async reportContent(targetType: string, targetId: string, reason: string): Promise<ApiResult> {
    const sb = getSupabase(); if (!sb) return notConfigured();
    const { error } = await sb.from('reports').insert({ target_type: targetType, target_id: targetId, reason });
    return error ? { ok: false, reason: error.message } : { ok: true, data: null };
  },
};
