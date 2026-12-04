// Netlify function: trial access codes for the Sparks Command console.
// Codes live in Netlify Blobs (store "licenses"). The owner password is the
// LICENSE_ADMIN_PW environment variable; only it can create, list or revoke codes.
//
// POST { action: 'check',  code }                       -> { ok, name, expiresAt } | { ok:false, reason }
// POST { action: 'owner',  admin }                      -> { ok }
// POST { action: 'create', admin, name, days }          -> { ok, code }
// POST { action: 'list',   admin }                      -> { ok, codes: [...] }
// POST { action: 'revoke', admin, code }                -> { ok }
// POST { action: 'extend', admin, code, days }          -> { ok, expiresAt }
import { getStore } from '@netlify/blobs';
import { timingSafeEqual, randomInt } from 'node:crypto';

const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L
const DAY = 86400000;

const norm = c => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
const pretty = c => `${c.slice(0, 4)}-${c.slice(4, 8)}`;
const newCode = () => Array.from({ length: 8 }, () => ALPHA[randomInt(ALPHA.length)]).join('');

function isAdmin(pw) {
  const want = process.env.LICENSE_ADMIN_PW || '';
  if (!want || typeof pw !== 'string') return false;
  const a = Buffer.from(pw), b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  let body;
  try { body = await req.json(); } catch { return json({ error: 'Bad JSON' }, 400); }
  const store = getStore({ name: 'licenses', consistency: 'strong' });
  const now = Date.now();

  if (body.action === 'check') {
    const code = norm(body.code);
    if (code.length !== 8) return json({ ok: false, reason: 'invalid' });
    const lic = await store.get(code, { type: 'json' });
    if (!lic) return json({ ok: false, reason: 'invalid' });
    if (lic.revoked) return json({ ok: false, reason: 'revoked' });
    // The clock starts the first time the code is used, not when it was made.
    if (!lic.expiresAt) {
      lic.activatedAt = now;
      lic.expiresAt = now + lic.days * DAY;
    }
    lic.lastSeen = now;
    await store.setJSON(code, lic);
    if (now >= lic.expiresAt) return json({ ok: false, reason: 'expired', expiresAt: lic.expiresAt });
    return json({ ok: true, name: lic.name, expiresAt: lic.expiresAt });
  }

  if (!isAdmin(body.admin)) return json({ ok: false, error: 'Wrong owner password' }, 401);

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
        const lic = await store.get(b.key, { type: 'json' });
        if (lic) codes.push({ code: pretty(b.key), ...lic });
      }
      codes.sort((a, b) => b.createdAt - a.createdAt);
      return json({ ok: true, codes });
    }
    case 'revoke': {
      const code = norm(body.code);
      const lic = await store.get(code, { type: 'json' });
      if (!lic) return json({ ok: false, error: 'No such code' }, 404);
      lic.revoked = true;
      await store.setJSON(code, lic);
      return json({ ok: true });
    }
    case 'extend': {
      const code = norm(body.code);
      const lic = await store.get(code, { type: 'json' });
      if (!lic) return json({ ok: false, error: 'No such code' }, 404);
      const days = Math.min(365, Math.max(1, Number(body.days) || 1));
      if (lic.expiresAt) lic.expiresAt = Math.max(lic.expiresAt, now) + days * DAY;
      else lic.days += days;
      lic.revoked = false;
      await store.setJSON(code, lic);
      return json({ ok: true, expiresAt: lic.expiresAt });
    }
    default:
      return json({ error: 'Unknown action' }, 400);
  }
};
