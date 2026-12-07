// Netlify function: course progress, saved per student per class so the instructor can see it.
// A student proves they belong with the same secret that unlocked the site (class password,
// trial code, or the instructor password). Records live in Netlify Blobs (store "progress").
//
// POST { action: 'save', secret, student }   -> { ok, record }  merges with what's stored, keeps best scores
// POST { action: 'load', secret, name }      -> { ok, record | null }
// POST { action: 'list', admin }             -> { ok, records, classes }
// POST { action: 'remove', admin, key }      -> { ok }
import { getStore } from '@netlify/blobs';
import { timingSafeEqual } from 'node:crypto';

const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
const isAdmin = pw => !!process.env.LICENSE_ADMIN_PW && typeof pw === 'string' && same(pw, process.env.LICENSE_ADMIN_PW);
const classKey = p => String(p ?? '').toLowerCase().replace(/\s+/g, '');
const nameKey = n => String(n ?? '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 60);
const norm = c => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);

/** Which group a secret belongs to: a class, a trial code, or the instructor. */
async function groupFor(secret) {
  const s = String(secret ?? '').trim();
  if (!s) return null;
  if (isAdmin(s)) return { id: 'instructor', name: 'Instructor' };
  const lic = getStore({ name: 'licenses', consistency: 'strong' });
  const classes = (await lic.get('_classes', { type: 'json' })) ?? [];
  const now = Date.now();
  const cls = classes.find(c => !c.off && c.endsAt > now && same(classKey(c.password), classKey(s)));
  if (cls) return { id: `class-${cls.id}`, name: cls.name };
  const code = norm(s);
  if (code.length === 8) {
    const t = await lic.get(code, { type: 'json' });
    if (t && !t.revoked && (!t.expiresAt || t.expiresAt > now)) return { id: `trial-${code}`, name: `Trial · ${t.name}` };
  }
  return null;
}

/** Keep the best result per module, the earliest read/drill times, and the newest track. */
function merge(old, inc) {
  if (!old) return inc;
  const results = { ...old.results };
  for (const [id, r] of Object.entries(inc.results ?? {})) {
    const o = results[id];
    if (!o) { results[id] = r; continue; }
    const better = r.score / r.total > o.score / o.total || (r.score / r.total === o.score / o.total && r.at < o.at);
    const pick = better ? r : o;
    results[id] = { ...pick, passed: !!(o.passed || r.passed), tries: Math.max(o.tries ?? 0, r.tries ?? 0) };
  }
  const first = (a = {}, b = {}) => { const m = { ...a }; for (const [k, v] of Object.entries(b)) m[k] = m[k] ? Math.min(m[k], v) : v; return m; };
  return { ...old, ...inc, results, read: first(old.read, inc.read), drills: first(old.drills, inc.drills) };
}

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  let body;
  try { body = await req.json(); } catch { return json({ error: 'Bad JSON' }, 400); }
  const store = getStore({ name: 'progress', consistency: 'strong' });

  if (body.action === 'save' || body.action === 'load') {
    const g = await groupFor(body.secret);
    if (!g) return json({ ok: false, reason: 'locked' }, 403);
    const name = body.action === 'save' ? body.student?.name : body.name;
    const nk = nameKey(name);
    if (!nk) return json({ ok: false, error: 'No name' }, 400);
    const key = `${g.id}/${encodeURIComponent(nk)}`;
    const old = await store.get(key, { type: 'json' });
    if (body.action === 'load') return json({ ok: true, record: old ?? null });
    const s = body.student;
    const inc = {
      name: String(s.name).trim().slice(0, 60), track: s.track === 'operator' ? 'operator' : 'core',
      results: s.results ?? {}, read: s.read ?? {}, drills: s.drills ?? {},
      group: g.id, groupName: g.name, created: old?.created ?? s.created ?? Date.now(), updatedAt: Date.now(),
    };
    const rec = merge(old, inc);
    rec.updatedAt = Date.now(); rec.group = g.id; rec.groupName = g.name;
    await store.setJSON(key, rec);
    return json({ ok: true, record: rec });
  }

  if (!isAdmin(body.admin)) return json({ ok: false, error: 'Wrong instructor password' }, 401);
  if (body.action === 'list') {
    const { blobs } = await store.list();
    const records = [];
    for (const b of blobs) { const r = await store.get(b.key, { type: 'json' }); if (r) records.push({ key: b.key, ...r }); }
    const lic = getStore({ name: 'licenses', consistency: 'strong' });
    const classes = (await lic.get('_classes', { type: 'json' })) ?? [];
    return json({ ok: true, records, classes: classes.map(c => ({ id: `class-${c.id}`, name: c.name, endsAt: c.endsAt, off: c.off })) });
  }
  if (body.action === 'remove') {
    await store.delete(String(body.key ?? ''));
    return json({ ok: true });
  }
  return json({ error: 'Unknown action' }, 400);
};
