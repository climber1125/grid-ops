// /access — instructor page: class passwords, trial codes, and signing this device out.
import { useEffect, useState } from 'react';
import { call, ownerPw, ownerSignIn, left, lockDevice } from './license';
import { StudentProgress } from './Progress';
import { Roster, type RosterEntry } from './Roster';
import './gate.css';

type Code = { code: string; name: string; days: number; createdAt: number; activatedAt: number | null; expiresAt: number | null; revoked: boolean; lastSeen: number | null };
type Cls = { id: string; name: string; password: string; endsAt: number; off: boolean; createdAt: number };

const when = (t: number | null) => (t ? new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—');
const day = (t: number) => new Date(t).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
const isoDay = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const endOf = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d, 23, 59, 59).getTime(); };

export default function AdminApp() {
  const [pw, setPw] = useState(ownerPw() ?? '');
  const [authed, setAuthed] = useState(false);
  const [codes, setCodes] = useState<Code[]>([]);
  const [cls, setCls] = useState<Cls[]>([]);
  const [rosters, setRosters] = useState<Record<string, RosterEntry[]>>({});
  const [rosterOpen, setRosterOpen] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  // class form
  const [cName, setCName] = useState('');
  const [cPw, setCPw] = useState('');
  const [cEnd, setCEnd] = useState(isoDay(Date.now() + 14 * 86400000));
  const [editId, setEditId] = useState<string | null>(null);
  // trial form
  const [tName, setTName] = useState('');
  const [tDays, setTDays] = useState(5);
  const [fresh, setFresh] = useState('');
  const [showOld, setShowOld] = useState(false);

  const load = async (p = pw) => {
    const r = await call({ action: 'list', admin: p });
    if (r.ok) { setCodes(r.codes); setCls(r.classes ?? []); setRosters(r.rosters ?? {}); setAuthed(true); } else { setAuthed(false); setMsg(r.error ?? 'Sign-in failed'); }
  };
  useEffect(() => { if (pw) load().catch(() => setMsg('Can\'t reach the server.')); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!authed) {
    const go = async () => { try { if (await ownerSignIn(pw)) load(pw); else setMsg('Wrong instructor password.'); } catch { setMsg('Can\'t reach the server.'); } };
    return (
      <div className="gate"><div className="gcard">
        <div className="glogo">SME</div>
        <h1>Instructor access</h1>
        <p className="gdim">Instructor password</p>
        <input className="gin gpw" type="password" value={pw} autoFocus onChange={ev => setPw(ev.target.value)} onKeyDown={ev => ev.key === 'Enter' && pw && go()} />
        <button className="gbtn" disabled={!pw} onClick={go}>Sign in</button>
        {msg && <div className="gerr">{msg}</div>}
      </div></div>
    );
  }

  const now = Date.now();
  const copy = (t: string, label = 'Copied') => { navigator.clipboard?.writeText(t).then(() => setMsg(label), () => setMsg(t)); };
  const saveClass = async () => {
    const r = await call({ action: 'classSet', admin: pw, id: editId, name: cName, password: cPw, endsAt: endOf(cEnd) });
    if (r.ok) {
      setMsg(cPw ? `Saved. Students enter "${cPw}" or their student ID at ${location.origin}` : 'Saved. Add the roster below; students sign in with their student IDs.');
      setCName(''); setCPw(''); setEditId(null); if (!editId && r.id) setRosterOpen(r.id); load();
    }
    else setMsg(r.error ?? 'Failed');
  };
  const edit = (c: Cls) => { setEditId(c.id); setCName(c.name); setCPw(c.password); setCEnd(isoDay(Math.max(c.endsAt, now + 86400000))); window.scrollTo(0, 0); };
  const classOff = async (c: Cls) => { const r = await call({ action: 'classOff', admin: pw, id: c.id }); setMsg(r.ok ? `${c.name} turned off` : (r.error ?? 'Failed')); load(); };
  const makeTrial = async () => {
    const r = await call({ action: 'create', admin: pw, name: tName, days: tDays });
    if (r.ok) { setFresh(r.code); setTName(''); load(); } else setMsg(r.error ?? 'Failed');
  };
  const trialAct = async (action: 'revoke' | 'extend', code: string) => {
    const r = await call({ action, admin: pw, code, days: 1 });
    setMsg(r.ok ? (action === 'revoke' ? `${code} turned off` : `${code} extended a day`) : (r.error ?? 'Failed'));
    load();
  };
  const active = cls.filter(c => !c.off && c.endsAt > now);
  const old = cls.filter(c => c.off || c.endsAt <= now);
  const codeStatus = (c: Code) => c.revoked ? <span className="gtag off">OFF</span>
    : !c.expiresAt ? <span className="gtag new">NOT USED YET · {c.days}d</span>
    : c.expiresAt <= now ? <span className="gtag off">EXPIRED</span>
    : <span className="gtag on">{left(c.expiresAt - now)} LEFT</span>;

  return (
    <div className="gadmin">
      <header><b>Instructor access</b><span className="grow"><a href="/">Simulator</a><a href="/learn">Course</a><button className="glink" onClick={() => { lockDevice(); location.href = '/'; }}>Sign this device out</button></span></header>
      {msg && <div className="gmsg">{msg}</div>}

      <StudentProgress admin={pw} />

      <section className="gsec">
        <h2>{editId ? 'Change class' : 'Classes and student IDs'}</h2>
        <p className="gdim">Give each student their own ID from the class roster, or one shared class password, or both. Access ends on the class end date. Turning a class off locks everyone in it out within 10 minutes.</p>
        <div className="gnew">
          <input className="gin" placeholder="Class name (e.g. Distribution ops, Dec)" value={cName} onChange={ev => setCName(ev.target.value)} />
          <input className="gin gpwin" placeholder="Class password (optional)" value={cPw} onChange={ev => setCPw(ev.target.value)} />
          <label>Ends <input className="gin gdate" type="date" value={cEnd} min={isoDay(now)} onChange={ev => setCEnd(ev.target.value)} /></label>
          <button className="gbtn" disabled={!cName.trim() || !cEnd} onClick={saveClass}>{editId ? 'Save' : 'Add class'}</button>
          {editId && <button className="gbtn sm ghost" onClick={() => { setEditId(null); setCName(''); setCPw(''); }}>Cancel</button>}
        </div>
        <div className="glist">
          {active.map(c => (
            <div key={c.id} className="gitem">
              <div><b>{c.name}</b> <span className="gtag on">ENDS {day(c.endsAt).toUpperCase()}</span>
                <div className="gpwshow">{c.password ? <>Class password: <b className="mono">{c.password}</b></> : 'Student IDs only'} · {(rosters[c.id] ?? []).length} on roster</div></div>
              <div className="grow">
                <button className="gbtn sm" onClick={() => setRosterOpen(rosterOpen === c.id ? null : c.id)}>{rosterOpen === c.id ? 'Close roster' : 'Students'}</button>
                {c.password && <button className="gbtn sm ghost" onClick={() => copy(c.password, 'Password copied')}>Copy</button>}
                <button className="gbtn sm ghost" onClick={() => edit(c)}>Change</button>
                <button className="gbtn sm danger" onClick={() => classOff(c)}>Turn off</button>
              </div>
              {rosterOpen === c.id && <Roster key={c.id + (rosters[c.id] ?? []).length} admin={pw} classId={c.id} className={c.name} roster={rosters[c.id] ?? []} onSaved={load} />}
            </div>
          ))}
          {!active.length && <div className="gdim">No class is open right now. Add one above.</div>}
          {old.length > 0 && <button className="glink" onClick={() => setShowOld(!showOld)}>{showOld ? 'Hide' : 'Show'} ended classes ({old.length})</button>}
          {showOld && old.map(c => (
            <div key={c.id} className="gitem dim">
              <div><b>{c.name}</b> <span className="gtag off">{c.off ? 'OFF' : 'ENDED'}</span><div className="gdim">Ended {day(c.endsAt)}{c.password ? <> · <span className="mono">{c.password}</span></> : null} · {(rosters[c.id] ?? []).length} students</div></div>
              <div className="grow"><button className="gbtn sm ghost" onClick={() => edit(c)}>Reopen</button></div>
            </div>
          ))}
        </div>
      </section>

      <section className="gsec">
        <h2>Trial codes</h2>
        <p className="gdim">One person, a set number of days, starting the first time they use it.</p>
        <div className="gnew">
          <input className="gin" placeholder="Who it's for" value={tName} onChange={ev => setTName(ev.target.value)} />
          <label>Days <input className="gin gdays" type="number" min={1} max={365} value={tDays} onChange={ev => setTDays(Number(ev.target.value))} /></label>
          <button className="gbtn" onClick={makeTrial}>Make code</button>
        </div>
        {fresh && (
          <div className="gfresh">
            <div>New code: <b className="gbig">{fresh}</b></div>
            <div className="grow"><button className="gbtn sm" onClick={() => copy(`${location.origin}/?code=${fresh}`, 'Link copied')}>Copy link</button><button className="gbtn sm" onClick={() => copy(fresh)}>Copy code</button></div>
          </div>
        )}
        <div className="glist">
          {codes.map(c => (
            <div key={c.code} className="gitem">
              <div><b className="mono">{c.code}</b> {codeStatus(c)}<div>{c.name}</div>
                <div className="gdim">First used {when(c.activatedAt)} · Last seen {when(c.lastSeen)}</div></div>
              <div className="grow">
                <button className="gbtn sm" onClick={() => copy(`${location.origin}/?code=${c.code}`, 'Link copied')}>Link</button>
                <button className="gbtn sm ghost" onClick={() => trialAct('extend', c.code)}>+1 day</button>
                {!c.revoked && <button className="gbtn sm danger" onClick={() => trialAct('revoke', c.code)}>Turn off</button>}
              </div>
            </div>
          ))}
          {!codes.length && <div className="gdim">No trial codes.</div>}
        </div>
      </section>
    </div>
  );
}
