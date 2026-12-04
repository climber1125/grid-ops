// /access — owner page for making, extending and turning off trial access codes.
import { useEffect, useState } from 'react';
import { call, ownerPw, ownerSignIn, left } from './license';
import './gate.css';

type Code = { code: string; name: string; days: number; createdAt: number; activatedAt: number | null; expiresAt: number | null; revoked: boolean; lastSeen: number | null };

const when = (t: number | null) => (t ? new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—');

export default function AdminApp() {
  const [pw, setPw] = useState(ownerPw() ?? '');
  const [authed, setAuthed] = useState(false);
  const [codes, setCodes] = useState<Code[]>([]);
  const [name, setName] = useState('');
  const [days, setDays] = useState(5);
  const [msg, setMsg] = useState('');
  const [fresh, setFresh] = useState('');

  const load = async (p = pw) => {
    const r = await call({ action: 'list', admin: p });
    if (r.ok) { setCodes(r.codes); setAuthed(true); } else { setAuthed(false); setMsg(r.error ?? 'Sign-in failed'); }
  };
  useEffect(() => { if (pw) load().catch(() => setMsg('Can\'t reach the server.')); }, []);

  if (!authed) {
    return (
      <div className="gate"><div className="gcard">
        <div className="glogo">SME</div>
        <h1>Access codes</h1>
        <p className="gdim">Owner password</p>
        <input className="gin" type="password" value={pw} autoFocus onChange={ev => setPw(ev.target.value)}
          onKeyDown={async ev => { if (ev.key === 'Enter' && pw && await ownerSignIn(pw)) load(pw); else if (ev.key === 'Enter') setMsg('Wrong owner password.'); }} />
        <button className="gbtn" disabled={!pw} onClick={async () => { if (await ownerSignIn(pw)) load(pw); else setMsg('Wrong owner password.'); }}>Sign in</button>
        {msg && <div className="gerr">{msg}</div>}
      </div></div>
    );
  }

  const link = (c: string) => `${location.origin}/?code=${c}`;
  const copy = (t: string) => { navigator.clipboard?.writeText(t).then(() => setMsg('Copied'), () => setMsg(t)); };
  const create = async () => {
    const r = await call({ action: 'create', admin: pw, name, days });
    if (r.ok) { setFresh(r.code); setName(''); setMsg(''); load(); } else setMsg(r.error ?? 'Failed');
  };
  const act = async (action: 'revoke' | 'extend', code: string, d?: number) => {
    const r = await call({ action, admin: pw, code, days: d });
    setMsg(r.ok ? (action === 'revoke' ? `${code} turned off` : `${code} extended`) : (r.error ?? 'Failed'));
    load();
  };
  const now = Date.now();
  const status = (c: Code) => c.revoked ? <span className="gtag off">OFF</span>
    : !c.expiresAt ? <span className="gtag new">NOT USED YET · {c.days}d</span>
    : c.expiresAt <= now ? <span className="gtag off">EXPIRED</span>
    : <span className="gtag on">{left(c.expiresAt - now)} LEFT</span>;

  return (
    <div className="gadmin">
      <header><b>Access codes</b><a href="/">Open the console ›</a></header>
      <section className="gnew">
        <input className="gin" placeholder="Who is it for (e.g. Mike – Denton class)" value={name} onChange={ev => setName(ev.target.value)} />
        <label>Days <input className="gin gdays" type="number" min={1} max={365} value={days} onChange={ev => setDays(Number(ev.target.value))} /></label>
        <button className="gbtn" onClick={create}>Make code</button>
      </section>
      <p className="gdim">The clock starts the first time the code is used. Turning a code off locks it within 10 minutes.</p>
      {fresh && (
        <div className="gfresh">
          <div>New code: <b className="gbig">{fresh}</b></div>
          <div className="gdim">{link(fresh)}</div>
          <div className="grow"><button className="gbtn sm" onClick={() => copy(link(fresh))}>Copy link</button><button className="gbtn sm" onClick={() => copy(fresh)}>Copy code</button></div>
        </div>
      )}
      {msg && <div className="gdim">{msg}</div>}
      <div className="glist">
        {codes.map(c => (
          <div key={c.code} className="gitem">
            <div><b className="mono">{c.code}</b> {status(c)}<div>{c.name}</div>
              <div className="gdim">Made {when(c.createdAt)} · First used {when(c.activatedAt)} · Last seen {when(c.lastSeen)}</div></div>
            <div className="grow">
              <button className="gbtn sm" onClick={() => copy(link(c.code))}>Link</button>
              <button className="gbtn sm" onClick={() => act('extend', c.code, 1)}>+1 day</button>
              {!c.revoked && <button className="gbtn sm danger" onClick={() => act('revoke', c.code)}>Turn off</button>}
            </div>
          </div>
        ))}
        {!codes.length && <div className="gdim">No codes yet.</div>}
      </div>
    </div>
  );
}
