// Transmission operator (TO) console: 138 kV one-line, line loading, frequency,
// the G1 peaker, switching orders for the substation tech, the line crew,
// RC directives and the TO ⇄ DO hotline. Runs on the same live grid as the
// distribution console, so every move here shows up there and back.
import { useEffect, useRef, useState } from 'react';
import { useCtx, age } from './ctx';
import {
  txState, TX_BUSES, TX_LINES, DIST_SUBS, GEN_MAX, UFLS_HZ, LINE_CREW, TECH,
  brk, dsc, cs, loadPct, distMw, shedSoFar, type TxState, type TxOrder, type TxDirective,
} from '../sim/transmission';
import './transmission.css';

const BX: Record<string, number> = { NX: 70, CH: 300, IW: 500, BS: 700, WX: 930 };
const pctCls = (p: number) => (p >= 100 ? 'c-red' : p >= 90 ? 'c-amber' : 'c-green');
const fmt = (n: number, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toFixed(d);

export function TransmissionView() {
  const { e, flash } = useCtx();
  const [, setTick] = useState(0);
  useEffect(() => { const id = setInterval(() => setTick(t => t + 1), 500); return () => clearInterval(id); }, []);
  const x = txState(e);
  const [selDev, setSelDev] = useState<string | null>(null);
  const [genMw, setGenMw] = useState(GEN_MAX);

  const ctl = (id: string, action: 'open' | 'close') => {
    const r = e.txControl(id, action) as { ok: boolean; reason?: string } | null;
    if (r && !r.ok) flash(r.reason ?? 'Rejected', 'warn'); else flash(`${id} ${action.toUpperCase()} sent`, 'info');
    setSelDev(null);
  };
  const gen = (cmd: 'start' | 'stop' | 'set', mw = 0) => {
    const r = e.txGenCmd(cmd, mw) as { ok: boolean; reason?: string } | null;
    if (r && !r.ok) flash(r.reason ?? 'Rejected', 'warn');
  };

  const hz = x.freq;
  const load = distMw(e);
  const nxMw = x.flows['801'] ?? 0, wxMw = -(x.flows['804'] ?? 0);

  return (
    <div className="trn">
      <div className="trn-top">
        <Meter label="System frequency" value={`${hz.toFixed(3)} Hz`} cls={hz < UFLS_HZ + 0.1 ? 'c-red' : hz < 59.95 ? 'c-amber' : 'c-green'} sub={`UFLS stage 1 at ${UFLS_HZ} Hz`} />
        <Meter label="Sparks load" value={`${fmt(load)} MW`} sub={DIST_SUBS.map(s => `${s} ${fmt(x.subMw[s] ?? 0)}`).join(' · ')} />
        <Meter label="North interchange" value={`${fmt(nxMw)} MW`} sub="import on Line 801" />
        <Meter label="West interchange" value={`${fmt(wxMw)} MW`} sub="import on Line 804" />
        <div className="trn-gen">
          <div className="lbl">G1 peaker · Ironwood</div>
          <div className={`val ${x.gen.state === 'online' ? 'c-green' : x.gen.state === 'starting' ? 'c-amber' : 'dim'}`}>
            {x.gen.state === 'off' ? 'OFF' : x.gen.state === 'starting' ? `STARTING ${x.gen.readyT ? age(x.gen.readyT - e.s.t) : ''}` : `${fmt(x.gen.mw)} MW`}
          </div>
          <div className="row">
            {x.gen.state === 'off'
              ? <button className="btn sm" onClick={() => gen('start', genMw)}>Start</button>
              : <button className="btn sm" onClick={() => gen('stop')}>Stop</button>}
            <input type="number" min={2} max={GEN_MAX} value={genMw} onChange={ev => setGenMw(Number(ev.target.value))} />
            <span className="dim">MW</span>
            {x.gen.state !== 'off' && <button className="btn sm" onClick={() => gen('set', genMw)}>Set</button>}
          </div>
        </div>
      </div>

      <div className="trn-olwrap">
      <OneLine x={x} sel={selDev} onSel={setSelDev} />
      {selDev && <ControlCard x={x} id={selDev} onCtl={ctl} onClose={() => setSelDev(null)} onTech={(a) => { e.txSingle(selDev, a); flash(`Order written for ${TECH}: ${a} ${selDev}`, 'info'); setSelDev(null); }} />}
      </div>

      <div className="trn-cols">
        <Orders x={x} />
        <div className="trn-col">
          <Directives x={x} side="TO" />
          <Crews x={x} />
          <Clearances x={x} />
        </div>
        <Hotline x={x} side="TO" />
      </div>
    </div>
  );
}

function Meter({ label, value, sub, cls }: { label: string; value: string; sub?: string; cls?: string }) {
  return <div className="trn-meter"><div className="lbl">{label}</div><div className={`val ${cls ?? ''}`}>{value}</div>{sub && <div className="sub dim">{sub}</div>}</div>;
}

function OneLine({ x, sel, onSel }: { x: TxState; sel: string | null; onSel(id: string): void }) {
  const { e } = useCtx();
  const Y = 110, now = e.s.t;
  const brkBox = (id: string, cx: number) => {
    const d = x.dev[id]; if (!d) return null;
    const col = d.lockout ? 'var(--red)' : d.open ? 'var(--green)' : 'var(--red)';
    return (
      <g key={id} className="trn-dev" onClick={() => onSel(id)}>
        <rect x={cx - 9} y={Y - 9} width={18} height={18} fill={d.open ? 'var(--bg)' : col} stroke={col} strokeWidth={2} />
        {sel === id && <rect x={cx - 13} y={Y - 13} width={26} height={26} fill="none" stroke="var(--cyan)" strokeWidth={1.5} />}
        {d.tags.length > 0 && <text x={cx} y={Y - 14} textAnchor="middle" className="trn-tag">HOLD</text>}
        {d.lockout && <text x={cx} y={Y + 24} textAnchor="middle" className="trn-tag">LO</text>}
        <text x={cx} y={Y + (d.lockout ? 34 : 24)} textAnchor="middle" className="trn-id">{id}</text>
      </g>
    );
  };
  const discSym = (id: string, cx: number) => {
    const d = x.dev[id]; if (!d) return null;
    return (
      <g key={id} className="trn-dev" onClick={() => onSel(id)}>
        <line x1={cx - 7} y1={Y} x2={cx + 7} y2={d.open ? Y - 9 : Y} stroke={d.open ? 'var(--green)' : 'var(--text)'} strokeWidth={2.5} />
        <circle cx={cx - 7} cy={Y} r={2.5} fill="var(--text)" /><circle cx={cx + 7} cy={Y} r={2.5} fill="var(--text)" />
        {sel === id && <rect x={cx - 11} y={Y - 13} width={22} height={18} fill="none" stroke="var(--cyan)" strokeWidth={1.5} />}
        <text x={cx} y={Y - 16} textAnchor="middle" className="trn-id">{id}</text>
      </g>
    );
  };
  return (
    <div className="trn-ol">
      <svg viewBox="0 42 1000 212" preserveAspectRatio="xMidYMid meet">
        {TX_LINES.map(l => {
          const a = BX[l.a] + 18, b = BX[l.b] - 18;
          const live = x.live[l.a] && x.live[l.b] && !x.dev[brk(l.id, 1)].open && !x.dev[brk(l.id, 2)].open;
          const p = loadPct(x, l), f = x.flows[l.id] ?? 0;
          const mid = (a + b) / 2;
          const col = !live ? 'var(--dim)' : p >= 100 ? 'var(--red)' : p >= 90 ? 'var(--amber)' : 'var(--cyan)';
          const grounded = x.grounds[l.id];
          return (
            <g key={l.id}>
              <line x1={a} y1={Y} x2={b} y2={Y} stroke={col} strokeWidth={live ? 3.5 : 2} strokeDasharray={x.faults[l.id] && !x.faults[l.id].repaired ? '6 4' : undefined} />
              {brkBox(brk(l.id, 1), a + 24)}
              {discSym(dsc(l.id, 1), a + 60)}
              {discSym(dsc(l.id, 2), b - 60)}
              {brkBox(brk(l.id, 2), b - 24)}
              <text x={mid} y={Y - 30} textAnchor="middle" className="trn-lname">{l.name} · {l.miles} mi</text>
              {live && Math.abs(f) > 0.05 && <text x={mid} y={Y + 50} textAnchor="middle" className={`trn-flow ${pctCls(p)}`}>{f > 0 ? '→' : '←'} {fmt(Math.abs(f))} MW · {Math.round(p)}%</text>}
              <text x={mid} y={Y + 66} textAnchor="middle" className="trn-rate">{l.rating}/{l.emerg} MVA</text>
              {grounded && <text x={mid} y={Y + 82} textAnchor="middle" className="trn-tag">⏚ GROUNDED</text>}
              {x.faults[l.id] && !x.faults[l.id].repaired && <text x={mid} y={Y - 46} textAnchor="middle" className="trn-tag">⚡ FAULT{x.faults[l.id].found ? ` · ${x.faults[l.id].cause}` : ''}</text>}
              {x.over[l.id] && <text x={mid} y={Y + 98} textAnchor="middle" className="trn-tag">OVERLOAD {age(now - x.over[l.id].since)}</text>}
            </g>
          );
        })}
        {TX_BUSES.map(b => {
          const cx = BX[b.id], live = x.live[b.id];
          return (
            <g key={b.id}>
              <rect x={cx - 18} y={Y - 40} width={36} height={80} rx={3} fill={live ? 'var(--bg3)' : 'var(--bg)'} stroke={live ? 'var(--text)' : 'var(--red)'} strokeWidth={2} />
              <text x={cx} y={Y + 4} textAnchor="middle" className="trn-bus">{b.id}</text>
              <text x={cx} y={Y - 50} textAnchor="middle" className="trn-bname">{b.name}</text>
              {b.source && <text x={cx} y={Y + 58} textAnchor="middle" className="trn-rate">138 kV source</text>}
              {(DIST_SUBS as readonly string[]).includes(b.id) && (() => {
                const id = cs(b.id), d = x.dev[id];
                const fed = live && !d.open;
                return (
                  <g>
                    <line x1={cx} y1={Y + 40} x2={cx} y2={Y + 120} stroke={fed ? 'var(--cyan)' : 'var(--dim)'} strokeWidth={2} />
                    <g className="trn-dev" onClick={() => onSel(id)}>
                      <rect x={cx - 9} y={Y + 66} width={18} height={18} fill={d.open ? 'var(--bg)' : 'var(--red)'} stroke={d.open ? 'var(--green)' : 'var(--red)'} strokeWidth={2} />
                      {sel === id && <rect x={cx - 13} y={Y + 62} width={26} height={26} fill="none" stroke="var(--cyan)" strokeWidth={1.5} />}
                      <text x={cx + 16} y={Y + 80} className="trn-id">{id}</text>
                    </g>
                    <text x={cx} y={Y + 134} textAnchor="middle" className={fed ? 'trn-sub' : 'trn-sub c-red'}>{fed ? `${fmt(x.subMw[b.id] ?? 0)} MW` : 'DEAD'}</text>
                    {b.id === 'IW' && x.gen.state !== 'off' && <text x={cx - 22} y={Y + 100} textAnchor="end" className="trn-sub c-green">G1 {fmt(x.gen.mw)} MW</text>}
                  </g>
                );
              })()}
            </g>
          );
        })}
      </svg>
      <div className="trn-legend dim">■ red = closed · □ green = open · click a device to operate · disconnects go through the substation tech</div>
    </div>
  );
}

function ControlCard({ x, id, onCtl, onClose, onTech }: { x: TxState; id: string; onCtl(id: string, a: 'open' | 'close'): void; onClose(): void; onTech(a: 'open' | 'close'): void }) {
  const d = x.dev[id];
  const disc = id.startsWith('D');
  return (
    <div className="trn-card">
      <div className="h"><b>{id}</b><span className="dim">{disc ? 'Disconnect (manual, substation tech)' : id.startsWith('CS') ? 'Circuit switcher (SCADA)' : 'Breaker (SCADA)'}</span><span className="sp" /><a onClick={onClose}>✕</a></div>
      <div>Status: <b className={d.open ? 'c-green' : 'c-red'}>{d.open ? 'OPEN' : 'CLOSED'}</b>{d.lockout ? <b className="c-red"> · LOCKOUT</b> : null}{d.tags.length ? <b className="c-amber"> · HOLD {d.tags.join(', ')}</b> : null}</div>
      <div className="row">
        {disc ? <>
          <button className="btn sm" disabled={d.open} onClick={() => onTech('open')}>Write order: open</button>
          <button className="btn sm" disabled={!d.open} onClick={() => onTech('close')}>Write order: close</button>
        </> : <>
          <button className="btn sm" disabled={d.open} onClick={() => onCtl(id, 'open')}>Open</button>
          <button className="btn sm" disabled={!d.open} onClick={() => onCtl(id, 'close')}>Close</button>
        </>}
      </div>
    </div>
  );
}

function Orders({ x }: { x: TxState }) {
  const { e, flash } = useCtx();
  const [line, setLine] = useState('801');
  const orders = Object.values(x.orders).sort((a, b) => b.t - a.t);
  const active = orders.filter(o => o.status === 'Active');
  const done = orders.filter(o => o.status !== 'Active').slice(0, 4);
  const issue = (o: TxOrder) => { const r = e.txIssueStep(o.id) as { ok: boolean; reason?: string } | null; if (r && !r.ok) flash(r.reason ?? 'Blocked', 'warn'); };
  return (
    <div className="trn-col">
      <div className="trn-h">Transmission switching</div>
      <div className="row">
        <select value={line} onChange={ev => setLine(ev.target.value)}>{TX_LINES.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
        <button className="btn sm" onClick={() => e.txOrder(line, 'out')}>Order: take out</button>
        <button className="btn sm" onClick={() => e.txOrder(line, 'in')}>Order: return</button>
      </div>
      {active.length === 0 && <div className="dim trn-empty">No active orders.</div>}
      {active.map(o => {
        const st = o.steps[o.cur];
        return (
          <div key={o.id} className="trn-order">
            <div className="h"><b>{o.id}</b><span className="dim">Line {o.line} · {o.kind === 'out' ? 'out of service' : o.kind === 'in' ? 'return to service' : 'single step'}</span><span className="sp" /><a onClick={() => e.txCancel(o.id)}>cancel</a></div>
            <ol>
              {o.steps.map((s, i) => (
                <li key={i} className={s.status === 'Done' ? 'done' : i === o.cur ? 'cur' : ''}>
                  <span className="who">{s.who === 'TECH' ? TECH : s.who}</span> {s.label}
                  {i === o.cur && s.status !== 'Pending' && <span className="st"> · {s.status}</span>}
                  {s.note && <div className="note dim">{s.note}</div>}
                </li>
              ))}
            </ol>
            {st && (st.status === 'Pending' || st.status === 'Blocked') && <button className="btn sm on" onClick={() => issue(o)}>{st.who === 'SCADA' ? 'Execute on SCADA' : st.who === 'TECH' ? `Issue to ${TECH}` : st.action === 'clearance' ? `Issue clearance to ${LINE_CREW}` : 'Confirm'}</button>}
            {st?.status === 'RepeatBack' && <div className="row"><span className="c-amber">{TECH} repeated back — check it against the step:</span><button className="btn sm on" onClick={() => e.txConfirmStep(o.id, true)}>Correct</button><button className="btn sm" onClick={() => e.txConfirmStep(o.id, false)}>Wrong</button></div>}
          </div>
        );
      })}
      {done.map(o => <div key={o.id} className="dim trn-done">{o.id} · Line {o.line} {o.kind} · {o.status}</div>)}
    </div>
  );
}

function Crews({ x }: { x: TxState }) {
  const { e, flash } = useCtx();
  const [line, setLine] = useState('801');
  return (
    <div>
      <div className="trn-h">Transmission field units</div>
      {Object.entries(x.crews).map(([id, c]) => (
        <div key={id} className="trn-crew"><b>{id}</b> <span className="dim">{id === TECH ? 'substation tech' : 'line crew'}</span> · {c.status}{c.task ? ` · ${c.task}` : ''}{c.until ? ` · ${age(c.until - e.s.t)}` : ''}</div>
      ))}
      <div className="row">
        <select value={line} onChange={ev => setLine(ev.target.value)}>{TX_LINES.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
        <button className="btn sm" onClick={() => { const r = e.txPatrolLine(line) as { ok: boolean; reason?: string } | null; if (r && !r.ok) flash(r.reason ?? '', 'warn'); }}>Patrol with {LINE_CREW}</button>
      </div>
    </div>
  );
}

function Clearances({ x }: { x: TxState }) {
  const list = Object.values(x.clearances).sort((a, b) => b.t - a.t).slice(0, 4);
  if (!list.length) return null;
  return (
    <div>
      <div className="trn-h">Clearances</div>
      {list.map(c => <div key={c.id} className="trn-crew"><b>{c.id}</b> · Line {c.line} · {c.holder} · <span className={c.status === 'Active' ? 'c-amber' : 'dim'}>{c.status}</span></div>)}
    </div>
  );
}

export function Directives({ x, side }: { x: TxState; side: 'TO' | 'DO' }) {
  const { e } = useCtx();
  const open = x.directives.filter(d => d.to === side && d.status === 'Open');
  const recent = x.directives.filter(d => d.to === side && d.status !== 'Open').slice(-2);
  if (!open.length && !recent.length) return side === 'TO' ? <div><div className="trn-h">Directives</div><div className="dim trn-empty">None.</div></div> : null;
  return (
    <div>
      <div className="trn-h">{side === 'TO' ? 'Directives from the RC' : 'Directives from transmission'}</div>
      {open.map(d => <DirRow key={d.id} d={d} side={side} onAck={() => e.txAck(d.id)} onRelay={() => e.txRelayDir(d.id)} />)}
      {recent.map(d => <div key={d.id} className="dim trn-done">{d.id} · {d.kind} · done</div>)}
    </div>
  );
}
function DirRow({ d, side, onAck, onRelay }: { d: TxDirective; side: 'TO' | 'DO'; onAck(): void; onRelay(): void }) {
  const { e } = useCtx();
  const shed = d.kind === 'shed' && d.baseKw != null ? shedSoFar(e, d) : null;
  return (
    <div className="trn-dir">
      <div><b className="c-red">{d.id}</b> <span className="dim">from {d.from}</span>{d.due ? <span className="c-amber"> · due {age(d.due - e.s.t)}</span> : null}</div>
      <div>{d.text}</div>
      {shed != null && <div>Shed so far: <b className={shed + 0.05 >= (d.mw ?? 0) ? 'c-green' : 'c-amber'}>{fmt(shed)} / {d.mw} MW</b></div>}
      <div className="row">
        {side === 'TO' && d.kind === 'shed' && <button className="btn sm on" onClick={onRelay}>Relay to distribution</button>}
        {(side === 'DO' || d.kind !== 'shed') && <button className="btn sm" onClick={onAck}>{d.kind === 'shed' ? 'Report complete' : 'Acknowledge'}</button>}
      </div>
    </div>
  );
}

export function Hotline({ x, side, compact }: { x: TxState; side: 'TO' | 'DO'; compact?: boolean }) {
  const { e } = useCtx();
  const box = useRef<HTMLDivElement>(null);
  const msgs = x.msgs.slice(compact ? -6 : -60);
  useEffect(() => { box.current?.scrollTo(0, box.current.scrollHeight); }, [msgs.length]);
  const quick = side === 'TO'
    ? ['Line out of service — expect reduced capacity, hold off on load transfers.', 'Lines restored, normal configuration.', 'Request you hold all feeder restorations until further notice.']
    : ['Distribution copies.', 'Feeders restored, all load back.', 'Requesting status on the 138 kV.'];
  return (
    <div className={`trn-col trn-hot ${compact ? 'compact' : ''}`}>
      <div className="trn-h">{side === 'TO' ? 'Log · hotline to distribution' : 'Hotline to transmission'}</div>
      <div className="trn-msgs" ref={box}>
        {msgs.map(m => <div key={m.id} className={`m f-${m.from.replace(/[^A-Z0-9]/g, '')}`}><span className="t mono dim">{fmtT(m.t, e)}</span> <b>{m.from}{m.to ? `→${m.to}` : ''}</b> {m.text}</div>)}
      </div>
      <form className="row" onSubmit={ev => { ev.preventDefault(); const i = (ev.currentTarget.elements.namedItem('hl') as HTMLInputElement); if (i.value.trim()) { e.txSend(side, i.value); i.value = ''; } }}>
        <input name="hl" placeholder={side === 'TO' ? 'Message to distribution…' : 'Message to transmission…'} />
        <button className="btn sm">Send</button>
      </form>
      {!compact && <div className="row wrap">{quick.map(q => <button key={q} className="btn xs" onClick={() => e.txSend(side, q)}>{q.split(' — ')[0].slice(0, 34)}</button>)}</div>}
    </div>
  );
}
function fmtT(t: number, e: { hhmm(t?: number): string }) { try { return e.hhmm(t); } catch { return String(Math.round(t)); } }

/** Distribution-side strip: open transmission directives + the hotline. Shown on the DO console. */
export function DoHotlineBanner() {
  const { e } = useCtx();
  const [open, setOpen] = useState(false);
  const x = (e.s as any).tx as TxState | undefined;
  if (!x) return null;
  const dirs = x.directives.filter(d => d.to === 'DO' && d.status === 'Open');
  const lastTo = [...x.msgs].reverse().find(m => m.from === 'TO' && m.to === 'DO');
  const recentTo = lastTo && e.s.t - lastTo.t < 120;
  if (!dirs.length && !open && !recentTo) return null;
  return (
    <div className="do-hot">
      {dirs.map(d => <DirRow key={d.id} d={d} side="DO" onAck={() => e.txAck(d.id)} onRelay={() => undefined} />)}
      {!dirs.length && recentTo && !open && <div className="trn-dir"><b>TO:</b> {lastTo!.text}</div>}
      <div className="row"><a onClick={() => setOpen(!open)}>{open ? 'hide hotline' : 'hotline to transmission'}</a></div>
      {open && <Hotline x={x} side="DO" compact />}
    </div>
  );
}

