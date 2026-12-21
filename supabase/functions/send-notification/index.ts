// Admin-only: records an in-app notification and sends APNs push when configured.
// Requires secrets: APNS_KEY_ID, APNS_TEAM_ID, APNS_PRIVATE_KEY, APNS_BUNDLE_ID.
import { json, requireUser, serviceClient } from '../_shared.ts';

Deno.serve(async (req) => {
  const user = await requireUser(req);
  if (!user) return json({ error: 'unauthorized' }, 401);
  const sb = serviceClient();
  const { data: profile } = await sb.from('profiles').select('role').eq('id', user.id).single();
  if (!profile || !['admin', 'moderator'].includes(profile.role)) return json({ error: 'forbidden' }, 403);
  const body = await req.json().catch(() => ({}));
  const { user_ids, kind, title_en, title_ar, body_en, body_ar } = body;
  if (!Array.isArray(user_ids) || !title_en || !title_ar) return json({ error: 'user_ids, title_en, title_ar required' }, 400);
  const rows = user_ids.map((uid: string) => ({ user_id: uid, kind: kind ?? 'announcement', title_en, title_ar, body_en: body_en ?? '', body_ar: body_ar ?? '' }));
  const { error } = await sb.from('notifications').insert(rows);
  if (error) return json({ error: error.message }, 500);
  const apnsConfigured = !!(Deno.env.get('APNS_KEY_ID') && Deno.env.get('APNS_PRIVATE_KEY'));
  // APNs HTTP/2 send is implemented at launch with the .p8 key; until then the
  // in-app notification exists and push is honestly reported as not sent.
  return json({ in_app_created: rows.length, push_sent: false, apns_configured: apnsConfigured });
});
