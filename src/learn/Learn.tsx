// /learn — the course: lessons, knowledge checks, sim drills and a completion record.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { SECTIONS, type Module } from './types';
import { MODULES, PASS, current, signIn, update, signOut, students, questionsFor, progress, syncDown, syncUp, type Student, type Track } from './store';
import { KEYS } from './keys';
import { DEEP, GLOSSARY } from './deep';
import { CH1 } from './chapters1';
import { CH2 } from './chapters2';
import { CH3 } from './chapters3';

const CHAPTERS: Record<string, string> = { ...CH1, ...CH2, ...CH3 };
import { saved as savedAccess } from '../access/license';
import './learn.css';

// ── tiny markup renderer ──
function inline(t: string): ReactNode[] {
  return t.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : p));
}
function Rich({ text }: { text: string }) {
  // Each blank-line block is split into runs: bullet lines become a list, numbered lines an ordered list,
  // a lone **Heading** line a heading, anything else a paragraph.
  const out: ReactNode[] = [];
  text.trim().split(/\n\s*\n/).forEach((block, bi) => {
    const lines = block.split('\n');
    let i = 0;
    while (i < lines.length) {
      const l = lines[i];
      if (/^- /.test(l) || /^\d+\. /.test(l)) {
        const ordered = /^\d+\. /.test(l);
        const items: string[] = [];
        while (i < lines.length && (ordered ? /^\d+\. / : /^- /).test(lines[i])) { items.push(lines[i].replace(/^(- |\d+\. )/, '')); i++; }
        const li = items.map((t, j) => <li key={j}>{inline(t)}</li>);
        out.push(ordered ? <ol key={`${bi}-${i}`}>{li}</ol> : <ul key={`${bi}-${i}`}>{li}</ul>);
        continue;
      }
      const head = l.match(/^\*\*([^*]+)\*\*$/);
      if (head) { out.push(<h4 key={`${bi}-${i}`}>{head[1]}</h4>); i++; continue; }
      const para: string[] = [];
      while (i < lines.length && !/^(- |\d+\. )/.test(lines[i]) && !/^\*\*[^*]+\*\*$/.test(lines[i])) { para.push(lines[i]); i++; }
      out.push(<p key={`${bi}-${i}`}>{inline(para.join(' '))}</p>);
    }
  });
  return <>{out}</>;
}

function ReadMore({ text, open: start = false }: { text: string; open?: boolean }) {
  const [open, setOpen] = useState(start);
  return (
    <section className={`lnmore ${open ? 'open' : ''}`}>
      <button className="lnmoreh" onClick={() => setOpen(!open)}>{open ? '▾' : '▸'} Read more: worked examples, field scenarios, common mistakes</button>
      {open && <div className="lnles"><Rich text={text} /></div>}
    </section>
  );
}

function KeyPoints({ m, track }: { m: Module; track: Track }) {
  const keys = (KEYS[m.id] ?? []).filter(k => track === 'operator' || !k.startsWith('op:'));
  if (!keys.length) return null;
  return (
    <section className="lnkeys">
      <div className="lnoph">Key points to know</div>
      <ul>{keys.map((k, i) => <li key={i}>{k.startsWith('op:') ? <><span className="lntag">Operator</span> {k.slice(3).trim()}</> : k}</li>)}</ul>
    </section>
  );
}

const drillHref = (scen?: string) => (scen === 'X' ? '/?instructor' : scen ? `/?scen=${scen}` : '/');
const fmt = (t: number) => new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });

export default function Learn() {
  // A student who unlocked with their ID is signed in as themselves; no name to type.
  const acc = savedAccess();
  const idName = acc?.kind === 'student' ? acc.name : null;
  const [s, setS] = useState<Student | null>(() => { if (idName) { const c = current(); return c?.name === idName ? c : signIn(idName); } return current(); });
  const [open, setOpen] = useState<string | null>(() => new URLSearchParams(location.search).get('m'));
  const [record, setRecord] = useState(false);
  const [study, setStudy] = useState(() => new URLSearchParams(location.search).has('study'));
  const refresh = () => setS(current());
  // Pick up progress saved from this student's other devices.
  const who = s?.name;
  useEffect(() => { if (who) syncDown(who).then(ch => { if (ch) setS(current()); syncUp(who); }); }, [who]);

  if (!s) return <SignIn onIn={st => setS(st)} />;
  if (record) return <Record s={s} onBack={() => setRecord(false)} />;
  if (study) return <StudyGuide s={s} onBack={() => { setStudy(false); history.replaceState(null, '', '/learn'); }} />;
  const mod = MODULES.find(m => m.id === open);
  if (mod) return <ModuleView s={s} m={mod} onBack={() => { setOpen(null); history.replaceState(null, '', '/learn'); }} onChange={refresh} onNext={id => { setOpen(id); window.scrollTo(0, 0); }} />;

  const p = progress(s);
  return (
    <div className="ln">
      <Header s={s} onOut={() => { signOut(); setS(null); }} />
      <main>
        <div className="lnhero">
          <div>
            <h1>Distribution operations course</h1>
            <p className="lnlead">{MODULES.length} modules from basic distribution to smart grid, each with a lesson, a knowledge check and a drill on the live simulator. Pass each check at {Math.round(PASS * 100)}% or better.</p>
          </div>
          <div className="lnprog">
            <div className="lnring" style={{ ['--p' as any]: p.pct }}><span>{p.pct}%</span></div>
            <div><b>{p.done} of {p.total}</b> modules passed</div>
            <button className="lnbtn sm" onClick={() => setRecord(true)}>Completion record</button>
            <button className="lnbtn sm ghost" onClick={() => { setStudy(true); history.replaceState(null, '', '/learn?study'); window.scrollTo(0, 0); }}>📖 Study guide</button>
          </div>
        </div>
        <div className="lntrack">
          <span>Track:</span>
          {(['core', 'operator'] as Track[]).map(t => (
            <button key={t} className={`lnchip ${s.track === t ? 'on' : ''}`} onClick={() => { update(s.name, x => { x.track = t; }); refresh(); }}>
              {t === 'core' ? 'Lineman (core)' : 'Control room operator'}
            </button>
          ))}
          <span className="lndim">{s.track === 'core' ? 'Core lessons and questions.' : 'Adds the operator deep-dive and extra questions in every module.'}</span>
        </div>
        {SECTIONS.map(sec => (
          <section key={sec.id}>
            <h2>{sec.name}</h2>
            <div className="lngrid">
              {MODULES.filter(m => m.section === sec.id).map(m => {
                const r = s.results[m.id];
                const n = MODULES.indexOf(m) + 1;
                return (
                  <button key={m.id} className={`lncard ${r?.passed ? 'done' : ''}`} onClick={() => { setOpen(m.id); history.replaceState(null, '', `/learn?m=${m.id}`); window.scrollTo(0, 0); }}>
                    <div className="lnnum">{String(n).padStart(2, '0')}</div>
                    <div className="lnct">{m.title}</div>
                    <div className="lnstat">
                      {r?.passed ? <span className="ok">✔ Passed {Math.round((r.score / r.total) * 100)}%</span> : r ? <span className="no">Retry · best {Math.round((r.score / r.total) * 100)}%</span> : s.read[m.id] ? <span className="lndim">Read · check not taken</span> : <span className="lndim">Not started</span>}
                      {m.drill.soon ? <span className="lnsoon">Sim drill soon</span> : s.drills[m.id] ? <span className="ok">Drill ✔</span> : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}

function Header({ s, onOut }: { s: Student; onOut(): void }) {
  const byId = savedAccess()?.kind === 'student';
  return (
    <header className="lnh">
      <a href="/learn" className="lnbrand"><span className="lnlogo">SME</span><b>Sparks Command</b><span className="lndim">Course</span></a>
      <span className="sp" />
      <span className="lnwho">{s.name}</span>
      <a href="/">Simulator</a>
      {!byId && <button className="lnlink" onClick={onOut}>Switch student</button>}
    </header>
  );
}

function SignIn({ onIn }: { onIn(s: Student): void }) {
  const [name, setName] = useState('');
  const [track, setTrack] = useState<Track>('core');
  const list = students();
  return (
    <div className="ln lncenter">
      <div className="lnsign">
        <div className="lnlogo big">SME</div>
        <h1>Distribution operations course</h1>
        <p className="lndim">Use the same full name on every device so your progress follows you and your instructor can see it.</p>
        {list.length > 0 && <div className="lnpick">{list.map(st => <button key={st.name} className="lnchip" onClick={() => onIn(signIn(st.name))}>{st.name} · {progress(st).pct}%</button>)}</div>}
        <input className="lnin" placeholder="Your full name (first and last)" value={name} onChange={ev => setName(ev.target.value)} onKeyDown={ev => ev.key === 'Enter' && name.trim() && onIn(signIn(name, track))} />
        <div className="lntrack c">
          {(['core', 'operator'] as Track[]).map(t => <button key={t} className={`lnchip ${track === t ? 'on' : ''}`} onClick={() => setTrack(t)}>{t === 'core' ? 'Lineman (core)' : 'Control room operator'}</button>)}
        </div>
        <button className="lnbtn" disabled={!name.trim()} onClick={() => onIn(signIn(name, track))}>Start</button>
      </div>
    </div>
  );
}

function ModuleView({ s, m, onBack, onChange, onNext }: { s: Student; m: Module; onBack(): void; onChange(): void; onNext(id: string): void }) {
  const [attempt, setAttempt] = useState(0);
  // Options are shuffled for every attempt so the right answer isn't always in the same spot.
  const qs = useMemo(() => questionsFor(m, s.track).map(q => {
    const order = q.options.map((_, i) => i).sort(() => Math.random() - 0.5);
    return { ...q, options: order.map(i => q.options[i]), answer: order.indexOf(q.answer) };
  }), [m, s.track, attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  const [ans, setAns] = useState<(number | null)[]>(() => qs.map(() => null));
  const [checked, setChecked] = useState(false);
  const idx = MODULES.indexOf(m);
  const next = MODULES[idx + 1];
  const r = s.results[m.id];
  const score = ans.filter((a, i) => a === qs[i].answer).length;

  useEffect(() => { if (!s.read[m.id]) { update(s.name, x => { x.read[m.id] = Date.now(); }); onChange(); } }, [m.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setAns(qs.map(() => null)); setChecked(false); }, [m.id, qs]);

  const submit = () => {
    setChecked(true);
    const passed = score / qs.length >= PASS;
    update(s.name, x => {
      const prev = x.results[m.id];
      const best = !prev || score / qs.length >= prev.score / prev.total;
      x.results[m.id] = best ? { score, total: qs.length, passed: passed || !!prev?.passed, at: Date.now(), tries: (prev?.tries ?? 0) + 1 } : { ...prev!, tries: prev!.tries + 1, passed: prev!.passed || passed };
    });
    onChange();
  };
  const retry = () => { setAttempt(a => a + 1); };

  return (
    <div className="ln">
      <Header s={s} onOut={() => { signOut(); location.href = '/learn'; }} />
      <main className="lnmod">
        <button className="lnlink" onClick={onBack}>‹ All modules</button>
        <div className="lnkick">Module {String(idx + 1).padStart(2, '0')} · {SECTIONS.find(x => x.id === m.section)!.name}</div>
        <h1>{m.title}</h1>
        <article className="lnsum"><div className="lnoph">Overview</div><div className="lnles"><Rich text={m.core} /></div></article>
        {CHAPTERS[m.id] && <article className="lnchap"><div className="lnoph">Chapter {String(idx + 1).padStart(2, '0')} · Reading</div><div className="lnles"><Rich text={CHAPTERS[m.id]} /></div></article>}
        {s.track === 'operator' && <article className="lnop"><div className="lnoph">Operator deep-dive</div><Rich text={m.operator} /></article>}
        {DEEP[m.id] && <ReadMore text={DEEP[m.id]} />}

        <KeyPoints m={m} track={s.track} />

        <section className="lndrill">
          <div className="lnoph">Practice it in the simulator</div>
          <p>{m.drill.text}</p>
          {m.drill.soon
            ? <span className="lnsoon">Coming in the next update</span>
            : <div className="lnrow">
                <a className="lnbtn sm" href={drillHref(m.drill.scen)} target="_blank" rel="noreferrer" onClick={() => { update(s.name, x => { x.drills[m.id] = Date.now(); }); onChange(); }}>Open the drill ↗</a>
                {s.drills[m.id] ? <span className="ok">Opened {fmt(s.drills[m.id])}</span> : null}
              </div>}
        </section>

        <section className="lnquiz">
          <h2>Knowledge check <span className="lndim">· {qs.length} questions · pass at {Math.round(PASS * 100)}%</span></h2>
          {r && !checked && <p className={r.passed ? 'ok' : 'no'}>{r.passed ? `Passed · best ${Math.round((r.score / r.total) * 100)}% on ${fmt(r.at)}` : `Not passed yet · best ${Math.round((r.score / r.total) * 100)}%`}</p>}
          {qs.map((q, i) => (
            <div key={i} className="lnq">
              <div className="lnqq">{i + 1}. {q.q}{q.operator ? <span className="lntag">Operator</span> : null}</div>
              {q.options.map((o, j) => {
                const picked = ans[i] === j;
                const cls = !checked ? (picked ? 'pick' : '') : j === q.answer ? 'right' : picked ? 'wrong' : '';
                return <button key={j} className={`lnopt ${cls}`} disabled={checked} onClick={() => setAns(a => a.map((x, k) => (k === i ? j : x)))}>{o}</button>;
              })}
              {checked && <div className={`lnwhy ${ans[i] === q.answer ? 'ok' : 'no'}`}>{ans[i] === q.answer ? 'Correct. ' : 'Not quite. '}{q.why}</div>}
            </div>
          ))}
          {!checked
            ? <button className="lnbtn" disabled={ans.some(a => a === null)} onClick={submit}>Check answers</button>
            : <div className="lnresult">
                <div className={score / qs.length >= PASS ? 'ok big' : 'no big'}>{score} of {qs.length} · {score / qs.length >= PASS ? 'Passed' : 'Not passed'}</div>
                <div className="lnrow">
                  <button className="lnbtn sm ghost" onClick={retry}>Try again</button>
                  {next && <button className="lnbtn sm" onClick={() => onNext(next.id)}>Next: {next.title} ›</button>}
                </div>
              </div>}
        </section>
      </main>
    </div>
  );
}

function Record({ s, onBack }: { s: Student; onBack(): void }) {
  const p = progress(s);
  return (
    <div className="ln lnrec">
      <div className="lnnoprint lnrow" style={{ padding: 16 }}>
        <button className="lnlink" onClick={onBack}>‹ Back</button>
        <span className="sp" />
        <button className="lnbtn sm" onClick={() => window.print()}>Print or save as PDF</button>
      </div>
      <div className="lnpaper">
        <div className="lnrow"><span className="lnlogo">SME</span><b>Sparks Command · Distribution operations course</b></div>
        <h1>Training record</h1>
        <div className="lnmeta">
          <div><span>Student</span><b>{s.name}</b></div>
          <div><span>Track</span><b>{s.track === 'core' ? 'Lineman (core)' : 'Control room operator'}</b></div>
          <div><span>Progress</span><b>{p.done} of {p.total} modules passed</b></div>
          <div><span>Printed</span><b>{fmt(Date.now())}</b></div>
        </div>
        <table>
          <thead><tr><th>#</th><th>Module</th><th>Result</th><th>Score</th><th>Attempts</th><th>Date</th><th>Sim drill</th></tr></thead>
          <tbody>{MODULES.map((m, i) => { const r = s.results[m.id]; return (
            <tr key={m.id}>
              <td>{i + 1}</td><td>{m.title}</td>
              <td>{r?.passed ? 'Passed' : r ? 'Not passed' : '—'}</td>
              <td>{r ? `${r.score}/${r.total}` : '—'}</td>
              <td>{r?.tries ?? '—'}</td>
              <td>{r ? fmt(r.at) : '—'}</td>
              <td>{m.drill.soon ? 'n/a' : s.drills[m.id] ? fmt(s.drills[m.id]) : '—'}</td>
            </tr>
          ); })}</tbody>
        </table>
        <div className="lnsig"><div>Instructor signature</div><div>Date</div></div>
        <p className="lndim" style={{ fontSize: 11 }}>Self-paced training record from the Sparks Command simulator. Scores are recorded on the device used.</p>
      </div>
    </div>
  );
}

function StudyGuide({ s, onBack }: { s: Student; onBack(): void }) {
  return (
    <div className="ln lnstudy">
      <div className="lnnoprint lnrow lnstudybar">
        <button className="lnlink" onClick={onBack}>‹ Back to the course</button>
        <span className="sp" />
        <span className="lndim">{s.track === 'core' ? 'Lineman (core) track' : 'Operator track'}</span>
        <button className="lnbtn sm" onClick={() => window.print()}>Print or save as PDF</button>
      </div>
      <main className="lnmod">
        <h1>Study guide</h1>
        <p className="lnlead">Every overview, chapter, worked example and key point, plus a glossary. {s.track === 'operator' ? 'Operator deep-dives and operator points are included.' : 'Switch to the operator track on the course page to add the operator material.'}</p>
        <nav className="lntoc">
          {SECTIONS.map(sec => (
            <div key={sec.id}><b>{sec.name}</b>
              <ol>{MODULES.filter(m => m.section === sec.id).map(m => <li key={m.id} value={MODULES.indexOf(m) + 1}><a href={`#${m.id}`}>{m.title}</a></li>)}</ol>
            </div>
          ))}
          <div><b>Reference</b><ol><li value={24}><a href="#glossary">Glossary</a></li></ol></div>
        </nav>
        {MODULES.map((m, i) => (
          <article key={m.id} id={m.id} className="lnsmod">
            <div className="lnkick">Module {String(i + 1).padStart(2, '0')} · {SECTIONS.find(x => x.id === m.section)!.name}</div>
            <h2>{m.title}</h2>
            <div className="lnsum"><div className="lnoph">Overview</div><div className="lnles"><Rich text={m.core} /></div></div>
            {CHAPTERS[m.id] && <div className="lnchap"><div className="lnoph">Chapter reading</div><div className="lnles"><Rich text={CHAPTERS[m.id]} /></div></div>}
            {s.track === 'operator' && <div className="lnop"><div className="lnoph">Operator deep-dive</div><Rich text={m.operator} /></div>}
            {DEEP[m.id] && <div className="lnmore open"><div className="lnoph">Read more</div><div className="lnles"><Rich text={DEEP[m.id]} /></div></div>}
            <KeyPoints m={m} track={s.track} />
            <a className="lnlink lnnoprint" href={`/learn?m=${m.id}`}>Take the knowledge check ›</a>
          </article>
        ))}
        <Glossary />
      </main>
    </div>
  );
}

function Glossary() {
  return (
    <article id="glossary" className="lnsmod">
      <div className="lnkick">Reference</div>
      <h2>Glossary</h2>
      <dl className="lngloss">{GLOSSARY.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
    </article>
  );
}
