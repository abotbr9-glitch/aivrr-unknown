-- Row Level Security. Default deny: RLS on everywhere, explicit policies only.
-- Locked evidence, puzzle answers and case solutions are unreadable by clients.

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('admin','moderator') and not is_banned);
$$;

create or replace function public.has_case_access(p_case uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from cases c where c.id = p_case and (
      c.is_free
      or exists (select 1 from purchases pu join products pr on pr.id = pu.product_id
                 where pu.user_id = auth.uid() and pu.status = 'verified'
                   and (pr.case_id = p_case or pr.kind = 'season_pass'))
      or public.is_admin()
    )
  );
$$;

-- Evidence is readable only when BOTH unlocked by server time AND the user has access.
create or replace function public.can_read_evidence(p_evidence uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from evidence e
    where e.id = p_evidence and e.unlock_at <= now() and public.has_case_access(e.case_id)
  );
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'profiles','user_settings','cases','case_seasons','chapters','evidence',
    'evidence_unlock_schedule','evidence_links','puzzles','puzzle_answers','puzzle_hints',
    'puzzle_submissions','case_solutions','case_participants','investigation_boards',
    'board_items','board_connections','theories','theory_votes','comments','reactions',
    'teams','team_members','team_messages','direct_messages','follows','blocks',
    'notifications','push_tokens','achievements','user_achievements','leaderboards',
    'products','purchases','subscriptions','reports','admin_logs','case_timeline']
  loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

-- Profiles: public read (for community), owner writes, role/points not client-writable
-- (enforced by trigger in 0003).
create policy profiles_read on profiles for select using (true);
create policy profiles_insert_own on profiles for insert with check (id = auth.uid());
create policy profiles_update_own on profiles for update using (id = auth.uid()) with check (id = auth.uid());

create policy settings_own on user_settings for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Catalogue metadata is public; content is not.
create policy cases_read on cases for select using (true);
create policy cases_admin_write on cases for all using (public.is_admin()) with check (public.is_admin());
create policy seasons_read on case_seasons for select using (true);
create policy seasons_admin on case_seasons for all using (public.is_admin()) with check (public.is_admin());
create policy chapters_read on chapters for select using (true);
create policy chapters_admin on chapters for all using (public.is_admin()) with check (public.is_admin());

-- THE critical policy: no locked evidence, ever, by any client query.
create policy evidence_read_unlocked on evidence for select
  using (unlock_at <= now() and public.has_case_access(case_id));
create policy evidence_admin on evidence for all using (public.is_admin()) with check (public.is_admin());
create policy schedule_admin on evidence_unlock_schedule for all using (public.is_admin()) with check (public.is_admin());
create policy evidence_links_read on evidence_links for select
  using (public.can_read_evidence(evidence_id) and public.can_read_evidence(related_evidence_id));
create policy evidence_links_admin on evidence_links for all using (public.is_admin()) with check (public.is_admin());

create policy puzzles_read_unlocked on puzzles for select
  using (unlock_at <= now() and public.has_case_access(case_id));
create policy puzzles_admin on puzzles for all using (public.is_admin()) with check (public.is_admin());
-- puzzle_answers: NO client policy. Only service role / Edge Functions.
create policy hints_read on puzzle_hints for select
  using (exists (select 1 from puzzles p where p.id = puzzle_id and p.unlock_at <= now() and public.has_case_access(p.case_id)));
create policy hints_admin on puzzle_hints for all using (public.is_admin()) with check (public.is_admin());
create policy submissions_read_own on puzzle_submissions for select using (user_id = auth.uid() or public.is_admin());
-- submissions are inserted only by the submit-puzzle Edge Function (service role).
-- case_solutions: NO client policy until reveal is served by Edge Function after reveal_at.

create policy participants_read on case_participants for select using (true);
create policy participants_join on case_participants for insert with check (user_id = auth.uid() and public.has_case_access(case_id));
create policy participants_leave on case_participants for delete using (user_id = auth.uid());

create policy boards_own on investigation_boards for all
  using (owner_id = auth.uid() or public.is_admin()
         or (team_id is not null and exists (select 1 from team_members tm where tm.team_id = investigation_boards.team_id and tm.user_id = auth.uid())))
  with check (owner_id = auth.uid());
create policy board_items_via_board on board_items for all
  using (exists (select 1 from investigation_boards b where b.id = board_id and (b.owner_id = auth.uid() or public.is_admin()
         or (b.team_id is not null and exists (select 1 from team_members tm where tm.team_id = b.team_id and tm.user_id = auth.uid())))))
  with check (exists (select 1 from investigation_boards b where b.id = board_id and b.owner_id = auth.uid()));
create policy board_conn_via_board on board_connections for all
  using (exists (select 1 from investigation_boards b where b.id = board_id and (b.owner_id = auth.uid() or public.is_admin())))
  with check (exists (select 1 from investigation_boards b where b.id = board_id and b.owner_id = auth.uid()));

create policy theories_read on theories for select using (not is_removed or author_id = auth.uid() or public.is_admin());
create policy theories_insert on theories for insert with check (author_id = auth.uid() and public.has_case_access(case_id));
create policy theories_update_own on theories for update using (author_id = auth.uid() or public.is_admin());
create policy theories_delete_own on theories for delete using (author_id = auth.uid() or public.is_admin());
create policy theory_votes_own on theory_votes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy theory_votes_read on theory_votes for select using (true);

create policy comments_read on comments for select using (not is_removed or author_id = auth.uid() or public.is_admin());
create policy comments_insert on comments for insert with check (author_id = auth.uid());
create policy comments_update_own on comments for update using (author_id = auth.uid() or public.is_admin());
create policy comments_delete_own on comments for delete using (author_id = auth.uid() or public.is_admin());
create policy reactions_own on reactions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy reactions_read on reactions for select using (true);

create policy teams_read on teams for select using (true);
create policy teams_insert on teams for insert with check (leader_id = auth.uid());
create policy teams_update_leader on teams for update using (leader_id = auth.uid() or public.is_admin());
create policy team_members_read on team_members for select using (true);
create policy team_members_join on team_members for insert with check (user_id = auth.uid());
create policy team_members_leave on team_members for delete using (user_id = auth.uid());
create policy team_messages_members on team_messages for all
  using (exists (select 1 from team_members tm where tm.team_id = team_messages.team_id and tm.user_id = auth.uid()))
  with check (author_id = auth.uid()
    and exists (select 1 from team_members tm where tm.team_id = team_messages.team_id and tm.user_id = auth.uid()));

create policy dm_participants on direct_messages for all
  using (sender_id = auth.uid() or recipient_id = auth.uid())
  with check (sender_id = auth.uid()
    and not exists (select 1 from blocks b where b.blocker_id = recipient_id and b.blocked_id = auth.uid()));
create policy follows_own on follows for all using (follower_id = auth.uid()) with check (follower_id = auth.uid());
create policy follows_read on follows for select using (true);
create policy blocks_own on blocks for all using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());

create policy notifications_own on notifications for select using (user_id = auth.uid());
create policy notifications_mark_read on notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy push_tokens_own on push_tokens for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy achievements_read on achievements for select using (true);
create policy achievements_admin on achievements for all using (public.is_admin()) with check (public.is_admin());
create policy user_achievements_read on user_achievements for select using (true);
create policy leaderboards_read on leaderboards for select using (true);

create policy products_read on products for select using (is_active or public.is_admin());
create policy products_admin on products for all using (public.is_admin()) with check (public.is_admin());
create policy purchases_read_own on purchases for select using (user_id = auth.uid() or public.is_admin());
-- purchases/subscriptions written only by verify-purchase Edge Function (service role).
create policy subscriptions_read_own on subscriptions for select using (user_id = auth.uid() or public.is_admin());

create policy reports_insert on reports for insert with check (reporter_id = auth.uid());
create policy reports_read_admin on reports for select using (public.is_admin() or reporter_id = auth.uid());
create policy reports_update_admin on reports for update using (public.is_admin());
create policy admin_logs_admin on admin_logs for select using (public.is_admin());
create policy timeline_read on case_timeline for select using (true);
