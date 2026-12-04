// Locks the console behind an owner sign-in or a trial access code.
// Crew phones (/field, /t/...) are not gated; they can only join a session a console started.
import { useEffect, useState, type ReactNode } from 'react';
import { checkAccess, ownerSignIn, left, clearAccess, type CheckResult } from './license';
import './gate.css';

const RECHECK_MS = 10 * 60 * 1000;
const WHY: Record<string, string> = {
  invalid: 'That code isn\'t valid.',
  revoked: 'This access code has been turned off.',
  expired: 'This trial has ended.',
  offline: 'Can\'t reach the server. Check the connection and try again.',
  badowner: 'Owner sign-in is no longer valid.',
  none: '',
};

export function Gate({ children }: { children: ReactNode }) {
  const [st, setSt] = useState<CheckResult | null>(null);
  const [code, setCode] = useState(() => new URLSearchParams(location.search).get('code') ?? '');
  const [busy, setBusy] = useState(false);
  const [ownerMode, setOwnerMode] = useState(false);
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [now, setNow] = useState(Date.now());

  // First check: a ?code= link activates straight away; otherwise use what this device has.
  useEffect(() => {
    const urlCode = new URLSearchParams(location.search).get('code');
    (async () => {
      let r = await checkAccess();
      if (!r.ok && urlCode) r = await checkAccess(urlCode);
      if (urlCode) { const u = new URL(location.href); u.searchParams.delete('code'); history.replaceState(null, '', u); }
      setSt(r);
      if (!r.ok) setErr(WHY[r.reason] ?? '');
    })();
  }, []);

  // Keep checking while the app is open, so an expired or revoked code locks mid-class.
  useEffect(() => {
    if (!st?.ok || st.kind !== 'trial') return;
    const tick = setInterval(() => setNow(Date.now()), 30000);
    const re = setInterval(async () => { const r = await checkAccess(); if (!r.ok) { setSt(r); setErr(WHY[r.reason] ?? ''); } }, RECHECK_MS);
    return () => { clearInterval(tick); clearInterval(re); };
  }, [st]);
  useEffect(() => {
    if (st?.ok && st.kind === 'trial' && st.lic && st.lic.expiresAt <= now) { setSt({ ok: false, reason: 'expired' }); setErr(WHY.expired); }
  }, [now, st]);

  if (!st) return <div className="gate"><div className="gcard"><div className="gdim">Checking access…</div></div></div>;

  if (st.ok) {
    return <>
      {children}
      {st.kind === 'trial' && st.lic && <div className="gchip" title={`Trial access for ${st.lic.name}`}>Trial · {left(st.lic.expiresAt - now)} left</div>}
    </>;
  }

  const tryCode = async () => {
    setBusy(true); setErr('');
    const r = await checkAccess(code);
    setBusy(false);
    if (r.ok) setSt(r); else setErr(WHY[r.reason] ?? 'That code isn\'t valid.');
  };
  const tryOwner = async () => {
    setBusy(true); setErr('');
    try {
      if (await ownerSignIn(pw)) { setSt({ ok: true, kind: 'owner' }); return; }
      setErr('Wrong owner password.');
    } catch { setErr(WHY.offline); } finally { setBusy(false); }
  };

  return (
    <div className="gate">
      <div className="gcard">
        <div className="glogo">SME</div>
        <h1>Sparks Command</h1>
        {!ownerMode ? <>
          <p className="gdim">Enter the access code you were given.</p>
          <input className="gin" value={code} autoFocus placeholder="XXXX-XXXX" autoCapitalize="characters" autoComplete="off"
            onChange={ev => setCode(ev.target.value.toUpperCase())} onKeyDown={ev => ev.key === 'Enter' && code && tryCode()} />
          <button className="gbtn" disabled={busy || !code.trim()} onClick={tryCode}>{busy ? 'Checking…' : 'Unlock'}</button>
          {err && <div className="gerr">{err}</div>}
          <button className="glink" onClick={() => { setOwnerMode(true); setErr(''); }}>Owner sign-in</button>
        </> : <>
          <p className="gdim">Owner password</p>
          <input className="gin" type="password" value={pw} autoFocus onChange={ev => setPw(ev.target.value)} onKeyDown={ev => ev.key === 'Enter' && pw && tryOwner()} />
          <button className="gbtn" disabled={busy || !pw} onClick={tryOwner}>{busy ? 'Checking…' : 'Sign in'}</button>
          {err && <div className="gerr">{err}</div>}
          <button className="glink" onClick={() => { setOwnerMode(false); setErr(''); }}>Use an access code</button>
        </>}
      </div>
    </div>
  );
}

export { clearAccess };
