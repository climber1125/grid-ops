import { Engine } from '../src/sim/engine';
import { txState, TX_LINES, loadPct, deadSubs } from '../src/sim/transmission';
let fails = 0;
const ok = (c: boolean, m: string) => { console.log(c ? '  ok ' : '  FAIL', m); if (!c) fails++; };
const objs = (e: Engine) => Object.entries(e.s.scen.obj).map(([k, v]) => `${k}:${v.status}${v.note ? `(${v.note})` : ''}`).join(' ');
function runOrder(e: Engine, oid: string, max = 4000) {
  const x = txState(e);
  let t = 0;
  while (x.orders[oid].status === 'Active' && t < max) {
    const o = x.orders[oid]; const st = o.steps[o.cur];
    if (st.status === 'Pending' || st.status === 'Blocked') { const r = e.txIssueStep(oid); if (!r.ok) { e.advance(10); t += 10; continue; } }
    else if (st.status === 'RepeatBack') e.txConfirmStep(oid, true);
    e.advance(5); t += 5;
  }
  return x.orders[oid].status;
}
const until = (e: Engine, p: () => boolean, max: number) => { let t = 0; while (!p() && t < max) { e.advance(5); t += 5; } return p(); };

console.log('== H: N-1 line trip');
{
  const e = Engine.create('H', 7); const x = txState(e);
  until(e, () => !!x.faults['804'] && x.dev['B8041'].lockout, 400);
  ok(loadPct(x, TX_LINES[0]) > 100, `801 overloaded ${Math.round(loadPct(x, TX_LINES[0]))}%`);
  e.txGenCmd('start', 12);
  e.txPatrolLine('804');
  until(e, () => loadPct(x, TX_LINES[0]) < 100, 900);
  ok(e.s.scen.obj.h1.status === 'pass', `h1 ${e.s.scen.obj.h1.status} 801 at ${Math.round(loadPct(x, TX_LINES[0]))}%`);
  until(e, () => !!x.faults['804']?.found, 3000);
  const out = e.txOrder('804', 'out');
  console.log('  out order', runOrder(e, out));
  until(e, () => Object.values(x.clearances).some(c => c.line === '804' && c.status === 'Released'), 4000);
  const inn = e.txOrder('804', 'in');
  console.log('  in order', runOrder(e, inn));
  e.txGenCmd('stop'); e.advance(10);
  console.log('  ', objs(e), 'done', e.s.scen.done, 'viol', e.s.metrics.violations.map(v => v.code));
  ok(e.s.scen.done && Object.values(e.s.scen.obj).every(o => o.status === 'pass'), 'H all pass');
}
console.log('== H: mistakes');
{
  const e = Engine.create('H', 7); const x = txState(e);
  until(e, () => x.dev['B8041'].lockout, 400);
  const s1 = e.txSingle('D8041', 'open')!; // fine: breaker open
  runOrder(e, s1);
  // close disconnect then try grounds with breaker 8042 still... ground step through out order with breaker closed
  e.txControl('B8041', 'close'); // test close into fault (first time decision only)
  e.advance(5);
  const bad = e.txSingle('D8041', 'close')!; runOrder(e, bad, 400);
  console.log('  viol', e.s.metrics.violations.map(v => v.code));
}
console.log('== I: underfrequency');
{
  const e = Engine.create('I', 9); const x = txState(e);
  until(e, () => x.uflsShed.length > 0, 200);
  ok(x.uflsShed.includes('CH-1210') && e.s.dev['CB-1210'].open, `UFLS tripped ${x.uflsShed}`);
  until(e, () => x.directives.some(d => d.from === 'RC'), 400);
  const rc = x.directives.find(d => d.from === 'RC')!;
  e.txRelayDir(rc.id); e.advance(5);
  e.scadaControl('CB-3110', 'open'); e.advance(10);
  const fwd = x.directives.find(d => d.from === 'TO' && d.to === 'DO')!;
  e.txAck(fwd.id); e.advance(5);
  until(e, () => !x.shedHold, 2000);
  for (const cb of ['CB-1210', 'CB-3120', 'CB-3110']) { e.scadaControl(cb, 'close'); e.advance(130); }
  e.advance(30);
  console.log('  ', objs(e), 'done', e.s.scen.done, 'viol', e.s.metrics.violations.map(v => v.code));
  ok(Object.values(e.s.scen.obj).every(o => o.status === 'pass'), 'I all pass');
}
console.log('== J: planned outage + contingency');
{
  const e = Engine.create('J', 11); const x = txState(e);
  until(e, () => deadSubs(e).has('CH'), 400);
  ok(deadSubs(e).has('CH') && !deadSubs(e).has('IW'), `CH dead ${[...deadSubs(e)]}, out ${e.customersOut()}`);
  const r = { ok: !!txState(e).dev['B8022'].tags.length, reason: 'tagged' }; ok(r.ok, '802 tagged');
  e.scadaControl('CAP-1224', 'open'); e.scadaControl('CB-1220', 'open'); e.advance(5);
  e.scadaControl('TS-13', 'close', undefined, true); e.advance(20);
  const hosp = e.T.loadIds.find(l => e.T.loads[l].name === 'SPARKS REGIONAL MEDICAL CENTER')!;
  ok(e.loadEn(hosp), `hospital restored via TS-13; 804 ${Math.round(loadPct(x, TX_LINES[3]))}%`);
  until(e, () => Object.values(x.clearances).some(c => c.line === '802' && c.status === 'Released'), 3000);
  const inn = e.txOrder('802', 'in'); console.log('  in', runOrder(e, inn));
  ok(x.live['CH'], 'CH live again');
  e.scadaControl('TS-13', 'open'); e.advance(3); e.scadaControl('CB-1220', 'close'); e.advance(10);
  console.log('  ', objs(e), 'done', e.s.scen.done, 'viol', e.s.metrics.violations.map(v => v.code), 'dead', [...deadSubs(e)]);
}
console.log('== J: backfeed mistake');
{
  const e = Engine.create('J', 11);
  until(e, () => deadSubs(e).has('CH'), 400);
  e.scadaControl('TS-13', 'close', undefined, true); e.advance(5);
  console.log('  backfed', e.net.backfed, 'viol', e.s.metrics.violations.map(v => v.code), 'j2', e.s.scen.obj.j2.status);
  ok(e.s.metrics.violations.some(v => v.code === 'backfeed'), 'backfeed caught');
}
console.log(fails ? `${fails} FAIL` : 'ALL PASS');
