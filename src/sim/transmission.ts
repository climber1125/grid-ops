// ─────────────────────────────────────────────────────────────
// Transmission layer for Sparks Command (138 kV).
// Two interchanges feed the three distribution substations through a
// chain of four lines: NX ─801─ CH ─802─ IW ─803─ BS ─804─ WX.
// Each line has a breaker and a disconnect at both ends; each station
// has a high-side circuit switcher (CS-xx) to its distribution transformer.
// A 12 MW peaking unit sits on the Ironwood 138 kV bus.
// The model decides which distribution substations have a source; the
// distribution solver treats the rest as dead (see network.solve).
// ─────────────────────────────────────────────────────────────
import type { Engine } from './engine';

export type TxBus = 'NX' | 'CH' | 'IW' | 'BS' | 'WX';
export interface TxLine { id: string; name: string; a: TxBus; b: TxBus; x: number; rating: number; emerg: number; miles: number }
export const TX_BUSES: { id: TxBus; name: string; source?: boolean }[] = [
  { id: 'NX', name: 'NORTH INTERCHANGE', source: true },
  { id: 'CH', name: 'CEDAR HOLLOW' },
  { id: 'IW', name: 'IRONWOOD' },
  { id: 'BS', name: 'BLUESTEM' },
  { id: 'WX', name: 'WEST INTERCHANGE', source: true },
];
/** Ratings in MVA: normal (continuous) and emergency (15-minute). */
export const TX_LINES: TxLine[] = [
  { id: '801', name: 'Line 801', a: 'NX', b: 'CH', x: 0.06, rating: 20, emerg: 23, miles: 6.2 },
  { id: '802', name: 'Line 802', a: 'CH', b: 'IW', x: 0.04, rating: 16, emerg: 19, miles: 3.1 },
  { id: '803', name: 'Line 803', a: 'IW', b: 'BS', x: 0.04, rating: 16, emerg: 19, miles: 2.8 },
  { id: '804', name: 'Line 804', a: 'BS', b: 'WX', x: 0.07, rating: 22, emerg: 25, miles: 7.4 },
];
export const DIST_SUBS = ['CH', 'IW', 'BS'] as const;
export const GEN_BUS: TxBus = 'IW';
export const GEN_MAX = 12;
/** Underfrequency load shedding, stage 1 at 59.3 Hz. Critical-facility feeders are never on a UFLS relay. */
export const UFLS_FEEDERS = ['CH-1210', 'BS-3120'];
export const UFLS_HZ = 59.3;
export const CRITICAL_FEEDERS = ['CH-1220', 'IW-2110', 'IW-2120'];
export const TECH = 'T-50';      // substation technician
export const LINE_CREW = 'TL-1'; // transmission line crew

/** Device ids: breaker B<line><1|2>, disconnect D<line><1|2> (1 = the line's "a" end), circuit switcher CS-<sub>. */
export const brk = (l: string, end: 1 | 2) => `B${l}${end}`;
export const dsc = (l: string, end: 1 | 2) => `D${l}${end}`;
export const cs = (sub: string) => `CS-${sub}`;
export function txDevInfo(id: string): { kind: 'breaker' | 'disc' | 'cs'; line?: TxLine; end?: 1 | 2; bus: TxBus } | null {
  if (id.startsWith('CS-')) return { kind: 'cs', bus: id.slice(3) as TxBus };
  const m = /^([BD])(\d{3})([12])$/.exec(id);
  if (!m) return null;
  const line = TX_LINES.find(l => l.id === m[2]);
  if (!line) return null;
  const end = Number(m[3]) as 1 | 2;
  return { kind: m[1] === 'B' ? 'breaker' : 'disc', line, end, bus: end === 1 ? line.a : line.b };
}
export const busName = (b: string) => TX_BUSES.find(x => x.id === b)?.name ?? b;

export interface TxDev { open: boolean; lockout: boolean; tags: string[]; ops: number }
export interface TxFault { line: string; permanent: boolean; t: number; cause: string; found: boolean; repaired: boolean; tripsAfterTest: number }
export interface TxStep { label: string; who: 'SCADA' | 'TECH' | 'TO' | 'CREW'; dev?: string; action: 'open' | 'close' | 'ground' | 'unground' | 'clearance' | 'release'; at?: TxBus; status: 'Pending' | 'Issued' | 'Travel' | 'RepeatBack' | 'Working' | 'Done' | 'Blocked'; doneT?: number; note?: string }
export interface TxOrder { id: string; line: string; kind: 'out' | 'in' | 'single'; steps: TxStep[]; cur: number; status: 'Active' | 'Done' | 'Cancelled'; t: number }
export interface TxClearance { id: string; line: string; holder: string; status: 'Active' | 'Released'; t: number; releasedT?: number }
export interface TxDirective { id: string; t: number; from: 'RC' | 'TO'; to: 'TO' | 'DO'; kind: 'shed' | 'restore' | 'hold' | 'info'; mw?: number; text: string; status: 'Open' | 'Done'; baseKw?: number; due?: number; doneT?: number }
export interface TxMsg { id: number; t: number; from: 'RC' | 'TO' | 'DO' | 'T-50' | 'TL-1' | 'SYSTEM'; to?: string; text: string }
export interface TxState {
  dev: Record<string, TxDev>;
  grounds: Record<string, boolean>;
  faults: Record<string, TxFault>;
  flows: Record<string, number>;       // MW, positive from a → b
  live: Record<string, boolean>;       // 138 kV bus energized
  subMw: Record<string, number>;
  freq: number;
  fEvt: null | { t0: number; nadir: number; settle: number; recover: number };
  gen: { state: 'off' | 'starting' | 'online'; mw: number; target: number; readyT?: number };
  over: Record<string, { since: number; peak: number }>;
  orders: Record<string, TxOrder>;
  clearances: Record<string, TxClearance>;
  directives: TxDirective[];
  msgs: TxMsg[];
  crews: Record<string, { at: TxBus | 'yard' | 'line'; status: 'Available' | 'Travel' | 'Working' | 'Patrol'; until?: number; line?: string; task?: string }>;
  uflsShed: string[];          // feeders tripped by UFLS or a load-shed directive, waiting for release
  shedHold: boolean;           // true until the RC releases shed load
  testCloses: Record<string, number>;
}

// ── State ────────────────────────────────────────────────────
export function txState(e: Engine): TxState {
  const s = e.s as any;
  if (!s.tx) {
    const dev: Record<string, TxDev> = {};
    for (const l of TX_LINES) for (const end of [1, 2] as const) {
      dev[brk(l.id, end)] = { open: false, lockout: false, tags: [], ops: 0 };
      dev[dsc(l.id, end)] = { open: false, lockout: false, tags: [], ops: 0 };
    }
    for (const sub of DIST_SUBS) dev[cs(sub)] = { open: false, lockout: false, tags: [], ops: 0 };
    s.tx = {
      dev, grounds: {}, faults: {}, flows: {}, live: {}, subMw: {}, freq: 60, fEvt: null,
      gen: { state: 'off', mw: 0, target: 0 }, over: {}, orders: {}, clearances: {}, directives: [], msgs: [],
      crews: { [TECH]: { at: 'yard', status: 'Available' }, [LINE_CREW]: { at: 'yard', status: 'Available' } },
      uflsShed: [], shedHold: false, testCloses: {},
    } as TxState;
    txSolve(e);
  }
  return s.tx as TxState;
}

const lineIn = (x: TxState, l: TxLine) =>
  !x.dev[brk(l.id, 1)].open && !x.dev[brk(l.id, 2)].open && !x.dev[dsc(l.id, 1)].open && !x.dev[dsc(l.id, 2)].open && !x.grounds[l.id];

/** Distribution substations with no transmission source. */
export function deadSubs(e: Engine): Set<string> {
  const x = (e.s as any).tx as TxState | undefined;
  const out = new Set<string>();
  if (!x) return out;
  for (const sub of DIST_SUBS) if (!x.live[sub] || x.dev[cs(sub)].open) out.add(sub);
  return out;
}

/** Which 138 kV buses are live, and a DC power flow for the line flows. */
export function txSolve(e: Engine) {
  const x = (e.s as any).tx as TxState;
  // Energization: BFS from the interchanges through in-service lines.
  const live: Record<string, boolean> = {};
  const q: TxBus[] = [];
  for (const b of TX_BUSES) if (b.source) { live[b.id] = true; q.push(b.id); }
  while (q.length) {
    const b = q.shift()!;
    for (const l of TX_LINES) {
      if (!lineIn(x, l) || x.faults[l.id]) continue;
      const o = l.a === b ? l.b : l.b === b ? l.a : null;
      if (o && !live[o]) { live[o] = true; q.push(o); }
    }
  }
  x.live = live;
  // Injections (MW): distribution load (negative), peaker (positive).
  const inj: Record<string, number> = { NX: 0, CH: 0, IW: 0, BS: 0, WX: 0 };
  for (const sub of DIST_SUBS) inj[sub] -= live[sub] && !x.dev[cs(sub)].open ? (x.subMw[sub] ?? 0) : 0;
  if (live[GEN_BUS] && x.gen.state === 'online') inj[GEN_BUS] += x.gen.mw;
  // DC flow: interchanges are slack at angle 0; solve the live non-slack buses.
  const unk = (['CH', 'IW', 'BS'] as TxBus[]).filter(b => live[b]);
  const idx = new Map(unk.map((b, i) => [b, i]));
  const n = unk.length;
  const B = Array.from({ length: n }, () => new Array(n + 1).fill(0));
  const used = TX_LINES.filter(l => lineIn(x, l) && !x.faults[l.id] && live[l.a] && live[l.b]);
  for (const l of used) {
    const y = 1 / l.x;
    const i = idx.get(l.a), j = idx.get(l.b);
    if (i !== undefined) B[i][i] += y;
    if (j !== undefined) B[j][j] += y;
    if (i !== undefined && j !== undefined) { B[i][j] -= y; B[j][i] -= y; }
  }
  unk.forEach((b, i) => { B[i][n] = inj[b] / 100; });
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(B[r][c]) > Math.abs(B[p][c])) p = r;
    [B[c], B[p]] = [B[p], B[c]];
    if (Math.abs(B[c][c]) < 1e-12) continue;
    for (let r = 0; r < n; r++) if (r !== c) { const f = B[r][c] / B[c][c]; for (let k = c; k <= n; k++) B[r][k] -= f * B[c][k]; }
  }
  const th: Record<string, number> = { NX: 0, WX: 0 };
  unk.forEach((b, i) => { th[b] = Math.abs(B[i][i]) > 1e-12 ? B[i][n] / B[i][i] : 0; });
  const flows: Record<string, number> = {};
  for (const l of TX_LINES) flows[l.id] = used.includes(l) ? ((th[l.a] ?? 0) - (th[l.b] ?? 0)) / l.x * 100 : 0;
  x.flows = flows;
}

export const mva = (mw: number) => Math.abs(mw) / 0.95;
export const loadPct = (x: TxState, l: TxLine) => (mva(x.flows[l.id] ?? 0) / l.rating) * 100;

// ── Messages and directives ─────────────────────────────────
export function txMsg(e: Engine, from: TxMsg['from'], text: string, to?: string) {
  const x = txState(e);
  x.msgs.push({ id: ++e.s.seq, t: e.s.t, from, to, text });
  if (x.msgs.length > 200) x.msgs.splice(0, x.msgs.length - 200);
  e.log('DISPATCH', 'info', `${from}${to ? ` → ${to}` : ''}: ${text}`);
}
export function txDirective(e: Engine, d: Omit<TxDirective, 'id' | 't' | 'status'>) {
  const x = txState(e);
  const dir: TxDirective = { ...d, id: e.nextId('DIR', 100), t: e.s.t, status: 'Open' };
  x.directives.push(dir);
  txMsg(e, d.from, d.text, d.to);
  if (d.to === 'DO') e.alarm(`dir:${dir.id}`, `TRANSMISSION DIRECTIVE ${dir.id}: ${d.text}`, 1);
  return dir;
}
/** MW the distribution system is carrying right now (all three stations). */
export function distMw(e: Engine) { let kw = 0; for (const [f, r] of Object.entries(e.readings)) if (!f.startsWith('TX-')) kw += r.kw; return kw / 1000; }

// ── Control: breakers and circuit switchers (SCADA) ─────────
export function txScada(e: Engine, id: string, action: 'open' | 'close'): { ok: boolean; reason?: string } {
  const x = txState(e);
  const info = txDevInfo(id);
  const d = x.dev[id];
  if (!info || !d) return { ok: false, reason: `Unknown device ${id}` };
  if (info.kind === 'disc') return { ok: false, reason: `${id} is a manual disconnect. Send the substation tech (${TECH}) with a switching step.` };
  const wantOpen = action === 'open';
  if (d.open === wantOpen) return { ok: false, reason: `${id} is already ${wantOpen ? 'open' : 'closed'}` };
  if (!wantOpen && d.tags.length) {
    e.violation('tx-clearance', `Attempted to close ${id} while it carries HOLD tag ${d.tags.join(', ')} (crew working under clearance)`);
    return { ok: false, reason: `${id} carries HOLD tag ${d.tags.join(', ')}. Close blocked.` };
  }
  d.open = wantOpen; d.ops++;
  e.soe(`${id} ${wantOpen ? 'OPEN' : 'CLOSE'} (SCADA)`, wantOpen ? 'open' : 'close', id);
  e.decision(`TO: SCADA ${action.toUpperCase()} ${id}`);
  if (!wantOpen) {
    d.lockout = false; e.clearAlarm(`txlock:${id}`);
    if (info.kind === 'breaker' && info.line) {
      const l = info.line;
      if (x.grounds[l.id] && (!x.dev[dsc(l.id, info.end!)].open)) {
        e.violation('close-grounds', `Closed ${id} into Line ${l.id} with protective grounds installed`);
        tripLine(e, l, 'Closed into grounds', true);
        return { ok: true };
      }
      const f = x.faults[l.id];
      if (f && !x.dev[dsc(l.id, info.end!)].open) {
        x.testCloses[l.id] = (x.testCloses[l.id] ?? 0) + 1;
        if (f.found) e.violation('energize-fault', `Energized Line ${l.id} with a known fault (${f.cause}) by closing ${id}`);
        else if (x.testCloses[l.id] > 1) e.violation('tx-test', `Repeated test energization of Line ${l.id} into a fault (${x.testCloses[l.id]} closes)`);
        else e.decision(`Test-closed ${id} into Line ${l.id}: fault still present, line re-tripped`, false);
        tripLine(e, l, f.cause, true);
        return { ok: true };
      }
    }
  }
  if (info.kind === 'cs') e.log('SCADA', 'info', `${id} ${wantOpen ? 'opened' : 'closed'}: ${busName(info.bus)} distribution transformer ${wantOpen ? 'de-energized' : 'energized'}`);
  txChanged(e);
  return { ok: true };
}

function tripLine(e: Engine, l: TxLine, cause: string, lock: boolean) {
  const x = txState(e);
  for (const end of [1, 2] as const) {
    const b = x.dev[brk(l.id, end)];
    if (!b.open) { b.open = true; b.ops++; e.soe(`${brk(l.id, end)} TRIP (relay)`, 'trip', brk(l.id, end)); }
    if (lock) { b.lockout = true; e.alarm(`txlock:${brk(l.id, end)}`, `${brk(l.id, end)} LOCKOUT — ${l.name} ${busName(l.a)}–${busName(l.b)}`, 1, brk(l.id, end)); }
  }
  e.log('SCADA', 'alarm', `${l.name} tripped: ${cause}`);
  txChanged(e);
}

/** A fault on a line: both ends trip, one reclose from the "a" end after 12 s. */
export function txLineFault(e: Engine, lineId: string, cause: string, permanent: boolean) {
  const x = txState(e);
  const l = TX_LINES.find(z => z.id === lineId)!;
  x.faults[lineId] = { line: lineId, permanent, t: e.s.t, cause, found: false, repaired: false, tripsAfterTest: 0 };
  tripLine(e, l, cause, false);
  e.alarm(`txtrip:${lineId}`, `${l.name} TRIP — ${busName(l.a)} / ${busName(l.b)} breakers open`, 1, brk(lineId, 1));
  e.schedule(12, 'tx', { kind: 'reclose', line: lineId });
}

function txChanged(e: Engine) {
  txSolve(e);
  const x = txState(e);
  // The peaker drops off if its bus loses its source.
  if (x.gen.state !== 'off' && !x.live[GEN_BUS]) { x.gen = { state: 'off', mw: 0, target: 0 }; e.alarm('txgen', 'G1 PEAKER TRIPPED — Ironwood 138 kV bus de-energized', 2); }
  for (const sub of DIST_SUBS) {
    const dead = !x.live[sub] || x.dev[cs(sub)].open;
    if (dead) e.alarm(`txdead:${sub}`, `${busName(sub)} SUBSTATION DE-ENERGIZED — loss of 138 kV source`, 1);
    else e.clearAlarm(`txdead:${sub}`);
  }
  e.txRefresh();
}

// ── Peaker ───────────────────────────────────────────────────
export function txGen(e: Engine, cmd: 'start' | 'stop' | 'set', mw = 0) {
  const x = txState(e);
  if (cmd === 'start') {
    if (x.gen.state !== 'off') return { ok: false, reason: 'G1 is already running or starting' };
    if (!x.live[GEN_BUS]) return { ok: false, reason: 'Ironwood 138 kV bus is dead. G1 cannot synchronize.' };
    x.gen = { state: 'starting', mw: 0, target: Math.min(GEN_MAX, Math.max(2, mw || GEN_MAX)), readyT: e.s.t + 300 };
    txMsg(e, 'TO', `Starting G1 peaker at Ironwood, target ${x.gen.target} MW. Sync in about 5 minutes, then ramping 4 MW a minute.`);
    e.decision(`TO: start G1 peaker (target ${x.gen.target} MW)`);
  } else if (cmd === 'stop') {
    if (x.gen.state === 'off') return { ok: false, reason: 'G1 is already off' };
    x.gen = { state: 'off', mw: 0, target: 0 };
    e.decision('TO: shut down G1 peaker'); txMsg(e, 'TO', 'G1 peaker shut down.');
  } else {
    x.gen.target = Math.min(GEN_MAX, Math.max(0, mw));
    e.decision(`TO: G1 target ${x.gen.target} MW`);
  }
  txSolve(e); e.bump();
  return { ok: true };
}

// ── Field work: tech and line crew ───────────────────────────
const TRAVEL = (from: string, to: string) => (from === to ? 0 : from === 'yard' ? 600 : 420);

/** Build a switching order to take a line out of service, or return it. */
export function txNewOrder(e: Engine, lineId: string, kind: 'out' | 'in'): string {
  const x = txState(e);
  const l = TX_LINES.find(z => z.id === lineId)!;
  const steps: TxStep[] = kind === 'out' ? [
    { label: `Open breaker ${brk(l.id, 1)} at ${busName(l.a)}`, who: 'SCADA', dev: brk(l.id, 1), action: 'open', status: 'Pending' },
    { label: `Open breaker ${brk(l.id, 2)} at ${busName(l.b)}`, who: 'SCADA', dev: brk(l.id, 2), action: 'open', status: 'Pending' },
    { label: `Open disconnect ${dsc(l.id, 1)} at ${busName(l.a)}`, who: 'TECH', dev: dsc(l.id, 1), action: 'open', at: l.a, status: 'Pending' },
    { label: `Open disconnect ${dsc(l.id, 2)} at ${busName(l.b)}`, who: 'TECH', dev: dsc(l.id, 2), action: 'open', at: l.b, status: 'Pending' },
    { label: `Test dead and install protective grounds on ${l.name}`, who: 'TECH', action: 'ground', at: l.b, status: 'Pending' },
    { label: `Issue clearance on ${l.name} to ${LINE_CREW}`, who: 'TO', action: 'clearance', status: 'Pending' },
  ] : [
    { label: `Confirm ${LINE_CREW} has released the clearance on ${l.name}`, who: 'TO', action: 'release', status: 'Pending' },
    { label: `Remove protective grounds from ${l.name}`, who: 'TECH', action: 'unground', at: l.b, status: 'Pending' },
    { label: `Close disconnect ${dsc(l.id, 1)} at ${busName(l.a)}`, who: 'TECH', dev: dsc(l.id, 1), action: 'close', at: l.a, status: 'Pending' },
    { label: `Close disconnect ${dsc(l.id, 2)} at ${busName(l.b)}`, who: 'TECH', dev: dsc(l.id, 2), action: 'close', at: l.b, status: 'Pending' },
    { label: `Close breaker ${brk(l.id, 1)} at ${busName(l.a)} (energize ${l.name})`, who: 'SCADA', dev: brk(l.id, 1), action: 'close', status: 'Pending' },
    { label: `Close breaker ${brk(l.id, 2)} at ${busName(l.b)} (pick up through ${l.name})`, who: 'SCADA', dev: brk(l.id, 2), action: 'close', status: 'Pending' },
  ];
  const id = e.nextId('TSO', 500);
  x.orders[id] = { id, line: lineId, kind, steps, cur: 0, status: 'Active', t: e.s.t };
  e.decision(`TO: wrote switching order ${id} to ${kind === 'out' ? 'take' : 'return'} ${l.name} ${kind === 'out' ? 'out of' : 'to'} service`);
  e.bump();
  return id;
}

/** One-step order for the tech to operate a single disconnect. */
export function txTechStep(e: Engine, dev: string, action: 'open' | 'close'): string | null {
  const x = txState(e);
  const info = txDevInfo(dev);
  if (!info || info.kind !== 'disc') return null;
  const id = e.nextId('TSO', 500);
  x.orders[id] = { id, line: info.line!.id, kind: 'single', cur: 0, status: 'Active', t: e.s.t, steps: [{ label: `${action === 'open' ? 'Open' : 'Close'} disconnect ${dev} at ${busName(info.bus)}`, who: 'TECH', dev, action, at: info.bus, status: 'Pending' }] };
  e.bump();
  return id;
}

/** Issue the current step of an order. */
export function txIssue(e: Engine, oid: string): { ok: boolean; reason?: string } {
  const x = txState(e);
  const o = x.orders[oid];
  if (!o || o.status !== 'Active') return { ok: false, reason: 'No active order' };
  const st = o.steps[o.cur];
  if (!st || st.status === 'Done') return { ok: false, reason: 'Nothing to issue' };
  if (st.status !== 'Pending' && st.status !== 'Blocked') return { ok: false, reason: 'Step already issued' };
  const l = TX_LINES.find(z => z.id === o.line)!;
  if (st.who === 'SCADA' && x.dev[st.dev!].open === (st.action === 'open')) {
    st.status = 'Done'; st.doneT = e.s.t; st.note = `${st.dev} already ${st.action === 'open' ? 'open' : 'closed'} (verified on SCADA)`; o.cur++;
  } else if (st.who === 'SCADA') {
    const r = txScada(e, st.dev!, st.action as 'open' | 'close');
    if (!r.ok) { st.status = 'Blocked'; st.note = r.reason; return r; }
    st.status = 'Done'; st.doneT = e.s.t; st.note = undefined; o.cur++;
  } else if (st.who === 'TO') {
    if (st.action === 'clearance') {
      const ok = ([1, 2] as const).every(end => x.dev[brk(l.id, end)].open && x.dev[dsc(l.id, end)].open) && x.grounds[l.id];
      if (!ok) {
        e.violation('tx-clearance-early', `Tried to issue a clearance on ${l.name} before both ends were open and grounds installed`);
        st.status = 'Blocked'; st.note = 'Both breakers and disconnects must be open and grounds installed first.';
        return { ok: false, reason: st.note };
      }
      const cid = e.nextId('TCL', 700);
      x.clearances[cid] = { id: cid, line: l.id, holder: LINE_CREW, status: 'Active', t: e.s.t };
      for (const end of [1, 2] as const) for (const d of [brk(l.id, end), dsc(l.id, end)]) x.dev[d].tags.push(cid);
      txMsg(e, 'TO', `${LINE_CREW}, clearance ${cid} is issued to you on ${l.name}, ${busName(l.a)} to ${busName(l.b)}. Both ends open, tagged and grounded.`, LINE_CREW);
      e.schedule(25, 'tx', { kind: 'say', from: LINE_CREW, text: `${LINE_CREW} repeating: clearance ${cid} on ${l.name}, ${busName(l.a)} to ${busName(l.b)}, both ends open, tagged and grounded. We'll set our working grounds.` });
      e.decision(`TO: issued clearance ${cid} on ${l.name}`, true);
      if (x.faults[l.id] && !x.faults[l.id].repaired) {
        const crew = x.crews[LINE_CREW];
        crew.status = 'Working'; crew.line = l.id; crew.task = 'repair';
        e.schedule(e.s.scen.flags.txRepairT ?? 1500, 'tx', { kind: 'repaired', line: l.id, clr: cid });
      } else if (e.s.scen.flags.txWorkT) {
        e.schedule(e.s.scen.flags.txWorkT, 'tx', { kind: 'workdone', line: l.id, clr: cid });
      }
      st.status = 'Done'; st.doneT = e.s.t; o.cur++;
    } else {
      const active = Object.values(x.clearances).find(c => c.line === l.id && c.status === 'Active');
      if (active) { st.status = 'Blocked'; st.note = `${active.id} is still active. Wait for ${active.holder} to release it.`; return { ok: false, reason: st.note }; }
      st.status = 'Done'; st.doneT = e.s.t; o.cur++;
    }
  } else {
    // Field step for the substation tech.
    const crew = x.crews[TECH];
    if (crew.status !== 'Available') return { ok: false, reason: `${TECH} is busy (${crew.task ?? crew.status}).` };
    const travel = TRAVEL(crew.at, st.at!);
    st.status = travel ? 'Travel' : 'Issued';
    crew.status = travel ? 'Travel' : 'Working'; crew.task = `${o.id} step ${o.cur + 1}`;
    txMsg(e, 'TO', `${TECH}, switching order ${o.id}, step ${o.cur + 1}: ${st.label}.`, TECH);
    e.schedule(travel + 20, 'tx', { kind: 'repeat', order: oid, idx: o.cur });
  }
  if (o.cur >= o.steps.length) finishOrder(e, o);
  e.bump();
  return { ok: true };
}

/** Confirm (or reject) the tech's repeat-back. */
export function txConfirm(e: Engine, oid: string, ok: boolean) {
  const x = txState(e);
  const o = x.orders[oid];
  const st = o?.steps[o.cur];
  if (!st || st.status !== 'RepeatBack') return { ok: false, reason: 'Nothing waiting for confirmation' };
  if (!ok) { txMsg(e, 'TO', `Negative, ${TECH}. ${st.label}. Repeat.`, TECH); e.schedule(15, 'tx', { kind: 'repeat', order: oid, idx: o.cur }); st.status = 'Issued'; e.bump(); return { ok: true }; }
  txMsg(e, 'TO', `That's correct, ${TECH}. Perform.`, TECH);
  st.status = 'Working';
  e.schedule(st.action === 'ground' || st.action === 'unground' ? 300 : 120, 'tx', { kind: 'perform', order: oid, idx: o.cur });
  e.bump();
  return { ok: true };
}

function finishOrder(e: Engine, o: TxOrder) {
  o.status = 'Done';
  txMsg(e, 'SYSTEM', `Switching order ${o.id} complete.`);
}

/** Dispatch the line crew to patrol a line. */
export function txPatrol(e: Engine, lineId: string) {
  const x = txState(e);
  const crew = x.crews[LINE_CREW];
  if (crew.status !== 'Available') return { ok: false, reason: `${LINE_CREW} is busy.` };
  crew.status = 'Patrol'; crew.line = lineId; crew.task = `patrol ${lineId}`;
  const l = TX_LINES.find(z => z.id === lineId)!;
  txMsg(e, 'TO', `${LINE_CREW}, patrol ${l.name}, ${busName(l.a)} to ${busName(l.b)}. Report what you find. Treat the line as energized.`, LINE_CREW);
  e.schedule(Math.round(l.miles * 140 + 300), 'tx', { kind: 'patrolDone', line: lineId });
  e.decision(`TO: ${LINE_CREW} sent to patrol ${l.name}`);
  e.bump();
  return { ok: true };
}

/** The line crew releases its clearance (only the holder can). */
function crewRelease(e: Engine, cid: string) {
  const x = txState(e);
  const c = x.clearances[cid];
  if (!c || c.status !== 'Active') return;
  c.status = 'Released'; c.releasedT = e.s.t;
  for (const d of Object.values(x.dev)) d.tags = d.tags.filter(t => t !== cid);
  const crew = x.crews[LINE_CREW];
  crew.status = 'Available'; crew.task = undefined; crew.at = 'line';
  txMsg(e, LINE_CREW, `Control, ${LINE_CREW}. Work on Line ${c.line} complete, our grounds are off, all men and equipment clear. Releasing clearance ${c.id}.`);
  e.bump();
}

// ── Shed and restore (distribution side) ─────────────────────
/** Shed counted from the moment of a directive: drop in distribution MW. */
export function shedSoFar(e: Engine, d: TxDirective) { return Math.max(0, (d.baseKw ?? 0) / 1000 - distMw(e)); }

export function txHotline(e: Engine, from: 'TO' | 'DO', text: string) {
  const t = String(text).trim().slice(0, 240);
  if (!t) return;
  txMsg(e, from, t, from === 'TO' ? 'DO' : 'TO');
  e.bump();
}
export function txAckDirective(e: Engine, id: string) {
  const x = txState(e);
  const d = x.directives.find(z => z.id === id);
  if (!d || d.status !== 'Open') return;
  if (d.kind === 'shed') {
    const mw = shedSoFar(e, d);
    if (mw + 0.05 < (d.mw ?? 0)) { e.log('DISPATCH', 'warn', `Directive ${d.id}: only ${mw.toFixed(1)} of ${d.mw} MW shed so far`); return; }
    txMsg(e, d.to, `${d.to === 'DO' ? 'TO' : 'RC'}, directive ${d.id} complete: ${mw.toFixed(1)} MW shed at ${e.hhmm()}.`);
  } else txMsg(e, d.to, `Directive ${d.id} acknowledged.`);
  d.status = 'Done'; d.doneT = e.s.t;
  e.clearAlarm(`dir:${d.id}`);
  e.bump();
}
/** TO relays an RC directive to distribution. */
export function txRelay(e: Engine, id: string) {
  const x = txState(e);
  const d = x.directives.find(z => z.id === id);
  if (!d || d.to !== 'TO' || d.status !== 'Open') return;
  const fwd = txDirective(e, { from: 'TO', to: 'DO', kind: d.kind, mw: d.mw, text: d.kind === 'shed' ? `Shed ${d.mw} MW of distribution load now. Avoid critical-facility feeders.` : d.text, baseKw: d.kind === 'shed' ? distMw(e) * 1000 : undefined, due: d.due });
  d.status = 'Done'; d.doneT = e.s.t;
  e.decision(`TO: relayed ${d.id} to distribution as ${fwd.id}`, true);
  e.bump();
}

// ── Time: events and periodic checks ─────────────────────────
export function txHandle(e: Engine, d: any) {
  const x = txState(e);
  if (d.kind === 'say') { txMsg(e, d.from, d.text, d.to); return; }
  if (d.kind === 'fault') { txLineFault(e, d.line, d.cause, d.permanent); return; }
  if (d.kind === 'reclose') {
    const l = TX_LINES.find(z => z.id === d.line)!;
    const f = x.faults[d.line];
    const b1 = x.dev[brk(l.id, 1)];
    if (!b1.open || b1.lockout) return;
    e.soe(`${brk(l.id, 1)} RECLOSE`, 'reclose', brk(l.id, 1));
    if (f && f.permanent) { tripLine(e, l, `${f.cause} (reclose failed)`, true); e.alarm(`txtrip:${l.id}`, `${l.name} LOCKED OUT — permanent fault`, 1); return; }
    delete x.faults[d.line];
    for (const end of [1, 2] as const) x.dev[brk(l.id, end)].open = false;
    e.soe(`${l.name} RECLOSE SUCCESSFUL`, 'close', brk(l.id, 1)); e.clearAlarm(`txtrip:${l.id}`);
    txChanged(e);
    return;
  }
  if (d.kind === 'repeat') {
    const o = x.orders[d.order]; const st = o?.steps[d.idx];
    if (!st || o.cur !== d.idx) return;
    const crew = x.crews[TECH]; crew.at = st.at!; crew.status = 'Working';
    st.status = 'RepeatBack';
    txMsg(e, TECH, `${TECH} repeating, order ${o.id} step ${d.idx + 1}: ${st.label}.`);
    e.bump();
    return;
  }
  if (d.kind === 'perform') {
    const o = x.orders[d.order]; const st = o?.steps[d.idx];
    if (!st || o.cur !== d.idx) return;
    const crew = x.crews[TECH];
    const l = TX_LINES.find(z => z.id === o.line)!;
    const done = (text: string) => {
      st.status = 'Done'; st.doneT = e.s.t; o.cur++; crew.status = 'Available'; crew.task = undefined;
      txMsg(e, TECH, text);
      if (o.cur >= o.steps.length) finishOrder(e, o);
      txChanged(e);
    };
    const refuse = (why: string, code: string, viol: string) => {
      st.status = 'Blocked'; st.note = why; crew.status = 'Available'; crew.task = undefined;
      e.violation(code, viol);
      txMsg(e, TECH, `Control, ${TECH}. I'm not doing that step: ${why}`);
      e.bump();
    };
    if (st.action === 'open' || st.action === 'close') {
      const info = txDevInfo(st.dev!)!;
      const b = x.dev[brk(l.id, info.end!)];
      if (!b.open) return refuse(`breaker ${brk(l.id, info.end!)} at ${busName(info.bus)} still shows closed. That disconnect isn't rated to break or make load.`, 'disc-load', `Ordered disconnect ${st.dev} operated with breaker ${brk(l.id, info.end!)} closed (non-load-break device under load)`);
      if (st.action === 'close' && x.grounds[l.id]) return refuse(`grounds are still installed on ${l.name}.`, 'close-grounds', `Ordered ${st.dev} closed with grounds still installed on ${l.name}`);
      x.dev[st.dev!].open = st.action === 'open'; x.dev[st.dev!].ops++;
      e.soe(`${st.dev} ${st.action.toUpperCase()} (field, ${TECH})`, st.action === 'open' ? 'open' : 'close', st.dev);
      return done(`${TECH}: order ${o.id} step ${d.idx + 1} complete, ${st.dev} is ${st.action === 'open' ? 'open' : 'closed'}, ${e.hhmm()}.`);
    }
    if (st.action === 'ground') {
      if (([1, 2] as const).some(end => !x.dev[brk(l.id, end)].open || !x.dev[dsc(l.id, end)].open)) return refuse(`${l.name} isn't isolated at both ends. I'm not grounding a line that could be live.`, 'ground-live', `Ordered grounds on ${l.name} before both ends were isolated`);
      x.grounds[l.id] = true;
      return done(`${TECH}: tested ${l.name} dead at both ends, protective grounds installed, ${e.hhmm()}.`);
    }
    if (st.action === 'unground') {
      if (Object.values(x.clearances).some(c => c.line === l.id && c.status === 'Active')) return refuse(`there's still an active clearance on ${l.name}.`, 'tx-clearance', `Ordered grounds removed from ${l.name} while a clearance was still active`);
      x.grounds[l.id] = false;
      return done(`${TECH}: grounds removed from ${l.name}, ${e.hhmm()}.`);
    }
    return;
  }
  if (d.kind === 'patrolDone') {
    const crew = x.crews[LINE_CREW];
    const f = x.faults[d.line];
    const l = TX_LINES.find(z => z.id === d.line)!;
    crew.status = 'Available'; crew.task = undefined; crew.at = 'line';
    if (f) { f.found = true; txMsg(e, LINE_CREW, `Control, ${LINE_CREW}. Found it on ${l.name}: ${f.cause}. Needs repair. Requesting the line be cleared and grounded so we can go to work.`); }
    else txMsg(e, LINE_CREW, `Control, ${LINE_CREW}. Patrolled ${l.name} end to end, nothing found.`);
    e.bump();
    return;
  }
  if (d.kind === 'repaired') {
    const f = x.faults[d.line];
    if (f) { f.repaired = true; delete x.faults[d.line]; }
    e.clearAlarm(`txtrip:${d.line}`);
    crewRelease(e, d.clr);
    return;
  }
  if (d.kind === 'workdone') { crewRelease(e, d.clr); return; }
  if (d.kind === 'fEvent') { x.fEvt = { t0: e.s.t, nadir: d.nadir ?? 59.22, settle: d.settle ?? 59.72, recover: d.recover ?? 1500 }; return; }
  if (d.kind === 'directive') { txDirective(e, d.dir); return; }
  if (d.kind === 'release') {
    x.shedHold = false;
    txMsg(e, 'RC', d.text ?? 'Reliability Coordinator: the energy emergency is over. You may restore shed load in steps of no more than 2 MW, two minutes apart.', 'TO');
    e.bump();
  }
}

export function txPeriodic(e: Engine, dt: number) {
  const x = (e.s as any).tx as TxState | undefined;
  if (!x) return;
  // Distribution load at each station, from the feeder readings.
  for (const sub of DIST_SUBS) x.subMw[sub] = 0;
  for (const [f, r] of Object.entries(e.readings)) { const sub = e.T.feeders[f]?.sub; if (sub && sub in x.subMw) x.subMw[sub] += r.kw / 1000; }
  // Peaker start and ramp.
  if (x.gen.state === 'starting' && x.gen.readyT !== undefined && e.s.t >= x.gen.readyT) { x.gen.state = 'online'; x.gen.mw = 0; txMsg(e, 'SYSTEM', 'G1 synchronized to the Ironwood 138 kV bus.'); }
  if (x.gen.state === 'online') { const step = 4 * dt / 60; x.gen.mw += Math.max(-step, Math.min(step, x.gen.target - x.gen.mw)); }
  txSolve(e);
  // Frequency.
  let f = 60 + Math.sin(e.s.t / 37) * 0.006 + Math.sin(e.s.t / 11) * 0.004;
  if (x.fEvt) {
    const k = e.s.t - x.fEvt.t0;
    if (k < 6) f = 60 - (60 - x.fEvt.nadir) * (k / 6);
    else if (k < 60) f = x.fEvt.nadir + (x.fEvt.settle - x.fEvt.nadir) * ((k - 6) / 54);
    else if (k < x.fEvt.recover) f = x.fEvt.settle + (60 - x.fEvt.settle) * ((k - 60) / (x.fEvt.recover - 60));
    else x.fEvt = null;
  }
  x.freq = f;
  if (f < 59.9) e.alarm('txfreq', `SYSTEM FREQUENCY LOW ${f.toFixed(2)} Hz`, f < 59.5 ? 1 : 2); else e.clearAlarm('txfreq');
  // UFLS stage 1.
  if (f <= UFLS_HZ && !x.uflsShed.some(z => UFLS_FEEDERS.includes(z))) {
    for (const fid of UFLS_FEEDERS) {
      const cb = e.T.feeders[fid].breaker;
      if (!e.s.dev[cb].open) { e.s.dev[cb].open = true; e.s.dev[cb].ops++; e.soe(`${cb} TRIP (81U underfrequency, stage 1)`, 'trip', cb); }
      x.uflsShed.push(fid);
    }
    x.shedHold = true;
    e.alarm('ufls', `UFLS STAGE 1 OPERATED at ${f.toFixed(2)} Hz — ${UFLS_FEEDERS.join(', ')} tripped. Do not restore until released.`, 1);
    e.refresh();
  }
  // Shed load put back before the RC released it.
  if (x.shedHold) {
    for (const fid of x.uflsShed) {
      const cb = e.T.feeders[fid].breaker;
      if (!e.s.dev[cb].open && !(e.s.scen.flags.earlyRestore ?? []).includes(fid)) {
        (e.s.scen.flags.earlyRestore ??= []).push(fid);
        e.violation('early-restore', `Restored shed feeder ${fid} before the Reliability Coordinator released load`);
      }
    }
  }
  // Thermal overload: > emergency rating for 10 min, or > normal for 30 min, and the line sags into a tree.
  for (const l of TX_LINES) {
    const pct = loadPct(x, l);
    if (pct > 100) {
      const o = (x.over[l.id] ??= { since: e.s.t, peak: pct });
      o.peak = Math.max(o.peak, pct);
      const em = mva(x.flows[l.id]) > l.emerg;
      e.alarm(`txover:${l.id}`, `${l.name} OVERLOAD ${Math.round(pct)}% of normal rating${em ? ' — ABOVE EMERGENCY RATING' : ''}`, em ? 1 : 2, brk(l.id, 1));
      if ((em && e.s.t - o.since > 600) || e.s.t - o.since > 1800) {
        delete x.over[l.id];
        e.violation('tx-overload', `${l.name} left overloaded too long (peak ${Math.round(o.peak)}%) — conductor sagged into vegetation and faulted`);
        txLineFault(e, l.id, 'conductor sagged into a tree from overload heating', true);
      }
    } else if (x.over[l.id]) { delete x.over[l.id]; e.clearAlarm(`txover:${l.id}`); }
  }
}
