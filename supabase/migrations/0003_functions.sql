-- Server-side integrity: points/role protection, profile bootstrap, scoring.
create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.points := old.points;          -- points change only via server functions
    new.is_banned := old.is_banned;
  end if;
  return new;
end $$;
create trigger trg_protect_profile before update on profiles
  for each row execute function public.protect_profile_fields();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, username)
  values (new.id, coalesce(new.raw_user_meta_data->>'username', 'investigator_' || substr(new.id::text, 1, 8)))
  on conflict (id) do nothing;
  insert into user_settings (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Called by submit-puzzle Edge Function (service role) after hash comparison.
create or replace function public.award_puzzle_points(p_user uuid, p_puzzle uuid, p_points int)
returns int language plpgsql security definer set search_path = public as $$
declare v_case uuid; v_already boolean;
begin
  select case_id into v_case from puzzles where id = p_puzzle;
  select exists (select 1 from puzzle_submissions
                 where user_id = p_user and puzzle_id = p_puzzle and is_correct) into v_already;
  if v_already then return 0; end if;
  update profiles set points = points + p_points where id = p_user;
  insert into leaderboards (case_id, user_id, points) values (v_case, p_user, p_points)
    on conflict (case_id, user_id) do update set points = leaderboards.points + excluded.points, updated_at = now();
  return p_points;
end $$;
revoke all on function public.award_puzzle_points(uuid, uuid, int) from public, anon, authenticated;

-- Sealed-solution integrity: once sealed, solution cannot change (spec section 11).
create or replace function public.protect_sealed_solution()
returns trigger language plpgsql as $$
begin
  if old.solution_en is distinct from new.solution_en
     or old.solution_ar is distinct from new.solution_ar then
    raise exception 'sealed solution cannot be changed';
  end if;
  return new;
end $$;
create trigger trg_protect_solution before update on case_solutions
  for each row execute function public.protect_sealed_solution();

create or replace view public.case_participant_counts as
  select case_id, count(*)::int as participants from case_participants group by case_id;
