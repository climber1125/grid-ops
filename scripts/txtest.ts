import { Engine } from '../src/sim/engine';
import { txState, TX_LINES, loadPct, deadSubs } from '../src/sim/transmission';
const e = Engine.create('A', 42);
const run = (s: number) => { for (let i = 0; i < s; i++) e.advance(1); };
run(5);
const x = txState(e);
const show = (tag: string) => console.log(tag, 'flows', Object.fromEntries(TX_LINES.map(l => [l.id, `${x.flows[l.id].toFixed(1)}MW ${Math.round(loadPct(x, l))}%`])), 'subMw', Object.fromEntries(Object.entries(x.subMw).map(([k, v]) => [k, v.toFixed(1)])), 'dead', [...deadSubs(e)], 'out', e.customersOut());
show('normal');
e.schedule(0, 'tx', { kind: 'fault', line: '804', cause: 'lightning', permanent: true }); run(20);
show('804 out');
console.log('alarms', e.s.alarms.filter(a => a.active).map(a => a.text).slice(-4));
e.txGenCmd('start', 12); run(600); show('peaker online');
e.schedule(0, 'tx', { kind: 'fault', line: '801', cause: 'tree', permanent: true }); run(20);
show('801+804 out');
// close TS-13 to pick up CH-1220 from BS while CH-1220 breaker still closed -> backfeed
const r = e.scadaControl('TS-13', 'close', undefined, true); console.log('close TS-13', r, 'backfed', e.net.backfed, 'viol', e.s.metrics.violations.map(v => v.code));
