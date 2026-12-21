// Structural validation: screens, schema tables, RLS, no secrets, identity colors.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(root + p, 'utf8');

// 40 required screens routed in App.tsx
const app = read('src/App.tsx');
const routes = ['splash','onboarding','login','register','resetPassword','home','discover',
  'caseDetail','chapterDetail','evidenceList','documentViewer','imageViewer','audioPlayer',
  'videoPlayer','puzzle','hints','board','theories','theoryDetail','comments','teams',
  'createTeam','teamDetail','teamChat','directMessages','profile','achievements','leaderboard',
  'store','premium','purchases','notifications','settings','privacy','support','report',
  'caseEnd','finalReveal','emptyState','errorState'];
for (const r of routes) assert.ok(app.includes(`${r}:`), `route missing: ${r}`);
console.log(`routes: ${routes.length}/40 present`);

// Identity colors exact
const theme = read('src/theme.ts');
for (const hex of ['#090A0D','#12151B','#1D222C','#C7A66A','#9D3434','#F1F1F1','#9298A3'])
  assert.ok(theme.includes(hex), `color missing ${hex}`);
console.log('identity colors: exact');

// Schema tables from spec
const schema = read('supabase/migrations/0001_schema.sql');
const tables = ['profiles','user_settings','cases','case_seasons','chapters','evidence',
  'evidence_unlock_schedule','puzzles','puzzle_hints','puzzle_submissions','case_solutions',
  'investigation_boards','board_items','board_connections','theories','theory_votes','comments',
  'reactions','teams','team_members','team_messages','notifications','achievements',
  'user_achievements','leaderboards','products','purchases','subscriptions','reports','admin_logs'];
for (const t of tables) assert.ok(schema.includes(`create table ${t} `), `table missing ${t}`);
console.log(`schema tables: ${tables.length}/${tables.length} present`);

const rls = read('supabase/migrations/0002_rls.sql');
assert.ok(rls.includes('unlock_at <= now()'), 'evidence unlock policy missing');
assert.ok(!/create policy .* on puzzle_answers/.test(rls), 'puzzle_answers must have no client policy');
assert.ok(!/create policy .* on case_solutions/.test(rls), 'case_solutions must have no client policy');
console.log('RLS: locked evidence/answers/solutions protected');

// No secrets in app/admin code
const scanDirs = ['src', 'admin'];
for (const dir of scanDirs) {
  for (const f of readdirSync(root + dir, { recursive: true })) {
    const p = `${dir}/${f}`;
    if (!/\.(ts|tsx|js|html)$/.test(p)) continue;
    const body = read(p);
    assert.ok(!body.includes('SERVICE_ROLE'), `service role reference in ${p}`);
    assert.ok(!/eyJ[A-Za-z0-9_-]{20,}/.test(body), `possible JWT secret in ${p}`);
  }
}
console.log('secrets scan: clean');

for (const f of ['assets/icon.png','assets/splash.png','assets/logo.svg','assets/morse-day4.wav',
  'admin/index.html','supabase/seed.sql','.env.example','content/the-last-signal/season.json'])
  assert.ok(existsSync(root + f), `missing ${f}`);
console.log('assets/admin/seed/env: present');
console.log('VALIDATE OK');
