// Server-side puzzle check + points. Rate-limited by submission count.
import { json, normalize, requireUser, serviceClient, sha256Hex } from '../_shared.ts';

Deno.serve(async (req) => {
  const user = await requireUser(req);
  if (!user) return json({ error: 'unauthorized' }, 401);
  const { puzzle_id, answer } = await req.json().catch(() => ({}));
  if (!puzzle_id || typeof answer !== 'string') return json({ error: 'puzzle_id and answer required' }, 400);
  const sb = serviceClient();
  const since = new Date(Date.now() - 60_000).toISOString();
  const { count } = await sb.from('puzzle_submissions')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id).gte('submitted_at', since);
  if ((count ?? 0) >= 10) return json({ error: 'rate_limited' }, 429);
  const { data: puzzle } = await sb.from('puzzles')
    .select('id, points, unlock_at, case_id').eq('id', puzzle_id).single();
  if (!puzzle) return json({ error: 'puzzle_not_found' }, 404);
  if (new Date(puzzle.unlock_at) > new Date()) return json({ error: 'puzzle_locked' }, 403);
  const { data: secret } = await sb.from('puzzle_answers')
    .select('answer_hash').eq('puzzle_id', puzzle_id).single();
  if (!secret) return json({ error: 'answer_not_configured' }, 500);
  const correct = (await sha256Hex(normalize(answer))) === secret.answer_hash;
  let awarded = 0;
  if (correct) {
    const { data } = await sb.rpc('award_puzzle_points',
      { p_user: user.id, p_puzzle: puzzle_id, p_points: puzzle.points });
    awarded = typeof data === 'number' ? data : 0;
  }
  await sb.from('puzzle_submissions').insert({
    puzzle_id, user_id: user.id, is_correct: correct, points_awarded: awarded,
  });
  return json({ correct, points: awarded });
});
