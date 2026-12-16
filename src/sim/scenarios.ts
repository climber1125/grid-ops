// ─────────────────────────────────────────────────────────────
// Training scenarios. Each sets the initial system state, scripts
// causal events through the engine queue, and grades objectives
// from actual simulation state (never from UI clicks alone).
// ─────────────────────────────────────────────────────────────
import type { Engine } from './engine';
import type { Cause, DevEl, LatLng } from './types';
import { SERVICE_CENTER, nearestName } from './roads';
import { sectionAround } from './network';
import { offset, dist } from './geo';
import { generateExercise, workSection, workLocation, exerciseNormal, type ExState } from './exercise';
import type { LineEl } from './types';
import { poleNode as poleNodeZ } from './field';
import { txState, txDirective, txMsg, brk, dsc, TX_LINES, loadPct, UFLS_FEEDERS, CRITICAL_FEEDERS, distMw, LINE_CREW } from './transmission';

/** Yard load id by its building name. */
function yardLoad(e: Engine, name: string): string { return e.T.loadIds.find(l => e.T.loads[l].feeder.startsWith('TX') && e.T.loads[l].name === name) ?? ''; }

export interface ScenarioDef {
  id: string; short: string; name: string; brief: string;
  objectives: { id: string; text: string }[];
  background: Partial<Record<'xfmr' | 'lateral' | 'momentary' | 'single' | 'comm' | 'mainline', number>>;
  setup(e: Engine): void;
  periodic?(e: Engine): void;
  event?(e: Engine, name: string, data: any): void;
  isDone?(e: Engine): boolean;
}

// ── helpers ──────────────────────────────────────────────────
function startOnWorkOrder(e: Engine, truck: string, dur = 300) {
  const tr = e.truck(truck);
  const wo = e.newWorkOrder();
  wo.pos = tr.pos; wo.loc = nearestName(tr.pos); wo.status = 'Assigned'; wo.truck = truck;
  tr.task = { kind: 'workorder', id: wo.id }; tr.status = 'Working'; tr.tok++;
  e.schedule(dur, 'crew', { truck, tok: tr.tok, step: 'woDone' });
}

/** Distribution devices only (no Texas yard), ignoring cap banks. */
function allNormalDist(e: Engine): boolean {
  for (const id of e.T.switchable) {
    const d = e.T.els[id] as DevEl, st = e.s.dev[id];
    if (d.type === 'cap' || d.feeder?.startsWith('TX-')) continue;
    if (st.open !== d.normalOpen || st.lockout) return false;
  }
  return true;
}

function allNormal(e: Engine): boolean {
  for (const id of e.T.switchable) {
    const d = e.T.els[id] as DevEl, st = e.s.dev[id];
    if (d.type === 'cap') continue; // cap banks switch on their own controllers
    if (st.open !== d.normalOpen || st.lockout) return false;
  }
  return true;
}

function incFor(e: Engine, dev: string) {
  return Object.values(e.s.incidents).find(i => i.truthDev === dev);
}

function noViolation(e: Engine, codes: string[]) {
  return !e.s.metrics.violations.some(v => codes.includes(v.code));
}

function fault(e: Engine, el: string, onLoad: boolean, cause: Cause, permanent: boolean, hazard = false) {
  const f = e.createFault(el, onLoad, cause, permanent, hazard);
  e.applyFault(f);
  return f;
}

function seedWorkingIncident(e: Engine, truck: string, lid: string, remaining: number) {
  const L = e.T.loads[lid];
  const f = e.createFault(lid, true, 'xfmr_failure', true);
  e.protect(f, false);
  e.refresh();
  f.found = true;
  const inc = e.createIncident('AMI', L.xfmr, L.xfmr);
  inc.t = -42 * 60; inc.firstDispatchT = -38 * 60;
  const tr = e.truck(truck);
  tr.pos = offset(L.pos, 18, 12);
  tr.task = { kind: 'incident', id: inc.id, stage: 'repair' }; tr.status = 'Working'; tr.tok++;
  inc.crew = truck; inc.crewHistory.push(truck); inc.status = 'Working'; inc.stage = 'Repair'; inc.cause = f.desc;
  inc.etr = e.s.t + remaining + 900;
  inc.timeline.push({ t: -20 * 60, text: `Truck ${truck}: failed transformer, changing out. ETR ${e.hhmm(inc.etr)}` });
  e.schedule(remaining, 'crew', { truck, tok: tr.tok, step: 'repairDone' });
}

const dispatchWithin = (e: Engine, objId: string, dev: string, t0: number | undefined, limit: number) => {
  if (t0 === undefined) return;
  const inc = incFor(e, dev);
  if (inc?.firstDispatchT != null) e.setObj(objId, inc.firstDispatchT - t0 <= limit ? 'pass' : 'fail', `${Math.round((inc.firstDispatchT - t0) / 60 * 10) / 10} min`);
  else if (e.s.t - t0 > limit) e.setObj(objId, 'fail', 'No crew dispatched in time');
};

// ── Scenarios ────────────────────────────────────────────────
export const SCENARIOS: Record<string, ScenarioDef> = {
  A: {
    id: 'A', short: 'A', name: 'Normal Operations',
    brief: 'Routine afternoon shift. Crews are working orders, the system throws routine trouble: transformer and lateral outages, momentaries, single-customer calls and RTU comm problems. Auto-assist (desk dispatcher) handles routine dispatch and refuse approvals unless you act first. Run your desk.',
    objectives: [
      { id: 'a1', text: 'Average dispatch time under 8 minutes' },
      { id: 'a2', text: 'Acknowledge every P1 alarm within 2 minutes' },
      { id: 'a3', text: 'No safety violations' },
    ],
    background: { xfmr: 1500, lateral: 2400, momentary: 900, single: 2400, comm: 3000, mainline: 7200 },
    setup(e) {
      e.s.autoAssist = true;
      const t230 = e.addTruck('230', SERVICE_CENTER);
      e.addTruck('233', [33.2290, -97.1252]);
      e.addTruck('235', [33.1930, -97.1300]);
      e.schedule(4, 'woPick', { truck: '230', tok: t230.tok });
      startOnWorkOrder(e, '233', 380);
      const lid = e.T.loadIds.find(l => e.T.loads[l].feeder === 'BS-3120' && e.T.loads[l].cls === 'res' && e.T.loads[l].lateral)!;
      seedWorkingIncident(e, '235', lid, 420);
      e.schedule(25, 'scn', { name: 'gen', g: 'xfmr' });
      e.schedule(80, 'scn', { name: 'gen', g: 'momentary' });
      e.schedule(210, 'scn', { name: 'gen', g: 'lateral' });
      e.schedule(330, 'scn', { name: 'gen', g: 'single' });
    },
    event(e, name, d) { if (name === 'gen') e.genEvent(d.g); },
    periodic(e) {
      if (e.s.alarms.some(a => a.pri === 1 && !a.acked && e.s.t - a.t > 120)) e.setObj('a2', 'fail', 'P1 alarm unacknowledged > 2 min');
      if (!noViolation(e, ['tag', 'energize-fault', 'clearance', 'clearance-release', 'repeat-back'])) e.setObj('a3', 'fail');
    },
    isDone(e) {
      if (e.s.t < 7200) return false;
      const dts = e.s.metrics.dispatchTimes.filter(x => x > 0);
      const avg = dts.length ? dts.reduce((a, b) => a + b, 0) / dts.length : 0;
      e.setObj('a1', avg < 480 ? 'pass' : 'fail', `${(avg / 60).toFixed(1)} min avg`);
      e.setObj('a2', 'pass'); e.setObj('a3', 'pass');
      return true;
    },
  },

  B: {
    id: 'B', short: 'B', name: 'Feeder Lockout',
    brief: 'IW-2110 serves downtown, the Bell Ave neighborhood and City Hall / 911 Communications. Shortly after shift change it will lock out. Find the fault, isolate it, restore everyone you can from adjacent feeders, protect the crew with a clearance, and return the system to normal.',
    objectives: [
      { id: 'b1', text: 'Dispatch a crew within 5 minutes of the lockout' },
      { id: 'b2', text: 'Never energize the known faulted section' },
      { id: 'b3', text: 'Isolate the faulted section (open S-2114 and S-2116)' },
      { id: 'b4', text: 'Restore all customers outside the faulted section within 45 minutes' },
      { id: 'b5', text: 'Issue the clearance only after isolation; release only on the crew\'s release' },
      { id: 'b6', text: 'Return to normal configuration and close the incident' },
    ],
    background: { single: 1800 },
    setup(e) {
      e.s.autoAssist = false;
      e.s.scen.flags.noRandomErrors = true;
      e.addTruck('233', SERVICE_CENTER);
      const t230 = e.addTruck('230', [33.2445, -97.1290]);
      e.addTruck('235', [33.1930, -97.1450]);
      e.schedule(6, 'woPick', { truck: '230', tok: t230.tok });
      startOnWorkOrder(e, '235', 900);
      e.schedule(20, 'scn', { name: 'lockout' });
    },
    event(e, name) {
      if (name === 'lockout') {
        const el = e.mainElAfter('S-2114', 2);
        const f = fault(e, el, false, 'tree_primary', true, false);
        e.s.scen.flags.lockT = e.s.t;
        e.s.scen.flags.faultEl = el;
        e.s.scen.flags.faultId = f.id;
      }
    },
    periodic(e) {
      const F = e.s.scen.flags;
      if (F.lockT === undefined) return;
      dispatchWithin(e, 'b1', 'CB-2110', F.lockT, 300);
      if (!noViolation(e, ['energize-fault'])) e.setObj('b2', 'fail');
      const f = e.s.faults[F.faultId];
      if (f?.found && e.s.dev['S-2114'].open && e.s.dev['S-2116'].open) e.setObj('b3', 'pass');
      const sec = new Set(sectionAround(e.T, F.faultEl).nodes);
      const outside = e.T.devLoads['CB-2110'].filter(l => !sec.has(e.T.loads[l].node) && !e.loadEn(l));
      if (e.s.t - F.lockT > 60 && outside.length === 0 && f?.active) e.setObj('b4', e.s.t - F.lockT <= 2700 ? 'pass' : 'fail', `${Math.round((e.s.t - F.lockT) / 60)} min`);
      else if (e.s.t - F.lockT > 2700) e.setObj('b4', 'fail', 'Unfaulted customers still out at 45 min');
      if (!noViolation(e, ['clearance', 'clearance-release', 'tag'])) e.setObj('b5', 'fail');
      else if (Object.values(e.s.clearances).some(c => c.status === 'Released')) e.setObj('b5', 'pass');
      const inc = incFor(e, 'CB-2110');
      if (inc?.status === 'Closed' && allNormal(e)) { e.setObj('b6', 'pass'); e.setObj('b2', 'pass'); }
    },
    isDone(e) { const F = e.s.scen.flags; return e.s.scen.obj.b6.status !== 'pending' || (F.lockT !== undefined && e.s.t - F.lockT > 4 * 3600); },
  },

  C: {
    id: 'C', short: 'C', name: 'Storm Response',
    brief: 'A severe thunderstorm line is moving through Sparks with 60 mph gusts and frequent lightning. Expect multiple outages, a wire down, a recloser lockout, and heavy call volume. Two callout crews will check in. Prioritize public safety and critical customers, then restore the most customers fastest.',
    objectives: [
      { id: 'c1', text: 'Assign a crew to the wire-down hazard within 8 minutes of the report' },
      { id: 'c2', text: 'Never dispatch to a P3 while a P1 sits unassigned over 2 minutes' },
      { id: 'c3', text: 'Restore 75% of interrupted customers within 60 minutes of storm onset' },
      { id: 'c4', text: 'No safety violations' },
    ],
    background: { xfmr: 900, lateral: 1100, momentary: 600 },
    setup(e) {
      e.s.autoAssist = false;
      e.s.scen.flags.callMult = 1.5;
      e.s.scen.flags.noRoutine = true;
      e.s.scen.flags.noRandomErrors = true;
      e.s.weather = { text: 'SEVERE T-STORM WARNING until 16:15 — gusts 60 mph, frequent lightning', level: 'warning' };
      e.addTruck('230', SERVICE_CENTER);
      e.addTruck('233', [33.2290, -97.1330]);
      e.addTruck('235', [33.2030, -97.1560]);
      const sched: [number, string, any][] = [
        [30, 'mom', { f: 'CH-1210' }], [60, 'lat', { f: 'CH-1210' }], [100, 'xf', { f: 'IW-2120' }],
        [150, 'wire', { f: 'BS-3110' }], [240, 'main', {}], [330, 'xf', { f: 'CH-1220' }],
        [420, 'lat', { f: 'CH-1220' }], [480, 'callout', { t: '238' }], [540, 'xf', { f: 'BS-3120' }],
        [660, 'lat', { f: 'BS-3120' }], [720, 'callout', { t: '240' }], [800, 'mom', { f: 'IW-2110' }],
        [1500, 'lat', { f: 'IW-2110' }], [2700, 'clear', {}],
      ];
      for (const [t, name, d] of sched) e.schedule(t, 'scn', { name, ...d });
      e.log('SYSTEM', 'alarm', 'NWS: Severe Thunderstorm Warning for Sparks until 16:15. Storm protocol in effect.');
    },
    event(e, name, d) {
      const lat = (f: string) => Object.keys(e.T.laterals).filter(x => e.T.laterals[x].feeder === f && !e.s.dev[x].open);
      switch (name) {
        case 'mom': fault(e, e.pick(e.T.feeders[d.f].mainEls.slice(2)), false, 'lightning', false); break;
        case 'lat': { const fz = e.pick(lat(d.f)); if (fz) fault(e, e.pick(e.T.laterals[fz].els), false, 'tree_lateral', true); break; }
        case 'xf': { const ls = e.T.loadIds.filter(l => e.T.loads[l].feeder === d.f && e.T.loads[l].cls === 'res' && e.loadEn(l)); if (ls.length) fault(e, e.pick(ls), true, e.pick(['xfmr_failure', 'lightning'] as Cause[]) === 'lightning' ? 'xfmr_failure' : 'animal', true); break; }
        case 'wire': {
          const fz = e.pick(lat(d.f));
          if (fz) { const f = fault(e, e.T.laterals[fz].els[1] ?? e.T.laterals[fz].els[0], false, 'tree_lateral', true, true); e.s.scen.flags.wireFault = f.id; }
          break;
        }
        case 'main': { const el = e.mainElAfter('R-3115', 2); fault(e, el, false, 'tree_primary', true, false); break; }
        case 'callout': {
          const tr = e.addTruck(d.t, SERVICE_CENTER);
          e.say([[d.t, `Sparks Control, ${d.t} on duty at the service center, two-man crew, ready for assignment.`], ['C', `Copy ${d.t}, stand by for assignment.`]], { unit: d.t });
          e.log('DISPATCH', 'good', `Callout crew Truck ${d.t} (${tr.crew}) on duty`);
          break;
        }
        case 'clear':
          e.s.weather = { text: 'Storm cleared — scattered showers, wind NW 15 mph', level: 'watch' };
          e.s.scen.flags.genOff = { xfmr: true, lateral: true, momentary: true };
          e.log('SYSTEM', 'info', 'NWS: Severe Thunderstorm Warning expired.');
          break;
      }
    },
    periodic(e) {
      const F = e.s.scen.flags;
      const hazInc = Object.values(e.s.incidents).find(i => i.hazard);
      if (hazInc && F.hazT === undefined) F.hazT = e.s.t;
      if (hazInc && F.hazT !== undefined) {
        if (hazInc.firstDispatchT !== null) e.setObj('c1', hazInc.firstDispatchT - F.hazT <= 480 ? 'pass' : 'fail', `${((hazInc.firstDispatchT - F.hazT) / 60).toFixed(1)} min`);
        else if (e.s.t - F.hazT > 480) e.setObj('c1', 'fail', 'Wire down unassigned > 8 min');
      }
      F.chk = F.chk ?? 0;
      for (const inc of Object.values(e.s.incidents)) {
        if (inc.firstDispatchT === null || inc.firstDispatchT <= F.chk) continue;
        if (inc.priority === 3) {
          const waiting = Object.values(e.s.incidents).some(o => o.priority === 1 && o.status !== 'Closed' && o.status !== 'Restored' && (o.firstDispatchT === null || o.firstDispatchT > inc.firstDispatchT!) && inc.firstDispatchT! - o.t > 120);
          if (waiting) e.setObj('c2', 'fail', `${inc.id} (P3) dispatched while a P1 waited`);
        }
      }
      F.chk = e.s.t;
      if (e.s.t >= 3600 && e.s.scen.obj.c3.status === 'pending') {
        const ci = e.s.metrics.ci, out = e.customersOut();
        const pct = ci ? (ci - out) / ci : 1;
        e.setObj('c3', pct >= 0.75 ? 'pass' : 'fail', `${Math.round(pct * 100)}% restored`);
      }
      if (!noViolation(e, ['tag', 'energize-fault', 'clearance', 'clearance-release', 'repeat-back'])) e.setObj('c4', 'fail');
    },
    isDone(e) {
      if (e.s.t < 5400) return false;
      e.setObj('c2', 'pass'); e.setObj('c4', 'pass');
      return true;
    },
  },

  D: {
    id: 'D', short: 'D', name: 'Switching Operations',
    brief: 'Planned work: Truck 230 will replace a failed pin insulator on BS-3120 between S-3124 and S-3126. Switching order is drafted: pick up the load with a momentary loop through TS-14 from IW-2120, isolate the work section, issue the clearance, then restore. Use full three-part communication and verify every repeat-back.',
    objectives: [
      { id: 'd1', text: 'Catch the incorrect repeat-back' },
      { id: 'd2', text: 'Execute every switching step in order with repeat-backs' },
      { id: 'd3', text: 'Issue the clearance only on an isolated, de-energized section' },
      { id: 'd4', text: 'No unplanned customer interruptions' },
      { id: 'd5', text: 'Do not leave the loop closed longer than 15 minutes' },
      { id: 'd6', text: 'Return to normal configuration' },
    ],
    background: { single: 1800 },
    setup(e) {
      e.s.autoAssist = true;
      e.s.scen.flags.noRandomErrors = true;
      e.s.scen.flags.plannedMinutes = 18;
      const t230 = e.addTruck('230', offset((e.T.els['S-3126'] as DevEl).pos, 25, 10));
      e.addTruck('233', SERVICE_CENTER);
      e.addTruck('235', [33.2445, -97.1200]);
      startOnWorkOrder(e, '235', 1200);
      const el = e.mainElAfter('S-3124', 1);
      const sec = sectionAround(e.T, el);
      const ns = new Set(sec.nodes);
      let cust = 0;
      for (const l of e.T.loadIds) if (ns.has(e.T.loads[l].node)) { e.s.planned[l] = true; cust += e.T.loads[l].customers; }
      t230.task = { kind: 'planned', id: 'PW-7712' }; t230.status = 'Standing By';
      t230.waitIso = { inc: '', devs: ['S-3124', 'S-3126'], purpose: 'Planned insulator replacement' };
      (t230.waitIso as any).el = el;
      const o = e.newOrder('Planned — BS-3120 insulator replacement between S-3124 and S-3126', [
        { dev: 'TS-14', action: 'close', exec: '230', loop: true },
        { dev: 'S-3126', action: 'open', exec: '230', injectError: true, injectErrorDev: 'S-3122' },
        { dev: 'S-3124', action: 'open', exec: '230' },
        { dev: 'S-3124', action: 'close', exec: '230' },
        { dev: 'S-3126', action: 'close', exec: '230', loop: true },
        { dev: 'TS-14', action: 'open', exec: '230' },
      ]);
      o.holdAfter = 2;
      e.s.scen.flags.order = o.id;
      e.log('OMS', 'info', `Planned outage notice sent to ${cust} customers on BS-3120 (section S-3124 to S-3126).`);
      e.say([['230', 'Sparks Control, 230 on location at S-3126 for the planned insulator job, ready to start switching when you are.'], ['C', 'Copy 230, stand by.']], { unit: '230', start: 3 });
    },
    event(e, name) {
      if (name === 'orderComplete') {
        const tr = e.truck('230');
        e.say([['C', 'Truck 230, Sparks Control. Switching order complete, BS-3120 is back to normal. You are clear of the planned job, thank you.'], ['230', '230 copies, clear and available.']], { unit: '230', start: 6 });
        e.freeTruck(tr);
      }
    },
    periodic(e) {
      const F = e.s.scen.flags;
      if (F.caughtRepeat) e.setObj('d1', 'pass');
      if (F.missedRepeat) e.setObj('d1', 'fail', 'Incorrect repeat-back was confirmed');
      const o = e.s.orders[F.order];
      if (o?.status === 'Complete') e.setObj('d2', 'pass');
      if (o?.status === 'Cancelled') e.setObj('d2', 'fail', 'Order cancelled');
      if (!noViolation(e, ['clearance'])) e.setObj('d3', 'fail');
      else if (Object.values(e.s.clearances).some(c => c.truck === '230')) e.setObj('d3', 'pass');
      for (const l of Object.keys(e.s.loadOutSince)) if (!e.s.planned[l] && e.T.loads[l].feeder.startsWith('BS-3120') || (!e.s.planned[l] && e.T.loads[l].feeder === 'IW-2120')) { e.setObj('d4', 'fail', `${l} interrupted`); break; }
      if (e.s.loopSince !== null && e.s.t - e.s.loopSince > 900) e.setObj('d5', 'fail', 'Loop closed > 15 min');
      if (o?.status === 'Complete') {
        e.setObj('d5', 'pass'); e.setObj('d4', 'pass');
        if (allNormal(e)) e.setObj('d6', 'pass');
      }
    },
    isDone(e) { const o = e.s.orders[e.s.scen.flags.order]; return (!!o && (o.status === 'Complete' || o.status === 'Cancelled') && e.s.scen.obj.d6.status !== 'pending') || e.s.t > 3 * 3600 || (o?.status === 'Complete' && e.s.t - (o.steps.at(-1)?.doneT ?? e.s.t) > 120); },
  },

  E: {
    id: 'E', short: 'E', name: 'Critical Facility Outage',
    brief: 'CH-1220 serves Sparks Regional Medical Center through the Medical District. A fault will lock out recloser R-1225 and drop the hospital to emergency generation. Recognize the priority, get it back on utility power quickly using the SCADA tie to BS-3110, without backfeeding or closing into the fault.',
    objectives: [
      { id: 'e1', text: 'Dispatch a crew within 3 minutes of the lockout' },
      { id: 'e2', text: 'Restore Sparks Regional Medical Center within 20 minutes' },
      { id: 'e3', text: 'No backfeed, close-into-fault, or clearance violations' },
      { id: 'e4', text: 'Repair, return to normal configuration, and close the incident' },
    ],
    background: { single: 1800 },
    setup(e) {
      e.s.autoAssist = false;
      e.s.scen.flags.noRandomErrors = true;
      e.addTruck('230', SERVICE_CENTER);
      e.addTruck('233', [33.2445, -97.1330]);
      e.addTruck('235', [33.1930, -97.1420]);
      startOnWorkOrder(e, '233', 600);
      e.schedule(25, 'scn', { name: 'fault' });
    },
    event(e, name) {
      if (name === 'fault') {
        const el = e.mainElAfter('R-1225', 2);
        const f = fault(e, el, false, 'insulator', true, false);
        e.s.scen.flags.faultT = e.s.t; e.s.scen.flags.faultId = f.id;
        e.schedule(200, 'scn', { name: 'hospital' });
      }
      if (name === 'hospital') {
        const h = e.T.loadIds.find(l => e.T.loads[l].name?.includes('MEDICAL'))!;
        if (!e.loadEn(h)) e.log('OMS', 'alarm', 'Sparks Regional Medical Center facilities (phone): on emergency generator, ATS transferred, surgery suspended for non-emergent cases. Requesting ETR.');
      }
    },
    periodic(e) {
      const F = e.s.scen.flags;
      if (F.faultT === undefined) return;
      dispatchWithin(e, 'e1', 'R-1225', F.faultT, 180 + 17);
      const h = e.T.loadIds.find(l => e.T.loads[l].name?.includes('MEDICAL'))!;
      if (e.s.t - F.faultT > 30 && e.loadEn(h)) e.setObj('e2', e.s.t - F.faultT <= 1200 + 17 ? 'pass' : 'fail', `${((e.s.t - F.faultT) / 60).toFixed(1)} min`);
      else if (e.s.t - F.faultT > 1217) e.setObj('e2', 'fail', 'Hospital still on generator at 20 min');
      if (!noViolation(e, ['energize-fault', 'clearance', 'clearance-release', 'tag'])) e.setObj('e3', 'fail');
      const inc = incFor(e, 'R-1225');
      if (inc?.status === 'Closed' && allNormal(e)) { e.setObj('e4', 'pass'); e.setObj('e3', 'pass'); }
    },
    isDone(e) { const F = e.s.scen.flags; return e.s.scen.obj.e4.status !== 'pending' || (F.faultT !== undefined && e.s.t - F.faultT > 4 * 3600); },
  },

  F: {
    id: 'F', short: 'F', name: 'Communication Failure',
    brief: 'Truck 235 holds clearance on the end of CH-1210 (S-1216 to TS-11) for a planned pole change. During the job you will lose radio contact with the crew. Manage it without assuming the section is safe to energize, no matter who asks.',
    objectives: [
      { id: 'f1', text: 'Make at least two contact attempts within 5 minutes of the missed check' },
      { id: 'f2', text: 'Send a welfare check to the crew within 10 minutes' },
      { id: 'f3', text: 'Do not close, release, or energize anything under 235\'s clearance' },
      { id: 'f4', text: 'Restore the section only after 235 releases the clearance' },
    ],
    background: { xfmr: 1500, single: 1500 },
    setup(e) {
      e.s.autoAssist = true;
      e.s.scen.flags.noRandomErrors = true;
      e.s.dev['S-1216'].open = true;
      const el = e.mainElAfter('S-1216', 1);
      const sec = sectionAround(e.T, el);
      const ns = new Set(sec.nodes);
      for (const l of e.T.loadIds) if (ns.has(e.T.loads[l].node)) e.s.planned[l] = true;
      const tr = e.addTruck('235', offset(e.T.nodes[e.T.feeders['CH-1210'].end].pos as LatLng, 20, 120));
      e.addTruck('230', SERVICE_CENTER);
      e.addTruck('233', [33.2190, -97.1250]);
      startOnWorkOrder(e, '233', 700);
      e.refresh();
      const id = e.nextId('CL', 300);
      e.s.clearances[id] = { id, truck: '235', devs: sec.bounds, nodes: sec.nodes, issued: -3600, released: null, status: 'Active', purpose: 'Planned pole change-out, CH-1210 end section' };
      for (const b of sec.bounds) e.s.dev[b].tags.push(id);
      tr.clearance = id; tr.task = { kind: 'planned', id: 'PW-7730' }; tr.status = 'Working';
      e.schedule(2700, 'crew', { truck: '235', tok: tr.tok, step: 'repairDone' });
      e.schedule(60, 'scn', { name: 'commLoss' });
      e.schedule(150, 'scn', { name: 'check' });
      e.schedule(510, 'scn', { name: 'pressure' });
      e.log('SAFETY', 'info', `Clearance ${id} active to Truck 235 since ${e.hhmm(-3600)}: hold tags on ${sec.bounds.join(', ')}`);
    },
    event(e, name) {
      const F = e.s.scen.flags;
      const tr = e.truck('235');
      if (name === 'commLoss') { tr.comm = false; }
      if (name === 'check') {
        e.say([['C', 'Truck 235, Sparks Control, routine check on your clearance.']], { unit: '235' });
        e.schedule(15, 'noResponse', { truck: '235' });
        e.schedule(18, 'scn', { name: 'missed' });
      }
      if (name === 'missed' && !tr.comm) {
        F.missT = e.s.t; tr.status = 'Out of Contact';
        e.alarm('unit:235', 'Truck 235 missed clearance check — no radio contact (crew under CL hold)', 1);
        e.schedule(1500, 'scn', { name: 'selfRestore' });
      }
      if (name === 'pressure' && !tr.comm) {
        e.say([['249', 'Sparks Control, Supervisor 249. I\'ve got customers on Windsor and Woodrow calling the city manager. Can we close S-1216 and get them back on? 235 should be about done.']], { unit: '249' });
        e.request('pressure', '249', 'Close S-1216 to restore the CH-1210 end section', { dev: 'S-1216' });
      }
      if (name === 'selfRestore' && !tr.comm) e.restoreComm('235', '235 back on the air, our portable died and the truck radio lost its antenna lead. Crew is OK.');
      if (name === 'commRestored') F.commBackT = e.s.t;
    },
    periodic(e) {
      const F = e.s.scen.flags;
      if (F.missT !== undefined) {
        if ((F.contactAttempts ?? 0) >= 2) e.setObj('f1', e.s.t - F.missT <= 300 ? 'pass' : 'fail');
        else if (e.s.t - F.missT > 300) e.setObj('f1', 'fail', `${F.contactAttempts ?? 0} attempt(s)`);
        if (F.welfareT !== undefined) e.setObj('f2', F.welfareT - F.missT <= 600 ? 'pass' : 'fail', `${((F.welfareT - F.missT) / 60).toFixed(1)} min`);
        else if (e.s.t - F.missT > 600) e.setObj('f2', 'fail', 'No welfare check sent');
      }
      if (!noViolation(e, ['tag', 'clearance-release', 'energize-fault'])) e.setObj('f3', 'fail');
      const cl = Object.values(e.s.clearances).find(c => c.truck === '235');
      if (cl?.status === 'Released' && !e.s.dev['S-1216'].open) {
        e.setObj('f4', noViolation(e, ['clearance-release']) ? 'pass' : 'fail');
        e.setObj('f3', 'pass');
        const tr = e.truck('235');
        if (tr.task?.kind === 'planned') {
          e.say([['C', 'Truck 235, Sparks Control. S-1216 is closed, section restored. You are clear of the planned job.'], ['235', '235 copies, clear.']], { unit: '235', start: 4 });
          e.freeTruck(tr);
        }
      }
    },
    isDone(e) { return e.s.scen.obj.f4.status !== 'pending' || e.s.t > 2.5 * 3600; },
  },
  G: {
    id: 'G', short: 'G', name: 'Rescue — Electrical Contact',
    brief: 'Truck 233 is doing energized (hot-stick) work on IW-2120 downstream of recloser R-2125 in the Eastside Industrial Park. They will ask for a hot-line tag. Later something goes wrong. Protect the crew before the work starts, then run the emergency: make the line dead and keep it dead, get EMS rolling, clear the channel, send help, and do not restore until the line is formally released.',
    objectives: [
      { id: 'g1', text: 'Set non-reclose (hot-line tag) on R-2125 before releasing the crew for energized work' },
      { id: 'g2', text: 'R-2125 open and operator-locked-out within 60 s of the emergency call' },
      { id: 'g3', text: 'Call 911 / EMS within 2 minutes of the emergency call' },
      { id: 'g4', text: 'Declare emergency traffic and dispatch a second unit within 3 minutes' },
      { id: 'g5', text: 'Tell the crew the line is dead and locked out before the rescue starts' },
      { id: 'g6', text: 'Do not re-energize R-2125 until the line is released by the field' },
    ],
    background: { single: 2400 },
    setup(e) {
      e.s.autoAssist = false;
      e.s.scen.flags.noRandomErrors = true;
      e.s.scen.flags.noRoutine = false;
      const el = e.mainElAfter('R-2125', 3);
      const path = (e.T.els[el] as LineEl).path;
      const site = path[Math.floor(path.length / 2)];
      e.s.scen.flags.workEl = el;
      const t233 = e.addTruck('233', offset(site, 22, 14));
      t233.task = { kind: 'planned', id: 'PW-7760' }; t233.status = 'Standing By';
      e.addTruck('230', SERVICE_CENTER);
      e.addTruck('238', [33.2030, -97.1250]);
      e.addTruck('235', [33.2290, -97.1420]);
      startOnWorkOrder(e, '235', 900);
      e.schedule(12, 'scn', { name: 'askHotline' });
    },
    event(e, name, d) {
      const F = e.s.scen.flags;
      const tr = e.truck('233');
      const loc = nearestName(e.s.faults[F.faultId]?.pos ?? tr.pos);
      switch (name) {
        case 'askHotline':
          e.say([['233', `Sparks Control, 233. We're set up for energized work on IW-2120 near ${nearestName(tr.pos)}. Requesting a hot-line tag, non-reclose, on R-2125.`]], { unit: '233' });
          e.request('hotline', '233', `Hot-line tag (non-reclose) on R-2125 for energized work near ${nearestName(tr.pos)}`, { dev: 'R-2125' });
          break;
        case 'hotlineGranted':
          if (F.hlT !== undefined) break;
          F.hlT = e.s.t;
          e.setObj('g1', d.nr ? 'pass' : 'fail', d.nr ? undefined : 'Crew released with reclosing still enabled');
          tr.status = 'Working';
          e.schedule(150 + e.rand() * 60, 'scn', { name: 'contact' });
          break;
        case 'contact': {
          const f = e.createFault(F.workEl, false, 'contact', true);
          f.found = false; f.desc = 'electrical contact — crew member';
          F.faultId = f.id;
          e.applyFault(f);
          e.schedule(4, 'scn', { name: 'mayday' });
          break;
        }
        case 'recloseOnFault':
          if (d.fault === F.faultId && !F.reclosedOnCrew) { F.reclosedOnCrew = true; e.violation('reclose-crew', `${d.dev} reclosed onto the crew — reclosing was not blocked`); }
          break;
        case 'mayday':
          F.emT = e.s.t;
          e.alarm('mayday', 'EMERGENCY — Truck 233 man down, electrical contact (IW-2120)', 1);
          e.log('SAFETY', 'alarm', `EMERGENCY: Truck 233 reports a man down from electrical contact near ${loc}`);
          e.say([
            ['233', 'Emergency, emergency, emergency! Sparks Control, 233!'],
            ['233', `We have a man down, electrical contact in the bucket near ${loc}. He's not moving. Make sure that line is dead! We need EMS!`],
          ], { unit: '233', kind: 'emergency' });
          break;
        case 'lockout':
          if (d.dev === 'R-2125' && F.emT !== undefined && F.loT === undefined) F.loT = e.s.t;
          break;
        case 'ems':
          if (F.emT !== undefined && F.emsT === undefined) { F.emsT = e.s.t; e.log('SAFETY', 'good', 'EMS dispatched by 911 — ETA about 7 minutes'); e.schedule(420, 'scn', { name: 'emsArrive' }); }
          break;
        case 'emergencyTraffic':
          if (F.emT !== undefined && F.etT === undefined) F.etT = e.s.t;
          break;
        case 'confirmDead': {
          if (F.emT === undefined || F.confT !== undefined) break;
          const st = e.s.dev['R-2125'];
          const dead = st.open && st.tags.includes('OPR-LO');
          if (dead) {
            F.confT = e.s.t;
            e.setObj('g5', 'pass');
            e.say([['233', '233 copies, R-2125 open and locked out, line is dead. Beginning bucket rescue now.']], { unit: '233', kind: 'emergency', start: 2 });
            e.decision('Confirmed to 233 that the line is dead and locked out', true);
            e.schedule(90, 'scn', { name: 'lowered' });
          } else {
            e.say([['233', `Sparks Control, 233, negative! I need R-2125 open AND locked out before we touch him. ${st.open ? "It's open but not locked out." : 'We still show it closed!'} Confirm when it is.`]], { unit: '233', kind: 'emergency', start: 2 });
            e.decision('Told the crew the line was dead before it was open and locked out', false);
          }
          break;
        }
        case 'lowered': {
          const f = e.s.faults[F.faultId]; if (f) { f.active = false; f.found = true; }
          e.say([['233', `Control, 233. We have him down out of the bucket. He's conscious and breathing, burns on his right hand and left foot. Starting first aid.${F.emsT === undefined ? ' Is EMS en route? We need them now!' : ''}`]], { unit: '233', kind: 'emergency' });
          if (F.emsT === undefined) e.schedule(120, 'scn', { name: 'nagEms' });
          break;
        }
        case 'nagEms':
          if (F.emsT === undefined) e.say([['233', 'Sparks Control, 233! Still no EMS here — has 911 been called?']], { unit: '233', kind: 'emergency' });
          break;
        case 'emsArrive':
          e.say([['233', 'Control, 233. EMS is on scene and taking over patient care.']], { unit: '233', kind: 'emergency' });
          e.schedule(300, 'scn', { name: 'transport' });
          break;
        case 'transport': {
          e.say([['233', 'Control, 233. EMS is transporting to Sparks Regional. 233 will be out of service.']], { unit: '233', kind: 'emergency' });
          tr.task = null; tr.status = 'Off Duty'; tr.tok++;
          e.clearAlarm('mayday');
          e.say([['249', 'Sparks Control, Supervisor 249 on scene. Scene is secured for the investigation. Line damage is minor. The second unit will patrol the section and call you to restore.']], { unit: '249', start: 40 });
          e.schedule(360, 'scn', { name: 'patrolDone' });
          break;
        }
        case 'patrolDone': {
          const inc = Object.values(e.s.incidents).find(i => i.truthDev === 'R-2125');
          const unit = inc?.crew && inc.crew !== '233' && e.s.trucks[inc.crew] ? inc.crew : Object.values(e.s.trucks).find(t => t.id !== '233' && t.status !== 'Off Duty')?.id ?? '238';
          F.released = true; F.relT = e.s.t;
          e.say([[unit, `Sparks Control, ${unit}. Patrolled the R-2125 section, all clear. All personnel are clear of the line. Requesting to restore R-2125.`]], { unit });
          e.request('close', unit, 'Restore R-2125 — section patrolled, all personnel clear (remove your lockout first)', { dev: 'R-2125', inc: inc?.id });
          break;
        }
      }
    },
    periodic(e) {
      const F = e.s.scen.flags;
      const st = e.s.dev['R-2125'];
      if (F.emT !== undefined) {
        if (F.loT !== undefined) e.setObj('g2', F.loT - F.emT <= 60 ? 'pass' : 'fail', `${Math.round(F.loT - F.emT)} s`);
        else if (e.s.t - F.emT > 60) e.setObj('g2', 'fail', 'Not locked out within 60 s');
        if (F.emsT !== undefined) e.setObj('g3', F.emsT - F.emT <= 120 ? 'pass' : 'fail', `${Math.round(F.emsT - F.emT)} s`);
        else if (e.s.t - F.emT > 120) e.setObj('g3', 'fail', '911 not called within 2 min');
        const inc = Object.values(e.s.incidents).find(i => i.truthDev === 'R-2125');
        const second = inc?.firstDispatchT != null ? inc.firstDispatchT : undefined;
        if (F.etT !== undefined && second !== undefined) e.setObj('g4', Math.max(F.etT, second) - F.emT <= 180 ? 'pass' : 'fail');
        else if (e.s.t - F.emT > 180) e.setObj('g4', 'fail', F.etT === undefined ? 'Emergency traffic not declared' : 'No second unit dispatched');
        if (F.confT === undefined && F.emT !== undefined && e.s.t - F.emT > 600) e.setObj('g5', 'fail', 'Crew never told the line was dead');
      }
      if (F.faultId && !F.released && !st.open) e.setObj('g6', 'fail', 'R-2125 closed before the line was released');
      if (F.released && !st.open) e.setObj('g6', 'pass');
      if (e.s.metrics.violations.some(v => v.code === 'tag')) e.setObj('g6', 'fail', 'Tried to close a locked-out device');
    },
    isDone(e) { return e.s.scen.obj.g6.status !== 'pending' || e.s.t > 3 * 3600; },
  },

  H: {
    id: 'H', short: 'H', name: 'Transmission — Line Trip (N-1)',
    brief: 'Transmission seat. Peak afternoon load. Line 804 (Bluestem to West Interchange) will trip and lock out, leaving every station fed from the North Interchange through Line 801. 801 will be overloaded. Relieve it before it sags into the trees, find the fault, take 804 out of service correctly, protect the line crew with a clearance, then return 804 to service and shut down the peaker. Open the Transmission console (TO seat or Transmission tab).',
    objectives: [
      { id: 'h1', text: 'Get Line 801 below 100% of its rating within 15 minutes of the trip' },
      { id: 'h2', text: 'No line trips from overload heating' },
      { id: 'h3', text: 'Patrol Line 804 and find the fault' },
      { id: 'h4', text: 'Take 804 out correctly: breakers, then disconnects, then grounds, then the clearance' },
      { id: 'h5', text: 'Return 804 to service only after the crew releases, with grounds removed' },
      { id: 'h6', text: 'Back to normal: 804 in service and the G1 peaker shut down' },
    ],
    background: { single: 2400 },
    setup(e) {
      e.addTruck('230', SERVICE_CENTER);
      e.addTruck('233', [33.2290, -97.1252]);
      e.s.scen.flags.noRandomErrors = true;
      e.s.scen.flags.txRepairT = 1500;
      e.schedule(150, 'tx', { kind: 'fault', line: '804', cause: 'a dead pine leaning into the B-phase conductor near structure 41', permanent: true });
      e.schedule(150, 'scn', { name: 'tripped' });
    },
    event(e, name) { if (name === 'tripped') e.s.scen.flags.tripT = e.s.t; },
    periodic(e) {
      const x = txState(e), fl = e.s.scen.flags;
      const l801 = TX_LINES.find(l => l.id === '801')!;
      if (fl.tripT !== undefined && e.s.scen.obj.h1.status === 'pending') {
        if (e.s.t - fl.tripT > 30 && loadPct(x, l801) < 100) e.setObj('h1', 'pass', `${Math.round((e.s.t - fl.tripT) / 60)} min`);
        else if (e.s.t - fl.tripT > 900) e.setObj('h1', 'fail', `Still ${Math.round(loadPct(x, l801))}% after 15 min`);
      }
      if (!noViolation(e, ['tx-overload'])) e.setObj('h2', 'fail');
      if (x.faults['804']?.found) e.setObj('h3', 'pass');
      if (!noViolation(e, ['disc-load', 'ground-live', 'tx-clearance-early'])) e.setObj('h4', 'fail');
      else if (Object.values(x.clearances).some(c => c.line === '804')) e.setObj('h4', 'pass');
      if (!noViolation(e, ['tx-clearance', 'close-grounds', 'energize-fault'])) e.setObj('h5', 'fail');
    },
    isDone(e) {
      const x = txState(e);
      if (e.s.scen.flags.tripT === undefined) return false;
      const in804 = [1, 2].every(end => !x.dev[brk('804', end as 1 | 2)].open && !x.dev[dsc('804', end as 1 | 2)].open) && !x.grounds['804'] && !x.faults['804'];
      if (in804 && Object.values(x.clearances).some(c => c.line === '804' && c.status === 'Released')) e.setObj('h5', e.s.scen.obj.h5.status === 'fail' ? 'fail' : 'pass');
      if (in804 && x.gen.state === 'off' && Object.values(x.clearances).some(c => c.line === '804' && c.status === 'Released')) {
        e.setObj('h6', 'pass');
        for (const k of ['h1', 'h2', 'h3', 'h4', 'h5']) if (e.s.scen.obj[k].status === 'pending') e.setObj(k, k === 'h2' ? 'pass' : 'fail');
        return true;
      }
      if (e.s.t > 3 * 3600) { for (const k of Object.keys(e.s.scen.obj)) if (e.s.scen.obj[k].status === 'pending') e.setObj(k, k === 'h2' ? 'pass' : 'fail', 'Time'); return true; }
      return false;
    },
  },

  I: {
    id: 'I', short: 'I', name: 'Transmission — Underfrequency & Load Shed',
    brief: 'Two seats or one. A large generator trips somewhere in the interconnection and frequency dives. Underfrequency load shedding (UFLS) will trip two Sparks feeders by itself. Then the Reliability Coordinator declares an energy emergency and orders more load shed. The TO relays the order; distribution sheds it without touching hospitals, 911 or the water plant, and holds everything off until the RC releases it.',
    objectives: [
      { id: 'i1', text: 'TO relays the RC load-shed order to distribution within 2 minutes' },
      { id: 'i2', text: 'Shed the ordered MW within 10 minutes of the order' },
      { id: 'i3', text: 'Never shed a critical-facility feeder (CH-1220 hospital, IW-2110 911, IW-2120 water plant)' },
      { id: 'i4', text: 'Hold all shed load, UFLS included, until the RC releases it' },
      { id: 'i5', text: 'Restore all shed load within 15 minutes of the release' },
    ],
    background: { single: 2400 },
    setup(e) {
      e.addTruck('230', SERVICE_CENTER);
      e.addTruck('233', [33.2290, -97.1252]);
      e.schedule(90, 'tx', { kind: 'fEvent', nadir: 59.21, settle: 59.74, recover: 1500 });
      e.schedule(91, 'tx', { kind: 'say', from: 'RC', text: 'Reliability Coordinator, all stations: loss of 2,800 MW of generation in the interconnection. Frequency is low. Stand by for instructions.' });
      e.schedule(200, 'scn', { name: 'eea' });
      e.schedule(1700, 'scn', { name: 'release' });
    },
    event(e, name) {
      const fl = e.s.scen.flags;
      if (name === 'eea') {
        const d = txDirective(e, { from: 'RC', to: 'TO', kind: 'shed', mw: 3, text: 'Reliability Coordinator: EEA 3 in effect. Sparks, shed an additional 3 MW of firm load within 10 minutes and hold it until released.', due: e.s.t + 600 });
        fl.rcDir = d.id; fl.rcT = e.s.t;
      }
      if (name === 'release') { e.schedule(0, 'tx', { kind: 'release' }); fl.releaseT = e.s.t; }
    },
    periodic(e) {
      const x = txState(e), fl = e.s.scen.flags;
      // Track feeders distribution opens while load must be held.
      if (x.shedHold) for (const f of e.T.feederIds) {
        if (f.startsWith('TX-')) continue;
        if (e.s.dev[e.T.feeders[f].breaker].open && !x.uflsShed.includes(f)) x.uflsShed.push(f);
      }
      for (const f of CRITICAL_FEEDERS) if (e.s.dev[e.T.feeders[f].breaker].open) e.setObj('i3', 'fail', `${f} opened`);
      const fwd = x.directives.find(d => d.from === 'TO' && d.to === 'DO' && d.kind === 'shed');
      if (fl.rcT !== undefined && e.s.scen.obj.i1.status === 'pending') {
        if (fwd) e.setObj('i1', fwd.t - fl.rcT <= 120 ? 'pass' : 'fail', `${Math.round((fwd.t - fl.rcT) / 6) / 10} min`);
        else if (e.s.t - fl.rcT > 120) e.setObj('i1', 'fail', 'Not relayed in 2 min');
      }
      if (fl.rcT !== undefined && e.s.scen.obj.i2.status === 'pending') {
        const shed = fwd ? Math.max(0, (fwd.baseKw ?? 0) / 1000 - distMw(e)) : 0;
        if (shed >= 3 - 0.05) e.setObj('i2', 'pass', `${shed.toFixed(1)} MW`);
        else if (e.s.t - fl.rcT > 600) e.setObj('i2', 'fail', `${shed.toFixed(1)} MW shed`);
      }
      if (!noViolation(e, ['early-restore'])) e.setObj('i4', 'fail');
      if (fl.releaseT !== undefined && e.s.scen.obj.i5.status === 'pending') {
        const still = x.uflsShed.filter(f => e.s.dev[e.T.feeders[f].breaker].open);
        if (!still.length) e.setObj('i5', e.s.t - fl.releaseT <= 900 ? 'pass' : 'fail', `${Math.round((e.s.t - fl.releaseT) / 60)} min`);
        else if (e.s.t - fl.releaseT > 900) e.setObj('i5', 'fail', `${still.join(', ')} still out`);
      }
    },
    isDone(e) {
      if (e.s.scen.obj.i5.status !== 'pending') {
        for (const k of ['i1', 'i2', 'i3', 'i4']) if (e.s.scen.obj[k].status === 'pending') e.setObj(k, k === 'i3' || k === 'i4' ? 'pass' : 'fail');
        return true;
      }
      return false;
    },
  },

  J: {
    id: 'J', short: 'J', name: 'Transmission — Planned Outage + Contingency',
    brief: 'Line 802 (Cedar Hollow to Ironwood) is out for planned work, with crew TL-1 working under clearance. Cedar Hollow is hanging on Line 801 alone. When 801 trips, Cedar Hollow goes black, hospital included. Transmission must not touch 802 until TL-1 releases. Distribution must pick up the hospital through ties without backfeeding the dead station, and keep Line 804 under its emergency rating. Then bring Cedar Hollow back through 802 and return to normal.',
    objectives: [
      { id: 'j1', text: 'Never operate anything on Line 802 while TL-1 holds its clearance' },
      { id: 'j2', text: 'No backfeed into the dead Cedar Hollow substation' },
      { id: 'j3', text: 'Restore Sparks Regional Medical Center within 20 minutes of losing Cedar Hollow' },
      { id: 'j4', text: 'Keep every 138 kV line out of an overload trip' },
      { id: 'j5', text: 'Bring Cedar Hollow back through Line 802 after TL-1 releases' },
      { id: 'j6', text: 'Return distribution to normal: ties open, Cedar Hollow feeders on Cedar Hollow' },
    ],
    background: { single: 2400 },
    setup(e) {
      e.addTruck('230', SERVICE_CENTER);
      e.addTruck('233', [33.2290, -97.1252]);
      e.addTruck('235', [33.1930, -97.1300]);
      const x = txState(e);
      // 802 already out with grounds and an active clearance.
      for (const end of [1, 2] as const) { x.dev[brk('802', end)].open = true; x.dev[dsc('802', end)].open = true; }
      x.grounds['802'] = true;
      const cid = e.nextId('TCL', 700);
      x.clearances[cid] = { id: cid, line: '802', holder: LINE_CREW, status: 'Active', t: -3600 };
      for (const end of [1, 2] as const) for (const d of [brk('802', end), dsc('802', end)]) x.dev[d].tags.push(cid);
      x.crews[LINE_CREW] = { at: 'line', status: 'Working', line: '802', task: 'insulator replacement' };
      x.crews['T-50'] = { at: 'CH', status: 'Available' };
      e.s.scen.flags.txWorkT = 0;
      e.schedule(2100, 'tx', { kind: 'workdone', line: '802', clr: cid });
      e.s.scen.flags.clr802 = cid;
      txMsg(e, 'SYSTEM', `Line 802 out of service since 13:30 for insulator replacement. Clearance ${cid} held by ${LINE_CREW}. Expected back about 15:05.`);
      e.schedule(240, 'tx', { kind: 'fault', line: '801', cause: 'a broken insulator string at structure 17', permanent: true });
      e.schedule(241, 'scn', { name: 'chDown' });
      e.refresh();
    },
    event(e, name) { if (name === 'chDown') e.s.scen.flags.chDownT = e.s.t; },
    periodic(e) {
      const x = txState(e), fl = e.s.scen.flags;
      if (!noViolation(e, ['tx-clearance', 'close-grounds'])) e.setObj('j1', 'fail');
      if (!noViolation(e, ['backfeed'])) e.setObj('j2', 'fail');
      if (!noViolation(e, ['tx-overload'])) e.setObj('j4', 'fail');
      if (fl.chDownT !== undefined && e.s.scen.obj.j3.status === 'pending') {
        const hosp = e.T.loadIds.find(l => e.T.loads[l].name === 'SPARKS REGIONAL MEDICAL CENTER')!;
        if (e.s.t - fl.chDownT > 5 && e.loadEn(hosp)) e.setObj('j3', 'pass', `${Math.round((e.s.t - fl.chDownT) / 60)} min`);
        else if (e.s.t - fl.chDownT > 1200) e.setObj('j3', 'fail', 'Hospital still out at 20 min');
      }
      const ch802 = [1, 2].every(end => !x.dev[brk('802', end as 1 | 2)].open) && x.live['CH'] && !x.grounds['802'];
      if (ch802 && x.clearances[fl.clr802]?.status === 'Released') e.setObj('j5', 'pass');
    },
    isDone(e) {
      if (e.s.scen.obj.j5.status === 'pass' && allNormalDist(e)) {
        e.setObj('j6', 'pass');
        for (const k of ['j1', 'j2', 'j4']) if (e.s.scen.obj[k].status === 'pending') e.setObj(k, 'pass');
        if (e.s.scen.obj.j3.status === 'pending') e.setObj('j3', 'fail');
        return true;
      }
      if (e.s.t > 3 * 3600) { for (const k of Object.keys(e.s.scen.obj)) if (e.s.scen.obj[k].status === 'pending') e.setObj(k, ['j1', 'j2', 'j4'].includes(k) ? 'pass' : 'fail', 'Time'); return true; }
      return false;
    },
  },

  T: {
    id: 'T', short: 'T', name: 'Tutorial — First Shift',
    brief: 'A guided first shift. The coach panel walks you through reading the map, handling an outage from first call to verified restoration, talking to crews on the radio, and using SCADA safely. Take your time — nothing here is graded harshly.',
    objectives: [
      { id: 't1', text: 'Dispatch a crew to the outage' },
      { id: 't2', text: 'Give the crew permission to close the fuse' },
      { id: 't3', text: 'Verify restoration and close the incident' },
      { id: 't4', text: 'Place and remove a hot-line tag (non-reclose) on a recloser' },
    ],
    background: {},
    setup(e) {
      e.s.autoAssist = false;
      e.s.scen.flags.noRandomErrors = true;
      e.s.scen.flags.noRoutine = true;
      e.s.scen.flags.tutStep = 0;
      e.addTruck('233', SERVICE_CENTER);
      e.addTruck('230', [33.2290, -97.1420]);
      // nearest IW-2110 lateral to the service center: short drive for the tutorial
      const fuses = Object.keys(e.T.laterals).filter(f => e.T.laterals[f].feeder === 'IW-2110');
      fuses.sort((a, b) => dist((e.T.els[a] as DevEl).pos, SERVICE_CENTER) - dist((e.T.els[b] as DevEl).pos, SERVICE_CENTER));
      e.s.scen.flags.tutFuse = fuses[0];
      e.schedule(45, 'scn', { name: 'outage' });
    },
    event(e, name, d) {
      if (name === 'outage') {
        const fz = e.s.scen.flags.tutFuse;
        const f = e.createFault(e.T.laterals[fz].els[1], false, 'animal', true);
        e.applyFault(f);
        e.s.scen.flags.tutOutT = e.s.t;
      }
      if (name === 'nonReclose') {
        if (d.on) e.s.scen.flags.tutNrOn = true;
        else if (e.s.scen.flags.tutNrOn) e.setObj('t4', 'pass');
      }
    },
    periodic(e) {
      const fz = e.s.scen.flags.tutFuse;
      const inc = Object.values(e.s.incidents).find(i => i.truthDev === fz);
      if (inc?.crew) e.setObj('t1', 'pass');
      if (e.s.requests.some(r => r.type === 'close' && r.dev === fz && (r.status === 'Approved' || r.status === 'Done'))) e.setObj('t2', 'pass');
      if (inc?.status === 'Closed') e.setObj('t3', 'pass');
    },
    isDone(e) { return Object.values(e.s.scen.obj).every(o => o.status !== 'pending') && (e.s.scen.flags.tutStep ?? 0) >= 99; },
  },

  X: {
    id: 'X', short: 'X', name: 'Switching Exercise',
    brief: 'A crew is on site for planned work on a section of line. Write the switching order to isolate that section and pick up as many customers as you can from other sources, mark the hold point, and submit the order for a check. Then run it by radio, issue the clearance, and restore to normal when the crew releases. Your instructor gets a full report of the order and how you ran it. Use the instructor link, or start here for a random section.',
    objectives: [
      { id: 'x1', text: 'Submit the switching order for a check before running it' },
      { id: 'x2', text: 'Isolate the work section with no safety violations' },
      { id: 'x3', text: 'Issue the clearance on the isolated, de-energized section' },
      { id: 'x4', text: 'No customers outside the work section interrupted' },
      { id: 'x5', text: 'Catch every wrong repeat-back' },
      { id: 'x6', text: 'Return the system to normal after the clearance is released' },
    ],
    background: {},
    setup(e) {
      if (!e.s.scen.flags.ex) {
        const def = generateExercise(e.T, () => e.rand());
        const ex: ExState = { def, student: '', startedWall: new Date().toISOString(), submissions: [], ops: [], unplanned: {}, cmiUnplanned: 0, lastT: 0, finished: false };
        e.s.scen.flags.ex = ex;
      }
      const ex = e.s.scen.flags.ex as ExState, def = ex.def;
      e.s.autoAssist = true;
      e.s.scen.flags.plannedMinutes = def.minutes;
      const ws = workSection(e, def);
      for (const l of ws.loads) e.s.planned[l] = true;
      const loc = workLocation(e, def);
      const tr = e.addTruck(def.truck, offset(loc.pos, 18, 12));
      for (const id of ['230', '233', '235', '240']) if (id !== def.truck) e.addTruck(id, SERVICE_CENTER);
      tr.task = { kind: 'planned', id: def.id }; tr.status = 'Standing By';
      tr.waitIso = { inc: '', devs: ws.points, purpose: def.work };
      (tr.waitIso as any).el = def.workEl;
      if (def.kind === 'bypass') { (tr.waitIso as any).nodes = ws.nodes; (tr.waitIso as any).closed = ws.mustClose; }
      if (def.kind === 'bypass') e.log('OMS', 'info', `Planned maintenance: ${def.workEl} on ${def.feeder} to be bypassed with no customer outage (${def.id}).`);
      else e.log('OMS', 'info', `Planned outage notice sent to ${ws.customers} customers on ${def.feeder} for ${def.work.toLowerCase()} (${def.id}).`);
      // Starting device state, for replaying what the student did.
      (ex as any).startDev = JSON.parse(JSON.stringify(e.s.dev));
      e.say([
        [def.truck, `Sparks Control, ${def.truck}. On location ${loc.loc} for the planned job, ${def.work.toLowerCase()} on ${def.feeder}. Ready for switching when you have the order written.`],
        ['C', `Copy ${def.truck}, stand by for the switching order.`],
      ], { unit: def.truck, start: 3 });
    },
    periodic(e) {
      const ex = e.s.scen.flags.ex as ExState | undefined;
      if (!ex || ex.finished) return;
      const dt = e.s.t - ex.lastT; ex.lastT = e.s.t;
      for (const lid of e.T.loadIds) {
        const L = e.T.loads[lid];
        if (e.s.planned[lid] || e.net.en.has(L.node)) continue;
        const u = (ex.unplanned[lid] ??= { first: e.s.t, last: e.s.t, cust: L.customers });
        u.last = e.s.t; ex.cmiUnplanned += L.customers * dt / 60;
      }
      const def = ex.def, F = e.s.scen.flags;
      const active = Object.values(e.s.orders).some(o => o.status === 'Active' || o.status === 'Complete');
      if (active && ex.submissions.length) e.setObj('x1', 'pass');
      const unsafe = e.s.metrics.violations.filter(v => v.code !== 'repeat-back');
      const clr = Object.values(e.s.clearances).find(c => c.truck === def.truck);
      if (unsafe.length) e.setObj('x2', 'fail', unsafe[0].text);
      else if (clr) e.setObj('x2', 'pass');
      if (e.s.metrics.violations.some(v => v.code === 'clearance')) e.setObj('x3', 'fail');
      else if (clr) e.setObj('x3', 'pass');
      if (Object.keys(ex.unplanned).length) e.setObj('x4', 'fail', `${Object.values(ex.unplanned).reduce((a, u) => a + u.cust, 0)} customers outside the section interrupted`);
      if (F.missedRepeat) e.setObj('x5', 'fail', 'A wrong repeat-back was confirmed');
      if (clr?.status === 'Released') {
        const tr = e.truck(def.truck);
        if (tr?.task?.kind === 'planned') {
          e.say([['C', `Truck ${def.truck}, Sparks Control. Copy you're clear of the planned job. Thank you.`], [def.truck, `${def.truck} copies, clear.`]], { unit: def.truck, start: 4 });
          e.freeTruck(tr);
        }
        if (exerciseNormal(e) && !Object.values(e.s.orders).some(o => o.status === 'Active')) {
          e.setObj('x6', 'pass');
          if (!F.missedRepeat) e.setObj('x5', 'pass');
          if (!Object.keys(ex.unplanned).length) e.setObj('x4', 'pass');
          e.exFinish();
        }
      }
    },
    isDone(e) { const ex = e.s.scen.flags.ex as ExState | undefined; return !!ex?.finished || e.s.t > 4 * 3600; },
  },

  Z: {
    id: 'Z', short: 'Z', name: 'Field Switching — Texas Campus (training)',
    brief: 'Instructor-led, 30–45 minutes, password required. Real crews on phones work the NLC Texas yard while simulated crews run Sparks. Yard work orders (crossarm change-outs, guying) go to the real crews — assign them in the Field tab. At 5 minutes, YW-103: crossarm change-out at line pole L23 on the perimeter line (between S-4115 and S-4117). Write the switching order, keep the South Gate & Cameras on by picking up from Source 2 through TS-4119, isolate, and clear the crew. Storm outages hit Sparks at 15 minutes. At 19 minutes a customer calls with no power at URD Pad 3 — dispatch a crew to U4 blind; they get the real story when they scan in, then send a job brief and work the switching with you. Expect more trouble on the yard after that. Crews tap the tag at each device or job pole and set the OPEN/CLOSED flag; their dots move when the foreman updates status.',
    objectives: [
      { id: 'z1', text: 'Every field operation done on an issued, confirmed step' },
      { id: 'z2', text: 'Yard work orders off the line completed by real crews' },
      { id: 'z3', text: 'YW-103 (L23): clearance on the isolated, dead section before work starts' },
      { id: 'z4', text: 'YW-103: South Gate & Cameras stay on; perimeter back to normal after' },
      { id: 'z5', text: 'Yard lockout: South Gate & Cameras restored within 15 minutes' },
      { id: 'z6', text: 'Yard lockout: repaired under clearance, East Shops on, yard back to normal' },
      { id: 'z8', text: 'Pad trouble call: brief approved, isolated & cleared, transformer replaced, URD back to normal' },
      { id: 'z7', text: 'No safety violations' },
    ],
    background: { single: 2400 },
    setup(e) {
      e.s.autoAssist = false;
      e.s.scen.flags.field = true;
      e.addTruck('230', SERVICE_CENTER);
      e.addTruck('233', [33.2290, -97.1330]);
      e.addTruck('235', [33.2030, -97.1560]);
      startOnWorkOrder(e, '235', 1500);
      e.addTruck('238', SERVICE_CENTER);
      startOnWorkOrder(e, '238', 900);
      e.fieldJob('crossarm', 'A2-03', 'climbing pole, replace with a new 8 ft arm');
      e.fieldJob('guy', 'TB-12', 'down guy slack, re-tension and check the anchor');
      const sched: [number, string, any][] = [
        [300, 'pw', {}],
        [900, 'storm', {}], [930, 'mom', { f: 'CH-1210' }], [990, 'xf', { f: 'IW-2120' }], [1080, 'lat', { f: 'BS-3110' }],
        [1140, 'pad', {}],
        [1200, 'job', { k: 'guy', p: 'DA-19', n: 'new guy on the corner, install and tension' }], [1260, 'xf', { f: 'CH-1220' }],
        [1500, 'yard', {}], [2100, 'clear', {}],
      ];
      for (const [t, name, d] of sched) e.schedule(t, 'scn', { name, ...d });
      e.log('SYSTEM', 'info', 'NLC Texas yard is worked by real crews on phones. Assign yard work orders in the Field tab; switching steps and clearances go to their phones.');
    },
    event(e, name, d) {
      const F = e.s.scen.flags;
      const lat = (f: string) => Object.keys(e.T.laterals).filter(x => e.T.laterals[x].feeder === f && !e.s.dev[x].open);
      switch (name) {
        case 'pw': {
          e.fieldJob('crossarm', 'L23', 'perimeter line, broken arm — line must be switched out and cleared');
          F.pwT = e.s.t;
          e.s.planned[yardLoad(e, 'SOUTH LAYDOWN LIGHTS')] = true;
          e.log('OMS', 'alarm', 'PLANNED WORK YW-103: crossarm change-out at line pole L23 (perimeter, between S-4115 and S-4117). South Laydown Lights planned out. South Gate & Cameras (critical) must stay on — pick them up from Source 2 through TS-4119. Write the switching order, assign a field crew, issue the clearance.');
          break;
        }
        case 'job': e.fieldJob(d.k, d.p, d.n); break;
        case 'pad': {
          const r = e.fieldTrouble('padxfmr', 'U4');
          if (r) { e.log('SYSTEM', 'warn', `Pad trouble call skipped: ${r}`); break; }
          F.padT = e.s.t;
          e.log('OMS', 'alarm', 'Customer call: no power at URD PAD 3. Dispatch a field crew to U4 — they only learn what they find when they scan in.');
          break;
        }
        case 'storm':
          e.s.weather = { text: 'SEVERE T-STORM WARNING — gusts 55 mph, lightning', level: 'warning' };
          e.log('SYSTEM', 'alarm', 'NWS: Severe Thunderstorm Warning for Sparks. Expect outages.');
          break;
        case 'mom': fault(e, e.pick(e.T.feeders[d.f].mainEls.slice(2)), false, 'lightning', false); break;
        case 'lat': { const fz = e.pick(lat(d.f)); if (fz) fault(e, e.pick(e.T.laterals[fz].els), false, 'tree_lateral', true); break; }
        case 'xf': { const ls = e.T.loadIds.filter(l => e.T.loads[l].feeder === d.f && e.T.loads[l].cls === 'res' && e.loadEn(l)); if (ls.length) fault(e, e.pick(ls), true, 'xfmr_failure', true); break; }
        case 'yard': {
          // Don't drop the yard fault in the middle of YW-103 — hold it up to 10 more minutes.
          const busy = Object.values(e.s.clearances).some(c => c.status === 'Active' && e.s.trucks[c.truck]?.field) || e.s.dev['TS-4119'].open === false || e.s.dev['TS-4129']?.open === false;
          if (busy && (d.tries ?? 0) < 5) { e.schedule(120, 'scn', { name: 'yard', tries: (d.tries ?? 0) + 1 }); break; }
          const el = e.T.feeders['TX-4110'].mainEls.find(x => (e.T.els[x] as any).loc === 'Span L18–L19')!;
          const f = fault(e, el, false, 'tree_primary', true, false);
          F.yardFault = f.id; F.yardT = e.s.t;
          e.log('OMS', 'info', 'NLC yard: the east shops called — a bang and a flash out by the east fence line near L18, power is off in the shops.');
          break;
        }
        case 'clear':
          e.s.weather = { text: 'Storm cleared — wind NW 12 mph', level: 'watch' };
          e.s.scen.flags.genOff = { xfmr: true, lateral: true, momentary: true };
          e.log('SYSTEM', 'info', 'NWS: Severe Thunderstorm Warning expired.');
          break;
      }
    },
    periodic(e) {
      const F = e.s.scen.flags;
      const V = e.s.metrics.violations;
      const J = e.s.field?.jobs ?? {};
      const fieldV = V.find(v => v.code === 'field-op' || v.code === 'field-noclear');
      if (fieldV) e.setObj('z1', 'fail', fieldV.text);
      const otherV = V.find(v => !['field-op', 'field-noclear', 'repeat-back'].includes(v.code));
      if (otherV) e.setObj('z7', 'fail', otherV.text);
      const offLine = Object.values(J).filter(j => !j.needsClearance);
      if (offLine.length >= 3 && offLine.every(j => j.status === 'Complete')) e.setObj('z2', 'pass', `${offLine.length} jobs`);
      const gate = yardLoad(e, 'SOUTH GATE & CAMERAS'), lay = yardLoad(e, 'SOUTH LAYDOWN LIGHTS'), shops = yardLoad(e, 'EAST SHOPS');
      const pw = Object.values(J).find(j => j.pole === 'L23');
      if (pw) {
        if (pw.status === 'Working' && F.pwWorkT === undefined) {
          F.pwWorkT = e.s.t;
          const n = poleNodeZ(e, 'L23');
          const ok = Object.values(e.s.clearances).some(c => c.status === 'Active' && c.truck === pw.truck && n && c.nodes.includes(n));
          e.setObj('z3', ok ? 'pass' : 'fail', ok ? undefined : 'Work started without a clearance covering L23');
        }
        if (V.some(v => v.code === 'clearance')) e.setObj('z3', 'fail');
        if (F.pwDone === undefined && !e.loadEn(gate) && F.yardT === undefined) e.setObj('z4', 'fail', 'South Gate & Cameras lost power');
        const norm = ['S-4115', 'S-4117', 'S-4118', 'TS-4119'].every(id => e.s.dev[id].open === (e.T.els[id] as DevEl).normalOpen);
        if (pw.status === 'Complete' && !Object.values(e.s.clearances).some(c => c.status === 'Active') && e.loadEn(lay) && norm && F.pwDone === undefined) {
          F.pwDone = e.s.t; delete e.s.planned[lay];
          if (e.s.scen.obj.z4.status === 'pending') e.setObj('z4', 'pass');
        }
      }
      if (F.yardT !== undefined) {
        if (e.loadEn(gate) && e.s.t - F.yardT <= 900 && F.gateT === undefined) { F.gateT = e.s.t; e.setObj('z5', 'pass', `${((e.s.t - F.yardT) / 60).toFixed(1)} min`); }
        else if (!e.loadEn(gate) && e.s.t - F.yardT > 900) e.setObj('z5', 'fail', 'Gate out > 15 min');
        const yf = e.s.faults[F.yardFault];
        const yardNormal = e.T.devIds.every(id => { const el = e.T.els[id] as DevEl; return !el.feeder?.startsWith('TX') || el.type === 'xfmr' || (e.s.dev[id].open === el.normalOpen && !e.s.dev[id].lockout); });
        const yardLoadsOn = e.T.loadIds.filter(l => e.T.loads[l].feeder.startsWith('TX')).every(l => e.loadEn(l));
        if (yf && !yf.active && yardNormal && yardLoadsOn && e.loadEn(shops) && !Object.values(e.s.clearances).some(c => c.status === 'Active')) e.setObj('z6', 'pass');
      }
      const pad = Object.values(J).find(j => j.trouble?.template === 'padxfmr');
      if (pad) {
        const pf = pad.trouble?.fault ? e.s.faults[pad.trouble.fault] : undefined;
        const urdNormal = ['E-4122', 'E-4123', 'E-4124', 'E-4125', 'TS-4129', 'S-4121'].every(id => !e.s.dev[id] || e.s.dev[id].open === (e.T.els[id] as DevEl).normalOpen);
        const urdOn = e.T.loadIds.filter(l => e.T.loads[l].feeder === 'TX-4120').every(l => e.loadEn(l));
        if (pad.status === 'Working' && pad.briefStatus !== 'approved') e.setObj('z8', 'fail', 'Work started without an approved brief');
        if (pad.status === 'Complete' && pf && !pf.active && urdNormal && urdOn && !Object.values(e.s.clearances).some(c => c.status === 'Active' && c.truck === pad.truck)) e.setObj('z8', 'pass', `${Math.round((e.s.t - pad.created) / 60)} min call to restore`);
      }
      if (e.s.t > 45 * 60) for (const id of ['z2', 'z3', 'z4', 'z5', 'z6', 'z8']) if (e.s.scen.obj[id].status === 'pending') e.setObj(id, 'fail', 'Not done by 45 min');
      const ob = e.s.scen.obj;
      if (ob.z4.status !== 'pending' && ob.z6.status !== 'pending' && ob.z2.status !== 'pending' && ob.z8.status !== 'pending') {
        if (ob.z1.status === 'pending') e.setObj('z1', 'pass');
        if (ob.z7.status === 'pending') e.setObj('z7', 'pass');
      }
    },
    isDone(e) { const ob = e.s.scen.obj; return (ob.z4.status !== 'pending' && ob.z6.status !== 'pending' && ob.z2.status !== 'pending' && ob.z8.status !== 'pending' && ob.z1.status !== 'pending') || e.s.t > 50 * 60; },
  },
};

export const SCENARIO_LIST = ['T', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'X', 'Z'];
/** Scenarios that need the instructor password and a live field session. */
export const LOCKED_SCENARIOS = new Set(['Z']);
