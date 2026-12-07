// Roster editor for one class: names and student IDs. Each ID is that student's personal password.
import { useState } from 'react';
import { call } from './license';

export type RosterEntry = { name: string; sid: string; added: number };

const toText = (r: RosterEntry[]) => r.map(x => `${x.name}, ${x.sid}`).join('\n');
const parse = (t: string) => t.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
  const parts = l.split(/[,\t;]/).map(x => x.trim());
  return { name: parts[0], sid: parts[1] ?? '' };
});

export function Roster({ admin, classId, className, roster, onSaved }: { admin: string; classId: string; className: string; roster: RosterEntry[]; onSaved(): void }) {
  const [text, setText] = useState(() => toText(roster));
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true); setMsg('');
    const r = await call({ action: 'rosterSet', admin, classId, students: parse(text) });
    setBusy(false);
    if (r.ok) { setText(toText(r.roster)); setMsg(`Saved ${r.roster.length} students.`); onSaved(); } else setMsg(r.error ?? 'Failed');
  };
  const slips = () => {
    const site = location.origin;
    const rows = parse(text).filter(x => x.sid);
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<!doctype html><title>${className} sign-in slips</title><style>body{font-family:system-ui,sans-serif;margin:20px}div{display:inline-block;width:46%;margin:1%;padding:14px;border:1px dashed #999;box-sizing:border-box;break-inside:avoid}b{font-size:18px}code{font-size:22px;letter-spacing:.08em}small{color:#555}</style>`
      + rows.map(x => `<div><small>${className}</small><br><b>${x.name.replace(/</g, '&lt;')}</b><br>Student ID: <code>${x.sid.replace(/</g, '&lt;')}</code><br><small>Sign in at ${site}</small></div>`).join('')
      + `<script>window.print()<\/script>`);
    w.document.close();
  };
  return (
    <div className="groster">
      <div className="gdim">One student per line: <b>Name, ID</b>. Use your NLC student IDs, or leave the ID off and the site makes a 6-digit one. Each ID is that student's personal password for this class.</div>
      <textarea className="gin gta" rows={Math.min(14, Math.max(5, text.split('\n').length + 1))} value={text} placeholder={'Jane Doe, 100245\nMarcus Lee, 100246\nSam Ortiz'} onChange={ev => setText(ev.target.value)} />
      <div className="grow">
        <button className="gbtn sm" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save roster'}</button>
        <button className="gbtn sm ghost" disabled={!roster.length} onClick={slips}>Print sign-in slips</button>
        {msg && <span className="gdim">{msg}</span>}
      </div>
      <div className="gdim">Removing a line locks that student out within 10 minutes. Their progress stays on your board.</div>
    </div>
  );
}
