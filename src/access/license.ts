// Client side of access control. The server (netlify/functions/license.mjs) decides;
// the cached expiry only lets an unlocked device ride out a short network drop.

const KEY = 'gridops.access';
const ENDPOINT = '/.netlify/functions/license';

export type Kind = 'owner' | 'class' | 'student' | 'trial' | 'dev';
export type Access = { kind: Kind; name: string; expiresAt: number | null; secret: string; className?: string };
export type CheckResult = { ok: true; access: Access } | { ok: false; reason: 'none' | 'invalid' | 'revoked' | 'expired' | 'offline' };

const read = (): Access | null => { try { const v = localStorage.getItem(KEY); return v ? JSON.parse(v) as Access : null; } catch { return null; } };
const write = (v: Access | null) => { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch { /* storage blocked */ } };

export const saved = read;
export const ownerPw = () => { const a = read(); return a?.kind === 'owner' ? a.secret : null; };
export const lockDevice = () => write(null);

export async function call(body: Record<string, unknown>): Promise<any> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal });
    return await r.json();
  } finally { clearTimeout(timer); }
}

const isDev = () => ['localhost', '127.0.0.1'].includes(location.hostname);

/** Check this device's saved access, or try a new password or code. */
export async function unlock(secret?: string): Promise<CheckResult> {
  if (isDev() && !secret) return { ok: true, access: { kind: 'dev', name: 'Dev', expiresAt: null, secret: '' } };
  const s = secret ?? read()?.secret;
  if (!s) return { ok: false, reason: 'none' };
  try {
    const r = await call({ action: 'unlock', secret: s });
    if (r.ok) {
      const access: Access = { kind: r.kind, name: r.name, expiresAt: r.expiresAt ?? null, secret: s, className: r.className };
      write(access);
      return { ok: true, access };
    }
    if (!secret) write(null);
    return { ok: false, reason: r.reason === 'revoked' || r.reason === 'expired' ? r.reason : 'invalid' };
  } catch {
    const a = read();
    if (!secret && a && (a.expiresAt === null || a.expiresAt > Date.now())) return { ok: true, access: a };
    return { ok: false, reason: 'offline' };
  }
}

export async function ownerSignIn(pw: string): Promise<boolean> {
  const r = await call({ action: 'owner', admin: pw });
  if (r.ok) write({ kind: 'owner', name: 'Instructor', expiresAt: null, secret: pw });
  return !!r.ok;
}

export function left(ms: number): string {
  if (ms <= 0) return 'expired';
  const d = Math.floor(ms / 86400000), h = Math.floor((ms % 86400000) / 3600000), m = Math.floor((ms % 3600000) / 60000);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}
