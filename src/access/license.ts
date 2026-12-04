// Client side of trial access codes. The server (netlify/functions/license.mjs) is the authority;
// the cached expiry only lets an already-unlocked device keep working through a short network drop.

const LIC_KEY = 'gridops.lic';
const OWNER_KEY = 'gridops.owner';
const ENDPOINT = '/.netlify/functions/license';

export type Lic = { code: string; name: string; expiresAt: number };
export type CheckResult =
  | { ok: true; kind: 'owner' | 'trial' | 'dev'; lic?: Lic }
  | { ok: false; reason: 'none' | 'invalid' | 'revoked' | 'expired' | 'offline' | 'badowner' };

const read = <T,>(k: string): T | null => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : null; } catch { return null; } };
const write = (k: string, v: unknown) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } };

export const ownerPw = () => read<string>(OWNER_KEY);
export const cachedLic = () => read<Lic>(LIC_KEY);
export const clearAccess = () => { write(LIC_KEY, null); write(OWNER_KEY, null); };

export async function call(body: Record<string, unknown>): Promise<any> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal });
    return await r.json();
  } finally { clearTimeout(timer); }
}

const isDev = () => ['localhost', '127.0.0.1'].includes(location.hostname);

/** Check whatever access this device has. Pass a code to try a new one. */
export async function checkAccess(newCode?: string): Promise<CheckResult> {
  if (isDev() && !newCode) return { ok: true, kind: 'dev' };
  const pw = ownerPw();
  if (pw && !newCode) {
    try {
      const r = await call({ action: 'owner', admin: pw });
      if (r.ok) return { ok: true, kind: 'owner' };
      write(OWNER_KEY, null);
      return { ok: false, reason: 'badowner' };
    } catch { return { ok: true, kind: 'owner' }; } // owner device keeps working offline
  }
  const code = newCode ?? cachedLic()?.code;
  if (!code) return { ok: false, reason: 'none' };
  try {
    const r = await call({ action: 'check', code });
    if (r.ok) {
      const lic: Lic = { code, name: r.name, expiresAt: r.expiresAt };
      write(LIC_KEY, lic);
      return { ok: true, kind: 'trial', lic };
    }
    if (!newCode) write(LIC_KEY, null);
    return { ok: false, reason: r.reason === 'revoked' || r.reason === 'expired' ? r.reason : 'invalid' };
  } catch {
    const c = cachedLic();
    if (!newCode && c && c.expiresAt > Date.now()) return { ok: true, kind: 'trial', lic: c };
    return { ok: false, reason: 'offline' };
  }
}

export async function ownerSignIn(pw: string): Promise<boolean> {
  const r = await call({ action: 'owner', admin: pw });
  if (r.ok) write(OWNER_KEY, pw);
  return !!r.ok;
}

export function left(ms: number): string {
  if (ms <= 0) return 'expired';
  const d = Math.floor(ms / 86400000), h = Math.floor((ms % 86400000) / 3600000), m = Math.floor((ms % 3600000) / 60000);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}
