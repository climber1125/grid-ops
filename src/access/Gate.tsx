// Locks the console and the course behind the instructor password, a class password, or a trial code.
// Crew phones (/field, /t/...), /preview and /tour are not gated.
import { useEffect, useState, type ReactNode } from 'react';
import { unlock, left, type CheckResult } from './license';
import './gate.css';

const RECHECK_MS = 10 * 60 * 1000;
const WHY: Record<string, string> = {
  invalid: 'That ID or password isn\'t right.',
  revoked: 'This access has been turned off.',
  expired: 'This class has ended. Ask your instructor for the new password.',
  offline: 'Can\'t reach the server. Check the connection and try again.',
  none: '',
};

export function Gate({ children }: { children: ReactNode }) {
  const [st, setSt] = useState<CheckResult | null>(null);
  const [secret, setSecret] = useState(() => new URLSearchParams(location.search).get('code') ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const urlCode = new URLSearchParams(location.search).get('code');
    (async () => {
      let r = await unlock();
      if (!r.ok && urlCode) r = await unlock(urlCode);
      if (urlCode) { const u = new URL(location.href); u.searchParams.delete('code'); history.replaceState(null, '', u); }
      setSt(r);
      if (!r.ok) setErr(WHY[r.reason] ?? '');
    })();
  }, []);

  // Keep checking while open: a class password changed or ended locks within 10 minutes.
  useEffect(() => {
    if (!st?.ok || st.access.kind === 'dev') return;
    const tick = setInterval(() => setNow(Date.now()), 30000);
    const re = setInterval(async () => { const r = await unlock(); if (!r.ok) { setSt(r); setErr(WHY[r.reason] ?? ''); } }, RECHECK_MS);
    return () => { clearInterval(tick); clearInterval(re); };
  }, [st]);
  useEffect(() => {
    if (st?.ok && st.access.expiresAt && st.access.expiresAt <= now) { setSt({ ok: false, reason: 'expired' }); setErr(WHY.expired); }
  }, [now, st]);

  if (!st) return <div className="gate"><div className="gcard"><div className="gdim">Checking access…</div></div></div>;

  if (st.ok) {
    const a = st.access;
    const soon = a.expiresAt && a.expiresAt - now < 3 * 86400000;
    return <>
      {children}
      {(a.kind === 'trial' || ((a.kind === 'class' || a.kind === 'student') && soon)) && a.expiresAt && <div className="gchip" title={a.name}>{a.kind === 'trial' ? 'Trial' : a.className ?? a.name} · {left(a.expiresAt - now)} left</div>}
    </>;
  }

  const tryIt = async () => {
    setBusy(true); setErr('');
    const r = await unlock(secret);
    setBusy(false);
    if (r.ok) setSt(r); else setErr(WHY[r.reason] ?? WHY.invalid);
  };

  return (
    <div className="gate">
      <div className="gcard">
        <div className="glogo">SME</div>
        <h1>Sparks Command</h1>
        <p className="gdim">Enter your student ID or class password.</p>
        <input className="gin gpw" value={secret} autoFocus type="password" autoComplete="current-password" placeholder="Student ID or password"
          onChange={ev => setSecret(ev.target.value)} onKeyDown={ev => ev.key === 'Enter' && secret && tryIt()} />
        <button className="gbtn" disabled={busy || !secret.trim()} onClick={tryIt}>{busy ? 'Checking…' : 'Unlock'}</button>
        {err && <div className="gerr">{err}</div>}
        <a className="glink" href="/preview">What is Sparks Command?</a>
      </div>
    </div>
  );
}
