// Netlify function: who may open the Sparks Command console and course.
// Three keys open it:
//   - the owner (instructor) password: LICENSE_ADMIN_PW environment variable
//   - a class password the owner sets on /access, with an end date
//   - a personal trial code (XXXX-XXXX), its clock starting on first use
// Records live in Netlify Blobs (store "licenses"): one blob per trial code, and "classes" for class passwords.
//
// GET                                                   -> { ok, adminSet, store }   health check, no secrets
// POST { action: 'unlock', secret }                     -> { ok, kind, name, expiresAt } | { ok:false, reason }
// POST { action: 'check',  code }                       -> trial code check (older clients)
// POST { action: 'owner',  admin }                      -> { ok }
// POST { action: 'create', admin, name, days }          -> { ok, code }
// POST { action: 'list',   admin }                      -> { ok, codes, classes }
// POST { action: 'revoke', admin, code }                -> { ok }
// POST { action: 'extend', admin, code, days }          -> { ok, expiresAt }
// POST { action: 'classSet', admin, name, password, endsAt }  -> { ok }   add or replace a class password
// POST { action: 'classOff', admin, id }                -> { ok }
import { getStore } from '@netlify/blobs';
import { timingSafeEqual, randomInt, randomUUID } from 'node:crypto';

const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const DAY = 86400000;
const CLASSES = '_classes';

const norm = c => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
const pretty = c => `${c.slice(0, 4)}-${c.slice(4, 8)}`;
const newCode = () => Array.from({ length: 8 }, () => ALPHA[randomInt(ALPHA.length)]).join('');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
const isAdmin = pw => !!process.env.LICENSE_ADMIN_PW && typeof pw === 'string' && same(pw, process.env.LICENSE_ADMIN_PW);
// Class passwords are matched without regard to case or spaces, so students can't mistype them.
const classKey = p => String(p ?? '').toLowerCase().replace(/\s+/g, '');

async function classes(store) { return (await store.get(CLASSES, { type: 'json' })) ?? []; }

async function checkCode(store, raw, now) {
  const code = norm(raw);
  if (code.length !== 8) return { ok: false, reason: 'invalid' };
  const lic = await store.get(code, { type: 'json' });
  if (!lic) return { ok: false, reason: 'invalid' };
  if (lic.revoked) return { ok: false, reason: 'revoked' };
  if (!lic.expiresAt) { lic.activatedAt = now; lic.expiresAt = now + lic.days * DAY; }
  lic.lastSeen = now;
  await store.setJSON(code, lic);
  if (now >= lic.expiresAt) return { ok: false, reason: 'expired', expiresAt: lic.expiresAt };
  return { ok: true, kind: 'trial', name: lic.name, expiresAt: lic.expiresAt };
}

export default async (req) => {
  const store = getStore({ name: 'licenses', consistency: 'strong' });
  if (req.method === 'GET') {
    let ok = true;
    try { await store.get(CLASSES); } catch { ok = false; }
    return json({ ok: true, adminSet: !!process.env.LICENSE_ADMIN_PW, store: ok });
  }
  if (req.method !== 'POST') return json({ error: 'GET or POST only' }, 405);
  let body;
  try { body = await req.json(); } catch { return json({ error: 'Bad JSON' }, 400); }
  const now = Date.now();

  if (body.action === 'unlock') {
    const secret = String(body.secret ?? '').trim();
    if (!secret) return json({ ok: false, reason: 'invalid' });
    if (isAdmin(secret)) return json({ ok: true, kind: 'owner', name: 'Instructor', expiresAt: null });
    const key = classKey(secret);
    const cls = (await classes(store)).find(c => !c.off && same(classKey(c.password), key));
    if (cls) {
      if (now >= cls.endsAt) return json({ ok: false, reason: 'expired', expiresAt: cls.endsAt });
      return json({ ok: true, kind: 'class', name: cls.name, expiresAt: cls.endsAt });
    }
    if (/^[A-Za-z0-9]{4}-?[A-Za-z0-9]{4}$/.test(secret)) return json(await checkCode(store, secret, now));
    return json({ ok: false, reason: 'invalid' });
  }
  if (body.action === 'check') return json(await checkCode(store, body.code, now));

  if (!isAdmin(body.admin)) return json({ ok: false, error: 'Wrong instructor password' }, 401);

  switch (body.action) {
    case 'owner':
      return json({ ok: true });
    case 'create': {
      const name = String(body.name ?? '').trim().slice(0, 60) || 'Trial';
      const days = Math.min(365, Math.max(1, Number(body.days) || 5));
      let code = newCode();
      while (await store.get(code)) code = newCode();
      await store.setJSON(code, { name, days, createdAt: now, activatedAt: null, expiresAt: null, revoked: false, lastSeen: null });
      return json({ ok: true, code: pretty(code) });
    }
    case 'list': {
      const { blobs } = await store.list();
      const codes = [];
      for (const b of blobs) {
        if (b.key === CLASSES) continue;
        const lic = await store.get(b.key, { type: 'json' });
        if (lic) codes.push({ code: pretty(b.key), ...lic });
      }
      codes.sort((a, b) => b.createdAt - a.createdAt);
      return json({ ok: true, codes, classes: await classes(store) });
    }
    case 'revoke':
    case 'extend': {
      const code = norm(body.code);
      const lic = await store.get(code, { type: 'json' });
      if (!lic) return json({ ok: false, error: 'No such code' }, 404);
      if (body.action === 'revoke') lic.revoked = true;
      else {
        const days = Math.min(365, Math.max(1, Number(body.days) || 1));
        if (lic.expiresAt) lic.expiresAt = Math.max(lic.expiresAt, now) + days * DAY; else lic.days += days;
        lic.revoked = false;
      }
      await store.setJSON(code, lic);
      return json({ ok: true, expiresAt: lic.expiresAt });
    }
    case 'classSet': {
      const password = String(body.password ?? '').trim();
      if (classKey(password).length < 4) return json({ ok: false, error: 'Use at least 4 characters' }, 400);
      if (same(password, process.env.LICENSE_ADMIN_PW)) return json({ ok: false, error: 'That is the instructor password' }, 400);
      const endsAt = Number(body.endsAt);
      if (!endsAt || endsAt <= now) return json({ ok: false, error: 'Pick an end date in the future' }, 400);
      const list = await classes(store);
      const id = body.id && list.some(c => c.id === body.id) ? body.id : randomUUID().slice(0, 8);
      const clash = list.find(c => c.id !== id && !c.off && classKey(c.password) === classKey(password));
      if (clash) return json({ ok: false, error: `"${clash.name}" already uses that password` }, 400);
      const entry = { id, name: String(body.name ?? '').trim().slice(0, 60) || 'Class', password, endsAt, off: false, createdAt: list.find(c => c.id === id)?.createdAt ?? now };
      await store.setJSON(CLASSES, [entry, ...list.filter(c => c.id !== id)]);
      return json({ ok: true });
    }
    case 'classOff': {
      const list = await classes(store);
      const c = list.find(x => x.id === body.id);
      if (!c) return json({ ok: false, error: 'No such class' }, 404);
      c.off = true;
      await store.setJSON(CLASSES, list);
      return json({ ok: true });
    }
    default:
      return json({ error: 'Unknown action' }, 400);
  }
};
