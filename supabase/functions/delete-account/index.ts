// Deletes the caller's account and personal data (App Store requirement).
import { json, requireUser, serviceClient } from '../_shared.ts';

Deno.serve(async (req) => {
  const user = await requireUser(req);
  if (!user) return json({ error: 'unauthorized' }, 401);
  const sb = serviceClient();
  // profiles cascade deletes settings/boards/theories/etc. Purchases are kept
  // anonymized by FK restrict rules; delete auth user last.
  const { error } = await sb.auth.admin.deleteUser(user.id);
  if (error) return json({ error: error.message }, 500);
  return json({ deleted: true });
});
