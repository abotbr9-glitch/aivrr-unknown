-- AIVRR — THE UNKNOWN: core schema
-- All 29 tables from the spec. Solutions and locked evidence are server-only:
-- clients get NO select policy on case_solutions / puzzle answer hashes.
create extension if not exists pgcrypto;

create type case_status as enum ('upcoming','active','completed');
create type case_kind as enum ('daily','seasonal','sealed_secret');
create type evidence_type as enum ('photo','document','message','audio','video','map','code','other');
create type user_role as enum ('user','moderator','admin');
create type purchase_status as enum ('pending','verified','refunded','revoked');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (char_length(username) between 3 and 40),
  display_name text, bio text, avatar_url text,
  role user_role not null default 'user',
  points int not null default 0 check (points >= 0),
  is_banned boolean not null default false,
  created_at timestamptz not null default now()
);
create table user_settings (
  user_id uuid primary key references profiles(id) on delete cascade,
  language text not null default 'ar' check (language in ('ar','en')),
  sound_enabled boolean not null default true,
  motion_enabled boolean not null default true,
  push_enabled boolean not null default true,
  notify_new_evidence boolean not null default true,
  notify_replies boolean not null default true,
  notify_team boolean not null default true,
  spoiler_protection boolean not null default true,
  profile_public boolean not null default true
);
create table cases (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  kind case_kind not null default 'seasonal',
  status case_status not null default 'upcoming',
  title_en text not null, title_ar text not null,
  synopsis_en text not null default '', synopsis_ar text not null default '',
  cover_url text, difficulty int not null default 3 check (difficulty between 1 and 5),
  starts_at timestamptz not null, ends_at timestamptz not null,
  reveal_at timestamptz,
  is_free boolean not null default false,
  solution_sealed_at timestamptz,           -- set when final solution is written+hashed
  solution_hash text,                        -- sha256 of final solution, public proof of no tampering
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create table case_seasons (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id) on delete cascade,
  season_number int not null default 1,
  title_en text not null, title_ar text not null,
  duration_days int not null check (duration_days > 0),
  unique (case_id, season_number)
);
create table chapters (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references case_seasons(id) on delete cascade,
  chapter_number int not null,
  title_en text not null, title_ar text not null,
  summary_en text not null default '', summary_ar text not null default '',
  day_from int not null, day_to int not null,
  unique (season_id, chapter_number), check (day_to >= day_from)
);
create table evidence (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id) on delete cascade,
  chapter_id uuid references chapters(id) on delete set null,
  day_number int not null check (day_number > 0),
  evidence_number int not null,
  type evidence_type not null,
  title_en text not null, title_ar text not null,
  body_en text not null default '', body_ar text not null default '',
  storage_path text,                          -- private bucket path; signed URLs only after unlock
  difficulty int not null default 3 check (difficulty between 1 and 5),
  unlock_at timestamptz not null,             -- server time is the only authority
  created_at timestamptz not null default now(),
  unique (case_id, evidence_number)
);
create table evidence_unlock_schedule (
  id uuid primary key default gen_random_uuid(),
  evidence_id uuid not null unique references evidence(id) on delete cascade,
  unlock_at timestamptz not null,
  notify_at timestamptz,
  notified_at timestamptz
);
create table evidence_links (
  evidence_id uuid references evidence(id) on delete cascade,
  related_evidence_id uuid references evidence(id) on delete cascade,
  primary key (evidence_id, related_evidence_id),
  check (evidence_id <> related_evidence_id)
);
create table puzzles (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id) on delete cascade,
  evidence_id uuid references evidence(id) on delete set null,
  day_number int not null,
  question_en text not null, question_ar text not null,
  points int not null default 100 check (points > 0),
  unlock_at timestamptz not null,
  unique (case_id, day_number)
);
-- Answer hashes in a separate table with NO client policy at all.
create table puzzle_answers (
  puzzle_id uuid primary key references puzzles(id) on delete cascade,
  answer_hash text not null,                  -- sha256(normalized answer), checked server-side
  solution_note text
);
create table puzzle_hints (
  id uuid primary key default gen_random_uuid(),
  puzzle_id uuid not null references puzzles(id) on delete cascade,
  hint_level int not null check (hint_level between 1 and 3),
  body_en text not null, body_ar text not null,
  unique (puzzle_id, hint_level)
);
create table puzzle_submissions (
  id uuid primary key default gen_random_uuid(),
  puzzle_id uuid not null references puzzles(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  is_correct boolean not null,
  points_awarded int not null default 0,
  submitted_at timestamptz not null default now()
);
create table case_solutions (
  case_id uuid primary key references cases(id) on delete cascade,
  solution_en text not null, solution_ar text not null,
  sealed_at timestamptz not null default now(),
  reveal_at timestamptz not null
);
create table case_participants (
  case_id uuid references cases(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (case_id, user_id)
);
create table investigation_boards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  case_id uuid references cases(id) on delete cascade,
  team_id uuid,
  title text not null default 'Investigation',
  updated_at timestamptz not null default now()
);
create table board_items (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references investigation_boards(id) on delete cascade,
  kind text not null check (kind in ('evidence','character','event','note','hypothesis')),
  ref_id uuid, label text not null,
  x double precision not null default 0, y double precision not null default 0
);
create table board_connections (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references investigation_boards(id) on delete cascade,
  from_item uuid not null references board_items(id) on delete cascade,
  to_item uuid not null references board_items(id) on delete cascade,
  label text
);
create table theories (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id) on delete cascade,
  author_id uuid not null references profiles(id) on delete cascade,
  title text not null check (char_length(title) between 4 and 200),
  body text not null check (char_length(body) between 10 and 8000),
  spoiler boolean not null default true,
  is_removed boolean not null default false,
  created_at timestamptz not null default now()
);
create table theory_votes (
  theory_id uuid references theories(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  value int not null default 1 check (value in (-1,1)),
  primary key (theory_id, user_id)
);
create table comments (
  id uuid primary key default gen_random_uuid(),
  case_id uuid references cases(id) on delete cascade,
  theory_id uuid references theories(id) on delete cascade,
  evidence_id uuid references evidence(id) on delete cascade,
  parent_id uuid references comments(id) on delete cascade,
  author_id uuid not null references profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  is_removed boolean not null default false,
  created_at timestamptz not null default now(),
  check (num_nonnulls(theory_id, evidence_id, case_id) >= 1)
);
create table reactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  target_type text not null check (target_type in ('theory','comment','evidence')),
  target_id uuid not null,
  kind text not null default 'like',
  unique (user_id, target_type, target_id, kind)
);
create table teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 60),
  description text not null default '',
  logo_url text,
  leader_id uuid not null references profiles(id) on delete restrict,
  points int not null default 0,
  created_at timestamptz not null default now()
);
alter table investigation_boards
  add constraint boards_team_fk foreign key (team_id) references teams(id) on delete set null;
create table team_members (
  team_id uuid references teams(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('leader','member')),
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);
create table team_messages (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  author_id uuid not null references profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create table direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references profiles(id) on delete cascade,
  recipient_id uuid not null references profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  read_at timestamptz,
  created_at timestamptz not null default now(),
  check (sender_id <> recipient_id)
);
create table follows (
  follower_id uuid references profiles(id) on delete cascade,
  followed_id uuid references profiles(id) on delete cascade,
  primary key (follower_id, followed_id),
  check (follower_id <> followed_id)
);
create table blocks (
  blocker_id uuid references profiles(id) on delete cascade,
  blocked_id uuid references profiles(id) on delete cascade,
  primary key (blocker_id, blocked_id)
);
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  kind text not null,
  title_en text not null, title_ar text not null,
  body_en text not null default '', body_ar text not null default '',
  data jsonb not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create table push_tokens (
  user_id uuid references profiles(id) on delete cascade,
  token text not null,
  platform text not null default 'ios',
  updated_at timestamptz not null default now(),
  primary key (user_id, token)
);
create table achievements (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title_en text not null, title_ar text not null,
  description_en text not null default '', description_ar text not null default '',
  icon text
);
create table user_achievements (
  user_id uuid references profiles(id) on delete cascade,
  achievement_id uuid references achievements(id) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);
create table leaderboards (
  id uuid primary key default gen_random_uuid(),
  case_id uuid references cases(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  points int not null default 0,
  updated_at timestamptz not null default now(),
  unique (case_id, user_id)
);
create table products (
  id uuid primary key default gen_random_uuid(),
  apple_product_id text unique not null,
  kind text not null check (kind in ('case_ticket','season_pass','premium')),
  case_id uuid references cases(id) on delete set null,
  title_en text not null, title_ar text not null,
  is_active boolean not null default true
);
create table purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  product_id uuid not null references products(id) on delete restrict,
  apple_transaction_id text unique not null,
  status purchase_status not null default 'pending',
  verified_at timestamptz,
  created_at timestamptz not null default now()
);
create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  product_id uuid not null references products(id) on delete restrict,
  apple_original_transaction_id text unique not null,
  status text not null check (status in ('active','expired','cancelled','grace')),
  expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);
create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references profiles(id) on delete set null,
  target_type text not null,
  target_id text not null,
  reason text not null check (char_length(reason) between 1 and 2000),
  status text not null default 'open' check (status in ('open','reviewed','actioned','dismissed')),
  created_at timestamptz not null default now()
);
create table admin_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references profiles(id) on delete set null,
  action text not null,
  target_type text, target_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create table case_timeline (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id) on delete cascade,
  event text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index idx_evidence_case_unlock on evidence(case_id, unlock_at);
create index idx_evidence_day on evidence(case_id, day_number);
create index idx_puzzles_case on puzzles(case_id, day_number);
create index idx_submissions_user on puzzle_submissions(user_id, puzzle_id);
create index idx_theories_case on theories(case_id, created_at desc);
create index idx_comments_theory on comments(theory_id, created_at);
create index idx_comments_evidence on comments(evidence_id, created_at);
create index idx_team_messages on team_messages(team_id, created_at);
create index idx_notifications_user on notifications(user_id, created_at desc);
create index idx_leaderboards_points on leaderboards(case_id, points desc);
create index idx_purchases_user on purchases(user_id, status);
create index idx_reports_status on reports(status, created_at);
create index idx_board_items_board on board_items(board_id);
