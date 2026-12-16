// ─────────────────────────────────────────────────────────────
// Connectivity solver: BFS from each substation bus through closed
// devices. Tracks energized nodes, source feeder, parent element
// (for upstream tracing) and parallels/loops between sources.
// ─────────────────────────────────────────────────────────────
import type { Topology, DevEl } from './types';

export interface NetState {
  en: Set<string>;
  src: Map<string, string>;     // node -> feeder id supplying it
  sub: Map<string, string>;     // node -> substation id
  parent: Map<string, string>;  // node -> element id toward source
  loops: string[];              // elements closing a loop/parallel
  parallelSubs: boolean;        // loop spans two different substations
  backfed: string[];            // de-energized substations fed backward through a feeder breaker
}

/** `dead`: substations with no transmission source; their buses are not sources and can only be reached by backfeed. */
export function solve(T: Topology, dev: Record<string, { open: boolean }>, dead?: Set<string>): NetState {
  const en = new Set<string>();
  const src = new Map<string, string>();
  const sub = new Map<string, string>();
  const parent = new Map<string, string>();
  const loops = new Set<string>();
  let parallelSubs = false;
  const backfed = new Set<string>();

  // All substation buses share the transmission source: reaching another station's bus is a parallel.
  const busOf = new Map<string, string>();
  for (const s of Object.values(T.subs)) busOf.set(s.bus, s.id);
  for (const s of Object.values(T.subs)) {
    if (dead?.has(s.id)) continue;
    if (en.has(s.bus)) continue;
    en.add(s.bus); src.set(s.bus, ''); sub.set(s.bus, s.id);
    const q = [s.bus];
    let qi = 0;
    while (qi < q.length) {
      const n = q[qi++];
      for (const eid of T.adj[n]) {
        const el = T.els[eid];
        if (el.kind === 'device' && dev[eid]?.open) continue;
        if (eid === parent.get(n)) continue;
        const m = el.from === n ? el.to : el.from;
        const otherBus = busOf.get(m);
        if (otherBus && otherBus !== s.id && dead?.has(otherBus) && !en.has(m)) backfed.add(otherBus);
        else if (otherBus && otherBus !== s.id) { loops.add(eid); parallelSubs = true; continue; }
        if (en.has(m)) {
          if (parent.get(m) !== eid && !localBypassLoop(T, el as DevEl, dev)) {
            loops.add(eid);
            if (sub.get(m) !== s.id) parallelSubs = true;
          }
          continue;
        }
        en.add(m);
        parent.set(m, eid);
        sub.set(m, s.id);
        const f = el.kind === 'device' && (el as DevEl).type === 'breaker' ? el.feeder : src.get(n)!;
        src.set(m, f);
        q.push(m);
      }
    }
  }
  return { en, src, sub, parent, loops: [...loops], parallelSubs, backfed: [...backfed] };
}

/** Devices in each recloser bypass group (recloser, source & load disconnects, bypass switch). */
const groupCache = new WeakMap<Topology, Map<string, string[]>>();
function groups(T: Topology) {
  let g = groupCache.get(T);
  if (!g) {
    g = new Map();
    for (const id of T.devIds) { const d = T.els[id] as DevEl; if (d.grp) { if (!g.has(d.grp)) g.set(d.grp, []); g.get(d.grp)!.push(id); } }
    groupCache.set(T, g);
  }
  return g;
}
/** A closed bypass around a closed recloser is a local parallel, not a feeder loop. */
function localBypassLoop(T: Topology, el: DevEl, dev: Record<string, { open: boolean }>): boolean {
  if (el.kind !== 'device' || !el.grp) return false;
  return (groups(T).get(el.grp) ?? []).every(id => !dev[id]?.open);
}

/** Elements on the path from a node back to its source (nearest first). */
export function pathToSource(T: Topology, net: NetState, node: string): string[] {
  const out: string[] = [];
  let n: string | undefined = node;
  let guard = 0;
  while (n && guard++ < 5000) {
    const p = net.parent.get(n);
    if (!p) break;
    out.push(p);
    const el = T.els[p];
    n = el.from === n ? el.to : el.from;
  }
  return out;
}

/**
 * Electrical section around an element, bounded by sectionalizing devices
 * (breaker / recloser / switch / tie). Fuses and transformers are inside.
 */
export function sectionAround(T: Topology, elId: string): { nodes: string[]; bounds: string[] } {
  const el = T.els[elId];
  const seen = new Set<string>();
  const bounds = new Set<string>();
  const stop = (id: string) => {
    const e = T.els[id];
    return e.kind === 'device' && ['breaker', 'recloser', 'switch', 'tie'].includes((e as DevEl).type);
  };
  const q: string[] = [];
  if (el.kind === 'device' && stop(elId)) return { nodes: [], bounds: [elId] };
  q.push(el.from, el.to);
  while (q.length) {
    const n = q.pop()!;
    if (seen.has(n)) continue;
    seen.add(n);
    for (const eid of T.adj[n]) {
      if (stop(eid)) { bounds.add(eid); continue; }
      const e = T.els[eid];
      const m = e.from === n ? e.to : e.from;
      if (!seen.has(m)) q.push(m);
    }
  }
  return { nodes: [...seen], bounds: [...bounds] };
}

export function faultNode(T: Topology, elId: string, onLoad: boolean): string {
  if (onLoad) return T.loads[elId].node;
  return T.els[elId].to;
}
