// Instructor view of every student's course progress, grouped by class.
import { useEffect, useMemo, useState } from 'react';
import { MODULES } from '../learn/store';

type Result = { score: number; total: number; passed: boolean; at: number; tries: number };
type Rec = { key: string; studentId?: string; name: string; track: 'core' | 'operator'; results: Record<string, Result>; read: Record<string, number>; drills: Record<string, number>; group: string; groupName: string; updatedAt: number; created: number };
type ClassInfo = { id: string; name: string; endsAt: number; off: boolean };

const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' });
};
const pct = (r: Result) => Math.round((r.score / r.total) * 100);

async function post(body: Record<string, unknown>) {
  const r = await fetch('/.netlify/functions/progress', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return r.json();
}

export function StudentProgress({ admin }: { admin: string }) {
  const [recs, setRecs] = useState<Rec[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [rosters, setRosters] = useState<Record<string, { name: string; sid: string }[]>>({});
  const [group, setGroup] = useState<string>('all');
  const [open, setOpen] = useState<string | null>(null);
  const [msg, setMsg] = useState('Loading…');

  const load = async () => {
    try {
      const r = await post({ action: 'list', admin });
      if (r.ok) { setRecs(r.records); setClasses(r.classes); setRosters(r.rosters ?? {}); setMsg(''); } else setMsg(r.error ?? 'Could not load progress');
    } catch { setMsg('Can\'t reach the server.'); }
  };
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const groups = useMemo(() => {
    const seen = new Map<string, string>();
    for (const c of classes) seen.set(c.id, c.name);
    for (const r of recs) if (!seen.has(r.group)) seen.set(r.group, r.groupName);
    return [...seen.entries()].filter(([id]) => recs.some(r => r.group === id) || classes.some(c => c.id === id && !c.off && c.endsAt > Date.now()));
  }, [recs, classes]);
  const shown = recs.filter(r => group === 'all' || r.group === group).sort((a, b) => a.name.localeCompare(b.name));
  // Students on a roster who haven't opened the course yet.
  const waiting = Object.entries(rosters).filter(([g]) => group === 'all' || g === group).flatMap(([g, list]) => {
    const cname = classes.find(c => c.id === g)?.name ?? '';
    return list.filter(x => !recs.some(r => r.group === g && r.studentId === x.sid)).map(x => ({ ...x, cname }));
  });

  const summary = (r: Rec) => {
    const res = Object.values(r.results);
    const passed = MODULES.filter(m => r.results[m.id]?.passed).length;
    const avg = res.length ? Math.round(res.reduce((a, x) => a + x.score / x.total, 0) / res.length * 100) : null;
    return { passed, avg, tried: res.length };
  };

  const csv = () => {
    const head = ['Student', 'Student ID', 'Class', 'Track', 'Modules passed', 'Average best score', 'Last active', ...MODULES.map((m, i) => `${i + 1}. ${m.title}`)];
    const rows = shown.map(r => {
      const s = summary(r);
      return [r.name, r.studentId ?? '', r.groupName, r.track, `${s.passed}/${MODULES.length}`, s.avg === null ? '' : `${s.avg}%`, new Date(r.updatedAt).toLocaleString(),
        ...MODULES.map(m => { const x = r.results[m.id]; return x ? `${x.passed ? 'Passed' : 'Not passed'} ${pct(x)}% (${x.tries} tries)` : r.read[m.id] ? 'Read' : ''; })];
    });
    const text = [head, ...rows].map(row => row.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
    a.download = `student-progress-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };
  const remove = async (r: Rec) => {
    if (!window.confirm(`Remove ${r.name}'s progress record? Their own device keeps its copy.`)) return;
    await post({ action: 'remove', admin, key: r.key }); load();
  };

  return (
    <section className="gsec">
      <h2>Student progress</h2>
      <p className="gdim">Updates as students work. Each student is listed under their class.</p>
      <div className="grow">
        <select className="gin gsel" value={group} onChange={ev => setGroup(ev.target.value)}>
          <option value="all">All classes ({recs.length})</option>
          {groups.map(([id, name]) => <option key={id} value={id}>{name} ({recs.filter(r => r.group === id).length})</option>)}
        </select>
        <button className="gbtn sm ghost" onClick={load}>Refresh</button>
        <button className="gbtn sm" disabled={!shown.length} onClick={csv}>Export spreadsheet (CSV)</button>
      </div>
      {msg && <div className="gdim">{msg}</div>}
      {!msg && !shown.length && !waiting.length && <div className="gdim">No students yet. They show up here after they sign in to the course.</div>}
      {(shown.length > 0 || waiting.length > 0) && (
        <div className="gtable">
          <div className="gtr gth"><span>Student</span><span>Modules passed</span><span>Avg score</span><span>Last active</span></div>
          {shown.map(r => {
            const s = summary(r);
            const isOpen = open === r.key;
            return (
              <div key={r.key} className={`gstu ${isOpen ? 'open' : ''}`}>
                <button className="gtr" onClick={() => setOpen(isOpen ? null : r.key)}>
                  <span><b>{r.name}</b><small>{r.studentId ? `ID ${r.studentId} · ` : ''}{r.track === 'operator' ? 'Operator' : 'Lineman'}{group === 'all' ? ` · ${r.groupName}` : ''}</small></span>
                  <span><span className="gbar"><i style={{ width: `${(s.passed / MODULES.length) * 100}%` }} /></span>{s.passed}/{MODULES.length}</span>
                  <span>{s.avg === null ? '—' : `${s.avg}%`}</span>
                  <span>{ago(r.updatedAt)}</span>
                </button>
                <div className="gcells">
                  {MODULES.map((m, i) => {
                    const x = r.results[m.id];
                    const cls = x?.passed ? 'p' : x ? 'f' : r.read[m.id] ? 'r' : '';
                    return <span key={m.id} className={`gcell ${cls}`} title={`${i + 1}. ${m.title}: ${x ? `${x.passed ? 'passed' : 'not passed'}, best ${pct(x)}%, ${x.tries} tries` : r.read[m.id] ? 'read, check not taken' : 'not started'}`}>{i + 1}</span>;
                  })}
                </div>
                {isOpen && (
                  <div className="gdetail">
                    {MODULES.map((m, i) => {
                      const x = r.results[m.id];
                      return (
                        <div key={m.id} className="gdrow">
                          <span>{i + 1}. {m.title}</span>
                          <span className={x?.passed ? 'gok' : x ? 'gno' : 'gdim'}>{x ? `${x.passed ? 'Passed' : 'Not passed'} · best ${pct(x)}% · ${x.tries} ${x.tries === 1 ? 'try' : 'tries'}` : r.read[m.id] ? 'Read' : 'Not started'}</span>
                          <span className="gdim">{x ? new Date(x.at).toLocaleDateString([], { month: 'short', day: 'numeric' }) : ''}{r.drills[m.id] ? ' · drill ✔' : ''}</span>
                        </div>
                      );
                    })}
                    <button className="glink" onClick={() => remove(r)}>Remove this record</button>
                  </div>
                )}
              </div>
            );
          })}
          {waiting.map(x => (
            <div key={x.cname + x.sid} className="gstu gwait"><div className="gtr"><span><b>{x.name}</b><small>ID {x.sid}{group === 'all' ? ` · ${x.cname}` : ''}</small></span><span className="gdim">Hasn't signed in yet</span><span>—</span><span>—</span></div></div>
          ))}
          <div className="glegend"><span className="gcell p">✔</span> passed <span className="gcell f">!</span> taken, not passed <span className="gcell r">·</span> read only <span className="gcell">·</span> not started</div>
        </div>
      )}
    </section>
  );
}
