// AIVRR admin: talks to Supabase REST/Auth with the admin's own session.
// RLS decides what is allowed; this page holds no secrets and no service key.
const $ = (s) => document.querySelector(s);
let session = null;
const cfg = () => ({ url: $('#url').value.trim().replace(/\/$/, ''), anon: $('#anon').value.trim() });
const headers = () => ({
  apikey: cfg().anon,
  Authorization: `Bearer ${session?.access_token ?? cfg().anon}`,
  'Content-Type': 'application/json',
  Prefer: 'return=representation',
});
function status(msg) { $('#status').textContent = msg; }

$('#login').addEventListener('click', async () => {
  const { url, anon } = cfg();
  if (!url || !anon) return status('أدخل Project URL وAnon key أولاً.');
  try {
    const r = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: 'POST', headers: { apikey: anon, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: $('#email').value, password: $('#password').value }),
    });
    const data = await r.json();
    if (!r.ok) return status('فشل الدخول: ' + (data.error_description || data.msg || r.status));
    session = data;
    status('تم الدخول. الصلاحيات الفعلية يحددها RLS ودور حسابك (admin/moderator).');
  } catch (e) { status('خطأ اتصال: ' + e.message); }
});

document.querySelectorAll('#tabs button').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('#tabs button').forEach((x) => x.classList.remove('active'));
  b.classList.add('active');
  document.querySelectorAll('.tab').forEach((t) => t.classList.add('hidden'));
  $('#tab-' + b.dataset.tab).classList.remove('hidden');
}));

function renderRows(el, rows) {
  if (!Array.isArray(rows) || rows.length === 0) { el.innerHTML = '<p class="muted">لا صفوف (أو RLS يمنع القراءة).</p>'; return; }
  const cols = Object.keys(rows[0]).slice(0, 8);
  el.innerHTML = '<table><tr>' + cols.map((c) => `<th>${c}</th>`).join('') + '</tr>' +
    rows.map((r) => '<tr>' + cols.map((c) => `<td>${String(r[c] ?? '').replace(/</g, '&lt;')}</td>`).join('') + '</tr>').join('') + '</table>';
}

async function loadTable(table) {
  const { url } = cfg();
  const el = $('#rows-' + table);
  if (!url || !session) { el.innerHTML = '<p class="muted">سجّل الدخول أولاً.</p>'; return; }
  const r = await fetch(`${url}/rest/v1/${table}?select=*&limit=100`, { headers: headers() });
  renderRows(el, await r.json().catch(() => []));
}
document.querySelectorAll('.refresh').forEach((b) => b.addEventListener('click', () => loadTable(b.dataset.table)));

document.querySelectorAll('form[data-insert]').forEach((form) => form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const { url } = cfg();
  if (!url || !session) return status('سجّل الدخول أولاً.');
  const data = Object.fromEntries(new FormData(form).entries());
  for (const k of ['day_number', 'evidence_number']) if (data[k]) data[k] = Number(data[k]);
  const r = await fetch(`${url}/rest/v1/${form.dataset.insert}`, {
    method: 'POST', headers: headers(), body: JSON.stringify(data),
  });
  status(r.ok ? 'حُفظ في ' + form.dataset.insert : 'رفض الخادم/RLS: ' + (await r.text()).slice(0, 200));
  if (r.ok) loadTable(form.dataset.insert);
}));

$('#notify-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { url } = cfg();
  if (!url || !session) { $('#notify-status').textContent = 'سجّل الدخول أولاً.'; return; }
  const f = Object.fromEntries(new FormData(e.target).entries());
  f.user_ids = f.user_ids.split(',').map((s) => s.trim()).filter(Boolean);
  const r = await fetch(`${url}/functions/v1/send-notification`, {
    method: 'POST', headers: headers(), body: JSON.stringify(f),
  });
  $('#notify-status').textContent = 'الرد: ' + (await r.text()).slice(0, 300);
});

$('#load-stats').addEventListener('click', async () => {
  const { url } = cfg();
  if (!url || !session) { $('#stats-out').innerHTML = '<p class="muted">سجّل الدخول أولاً.</p>'; return; }
  const out = [];
  for (const t of ['profiles', 'case_participants', 'theories', 'comments', 'purchases', 'reports']) {
    const r = await fetch(`${url}/rest/v1/${t}?select=id`, {
      headers: { ...headers(), Prefer: 'count=exact', Range: '0-0' },
    });
    out.push(`<tr><td>${t}</td><td>${r.headers.get('content-range') ?? '—'}</td></tr>`);
  }
  $('#stats-out').innerHTML = '<table><tr><th>الجدول</th><th>العدد</th></tr>' + out.join('') + '</table>';
});
