// Returns evidence unlocked by SERVER time for a case the user can access.
// Locked evidence bodies/storage paths are never included.
import { json, requireUser, serviceClient } from '../_shared.ts';

Deno.serve(async (req) => {
  const user = await requireUser(req);
  if (!user) return json({ error: 'unauthorized' }, 401);
  const { case_id } = await req.json().catch(() => ({}));
  if (!case_id) return json({ error: 'case_id required' }, 400);
  const sb = serviceClient();
  const { data: access } = await sb.rpc('has_case_access_as', { p_case: case_id, p_user: user.id })
    .then((r) => r, () => ({ data: null }));
  // Fallback access check if the helper RPC is not deployed:
  let allowed = access === true;
  if (!allowed) {
    const { data: c } = await sb.from('cases').select('is_free').eq('id', case_id).single();
    allowed = !!c?.is_free;
    if (!allowed) {
      const { data: pu } = await sb.from('purchases')
        .select('id, products!inner(case_id, kind)')
        .eq('user_id', user.id).eq('status', 'verified');
      allowed = (pu ?? []).some((p: any) => p.products.case_id === case_id || p.products.kind === 'season_pass');
    }
  }
  if (!allowed) return json({ error: 'no_access' }, 403);
  const now = new Date().toISOString();
  const { data: unlocked, error } = await sb.from('evidence')
    .select('id, day_number, evidence_number, type, title_en, title_ar, body_en, body_ar, storage_path, unlock_at')
    .eq('case_id', case_id).lte('unlock_at', now).order('day_number');
  if (error) return json({ error: error.message }, 500);
  const { data: locked } = await sb.from('evidence')
    .select('id, day_number, unlock_at').eq('case_id', case_id).gt('unlock_at', now).order('day_number');
  // Signed URLs (1h) only for unlocked media in the private bucket.
  for (const ev of unlocked ?? []) {
    if (ev.storage_path) {
      const { data: signed } = await sb.storage.from('evidence').createSignedUrl(ev.storage_path, 3600);
      (ev as any).signed_url = signed?.signedUrl ?? null;
      delete (ev as any).storage_path;
    }
  }
  return json({ server_time: now, unlocked: unlocked ?? [], locked: locked ?? [] });
});
