// Guided tour: plays Scenario B (feeder lockout) on the real engine, start to finish,
// with narration, captions and highlights. /tour runs it live; /tour?capture paces it
// for the video recorder (muted, every sound logged with its start time).
import { useEffect, useRef, useState } from 'react';
import { Engine } from '../sim/engine';
import type { LatLng } from '../sim/types';
import { CAPTURE } from './demo';
import './tour.css';

type Tab = 'gis' | 'scada' | 'sw';
export interface TourApi {
  engine(): Engine;
  setEngine(e: Engine): void;
  setTab(t: Tab): void;
  fly(p: LatLng, z?: number): void;
  select(sel: { kind: 'dev' | 'inc'; id: string } | null): void;
  aar(on: boolean): void;
  scen(on: boolean): void;
  alarm(): void;
}

// ── Sound ────────────────────────────────────────────────────
type Manifest = { narr: Record<string, number>; radio: Record<string, { file: string; dur: number }> };
let manifest: Manifest = { narr: {}, radio: {} };
const log: { at: number; kind: string; file?: string; dur?: number; text?: string }[] = [];
(window as any).__tourLog = log;
const mark = (kind: string, extra: Partial<(typeof log)[number]> = {}) => log.push({ at: Date.now(), kind, ...extra });

/** Radio lines are voiced without their clock times, so the same clip fits every run. */
export const radioKey = (from: string, text: string) =>
  `${from}|${text.replace(/,? (at )?\d{1,2}:\d{2}\b/g, '').replace(/\s+/g, ' ').trim()}`;

let cur: HTMLAudioElement | null = null;
let paused = false;
const wait = (ms: number) => new Promise<void>(r => {
  let left = ms, last = Date.now();
  const id = setInterval(() => { const n = Date.now(); if (!paused) left -= n - last; last = n; if (left <= 0) { clearInterval(id); r(); } }, 50);
});
function play(src: string, durHint: number): Promise<void> {
  return new Promise(res => {
    const a = new Audio(src);
    a.muted = CAPTURE;
    cur = a;
    let done = false;
    const fin = () => { if (done) return; done = true; cur = null; res(); };
    a.onended = fin;
    a.onerror = () => { wait(durHint * 1000).then(fin); };
    a.play().catch(() => wait(durHint * 1000).then(fin));
  });
}
let skipNarr: (() => void) | null = null;
async function narrate(id: string) {
  const dur = manifest.narr[id] ?? 6;
  mark('narr', { file: `narr/${id}.mp3`, dur });
  await Promise.race([play(`/tour/narr/${id}.mp3`, dur), new Promise<void>(r => { skipNarr = r; })]);
  if (cur) { cur.pause(); cur = null; }
  skipNarr = null;
}
const voiced = new Set<number>();
async function radioLine(m: { id: number; from: string; text: string }) {
  voiced.add(m.id);
  const k = radioKey(m.from, m.text);
  const r = manifest.radio[k];
  mark('radio', { text: k, file: r ? `radio/${r.file}` : undefined, dur: r?.dur });
  if (r) await play(`/tour/radio/${r.file}`, r.dur);
  else await wait(CAPTURE ? 2500 + m.text.length * 55 : 1500);
  await wait(250);
}

// ── Script ───────────────────────────────────────────────────
type Cap = { id: string; text: string; focus?: string; card?: 'intro' | 'dev' | 'end' };
const STEPS: Cap[] = [
  { id: 's01', text: 'Sparks Command is a distribution control room simulator. You run the system for a small city utility: three substations, six feeders, about four thousand customers, and line crews working in the field.', focus: '.mainpane' },
  { id: 's02', text: "Everything here is live: power flow, crews, calls and radio. It's mid-afternoon, crews are on routine work orders, and the board is quiet.", focus: '.bottomrow > :first-child' },
  { id: 's03', text: 'Breaker CB-2110 just tripped and locked out. SCADA throws the alarm, and the downtown feeder goes dark on the map, including City Hall and the 911 center.', focus: '.bottomrow > :last-child' },
  { id: 's04', text: 'Customer calls land in the outage management system. It groups them into one incident and predicts which device operated, the way a real OMS does.', focus: '.rightcol > :first-child' },
  { id: 's05', text: 'Dispatch a crew. Key up and talk like a real radio, or tap if you prefer. The crew answers in their own voice and rolls.', focus: '.rightcol > :last-child' },
  { id: 's06', text: 'Drive time is real and patrols take time, so the clock can be sped up.', focus: '.mainpane' },
  { id: 's07', text: 'The crew found a limb burned into the primary between S-2116 and S-2114, and they want it isolated. Now the moves have to be right, and in the right order.', focus: '.mainpane' },
  { id: 's08', text: 'S-2116 has SCADA control, so it opens remotely.', focus: '.mainpane' },
  { id: 's09', text: "S-2114 is manual, so it goes out as a written switching order. The crew repeats it back, you confirm, then they perform. That's switching discipline, and the sim enforces it on every step.", focus: '.mainpane' },
  { id: 's10', text: 'With the fault boxed in, restore everyone you can. Re-close the breaker, then back-feed the far end from the neighboring feeder through a tie switch.', focus: '.mainpane' },
  { id: 's11', text: 'The crew requests a clearance on the dead section. Issue it only after isolation is verified. Close a switch into a section under clearance, and the sim records it as a safety violation.', focus: '.mainpane' },
  { id: 's12', text: 'Repairs done. The crew releases the clearance, the system goes back to normal, and the incident is closed.', focus: '.mainpane' },
  { id: 's13', text: 'Then the after-action report: dispatch times, customer minutes out, every objective and every safety violation, all timestamped. The debrief runs on facts, not memory.', focus: '.modal' },
  { id: 's14', text: 'That was one scenario. There are more: storm response, a critical facility outage, a communications failure, an electrical contact rescue, and a switching exercise builder for writing your own orders.', focus: '.modal' },
  { id: 's15', text: 'Now in development: your own training yard built into the map, with real crews in the field. Phones in their pockets, tags on the poles, switching orders sent to the truck, and clearances requested from the pole.', card: 'dev' },
  { id: 's16', text: 'Sparks Command. Built by a lineman, for the people who train them.', card: 'end' },
];

const KEY_LINES = [
  /responding to INC-/, /Found a/,
  /Switching order SO-1041, step 1/, /repeating, switching order SO-1041/, /That's correct, 233\. Perform/,
  /Requesting a clearance/,
  /Clearance CL-\d+ is issued/, /repeating, clearance CL-/,
  /Releasing clearance/, /clearance CL-\d+ released/,
];
const isKey = (text: string) => KEY_LINES.some(r => r.test(text));

export function Tour({ api }: { api: TourApi }) {
  const [phase, setPhase] = useState<'start' | 'run' | 'end'>(CAPTURE ? 'run' : 'start');
  const [cap, setCap] = useState<Cap | null>(null);
  const [card, setCard] = useState<Cap['card'] | null>(CAPTURE ? 'intro' : null);
  const [ff, setFf] = useState<string | null>(null);
  const [tx, setTx] = useState<string | null>(null);
  const [isPaused, setPaused] = useState(false);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const focusSel = useRef<string | null>(null);
  const started = useRef(false);

  // Fresh, frozen scenario under the start screen.
  useEffect(() => { const e = Engine.create('B', 42); e.s.paused = true; api.setEngine(e); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { fetch('/tour/manifest.json').then(r => r.json()).then(m => { manifest = m; }).catch(() => { /* fall back to timed captions */ }); }, []);

  // Spotlight follows its target.
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const el = focusSel.current ? document.querySelector(focusSel.current) : null;
      const r = el?.getBoundingClientRect() ?? null;
      setRect(prev => (!r ? null : prev && Math.abs(prev.x - r.x) < 1 && Math.abs(prev.y - r.y) < 1 && Math.abs(prev.width - r.width) < 1 && Math.abs(prev.height - r.height) < 1 ? prev : r));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const run = async () => {
    try { await script(); } catch (err) { console.error('tour', err); mark('error', { text: String(err) }); (window as any).__tourDone = 'error'; }
  };
  const script = async () => {
    if (started.current) return;
    started.current = true;
    setPhase('run');
    mark('start');
    const E = () => api.engine();
    const safeFly = (p: LatLng, z: number) => { try { api.fly(p, z); } catch (err) { console.warn('fly', err); } };
    const show = (c: Cap) => { setCap(c.card ? null : c); focusSel.current = c.focus ?? null; setCard(c.card ?? null); };
    const say = async (i: number) => { show(STEPS[i]); await narrate(STEPS[i].id); };
    const opSay = async (key: string, text: string) => {
      const r = manifest.radio[key];
      setTx(text);
      mark('radio', { file: r ? `radio/${r.file}` : undefined, dur: r?.dur ?? 4, text: key });
      if (r) await play(`/tour/radio/${r.file}`, r.dur); else await wait(2500 + text.length * 50);
      setTx(null);
      await wait(250);
    };
    const pend = (t: string) => E().s.requests.find(r => r.type === t && r.status === 'Pending');
    let seenR = E().s.radio.at(-1)?.id ?? 0;
    const playNewRadio = async () => {
      const fresh = E().s.radio.filter(m => m.id > seenR); seenR = E().s.radio.at(-1)?.id ?? seenR;
      for (const m of fresh) if (m.kind !== 'operator' && isKey(m.text) && !voiced.has(m.id)) await radioLine(m);
    };
    /** Real-time run (sim at 1x) until done, voicing key lines as they come. */
    const live = async (done: () => boolean, maxMs = 60000) => {
      const e = E(); e.s.paused = false; e.setSpeed(1);
      const t0 = Date.now();
      while (!done() && Date.now() - t0 < maxMs) { await playNewRadio(); await wait(150); }
      await playNewRadio();
    };
    /** Time-lapse: race the sim forward, stopping to voice key lines. */
    const jump = async (done: () => boolean, label: string, maxSim = 9000) => {
      const e = E(); e.s.paused = true;
      const startT = e.s.t;
      setFf(label);
      while (!done() && e.s.t - startT < maxSim) {
        for (let i = 0; i < 40 && !done(); i++) e.advance(1);
        e.notify();
        const mins = Math.round((e.s.t - startT) / 60);
        setFf(`${label} · +${mins} min`);
        const fresh = e.s.radio.filter(m => m.id > seenR && m.kind !== 'operator' && isKey(m.text) && !voiced.has(m.id));
        if (fresh.length) { setFf(null); await playNewRadio(); setFf(`${label} · +${mins} min`); }
        else seenR = e.s.radio.at(-1)?.id ?? seenR;
        await new Promise(r => requestAnimationFrame(r));
        while (paused) await wait(100);
      }
      setFf(null);
      e.s.paused = false; e.setSpeed(1);
    };
    const step = async (oid: string, idx: number, voice: boolean) => {
      const o = E().s.orders[oid];
      E().issueStep(oid);
      if (o.steps[idx].exec === 'SCADA') return;
      if (voice) await live(() => o.steps[idx].status === 'RepeatBack', 30000);
      else await jump(() => o.steps[idx].status === 'RepeatBack', 'Switching');
      if (voice) {
        const unit = o.steps[idx].exec;
        await opSay('op|perform', `That's correct, ${unit}. Perform.`);
        seenR = E().s.radio.at(-1)?.id ?? seenR;
        E().voiceTx("that's correct, perform", `That's correct, ${unit}. Perform.`);
        if (o.steps[idx].status === 'RepeatBack') E().confirmRepeat(oid, true);
        await live(() => false, 1200);
      } else E().confirmRepeat(oid, true);
      await jump(() => ['Done', 'Failed'].includes(o.steps[idx].status), voice ? 'Crew switching' : 'Switching');
    };

    // Intro card
    setCard('intro'); await wait(3800); setCard(null);
    api.setTab('gis');
    await say(0);
    await say(1);
    // Lockout
    await jump(() => E().s.scen.flags.lockT !== undefined, 'Shift in progress', 120);
    api.alarm(); mark('alarm');
    await wait(1600);
    await say(2);
    // Calls
    E().s.paused = false; E().setSpeed(1);
    await jump(() => E().s.t - (E().s.scen.flags.lockT ?? 0) > 50, 'Calls coming in', 120);
    E().s.paused = false;
    await say(3);
    const inc = Object.values(E().s.incidents).find(i => i.truthDev === 'CB-2110')!;
    api.select({ kind: 'inc', id: inc.id });
    // Dispatch by voice
    await say(4);
    const opText = 'Truck 233, Sparks Control, respond to incident 4101, breaker lockout on Ironwood 2110.';
    await opSay('op|dispatch', opText);
    seenR = E().s.radio.at(-1)?.id ?? seenR;
    E().voiceTx(`Truck 233, Sparks Control, respond to incident ${inc.id.slice(4).split('').join(' ')}`, opText);
    await live(() => voiced.size >= 1, 15000);
    // Patrol and find
    const t233 = E().s.trucks['233'];
    if (t233) safeFly(t233.pos as LatLng, 14.5);
    await say(5);
    await jump(() => inc.stage === 'Isolate' && E().s.radio.some(m => /Found a/.test(m.text) && voiced.has(m.id)), 'Crew en route and patrolling', 3600);
    api.select({ kind: 'dev', id: 'S-2114' });
    await say(6);
    // SCADA open
    api.setTab('scada'); api.select({ kind: 'dev', id: 'S-2116' });
    await wait(700);
    await say(7);
    E().scadaControl('S-2116', 'open');
    await wait(2200);
    // Switching order
    api.setTab('sw');
    const o = E().newOrder('Isolate fault IW-2110', [{ dev: 'S-2114', action: 'open', exec: '233' }]);
    E().activateOrder(o.id);
    await wait(600);
    await say(8);
    await step(o.id, 0, true);
    await jump(() => !!pend('clearance') && E().s.radio.some(m => /Requesting a clearance/.test(m.text) && voiced.has(m.id)), 'Crew switching', 900);
    // Restore
    api.setTab('gis'); await wait(500); safeFly([33.218, -97.128], 14);
    await say(9);
    E().scadaControl('CB-2110', 'close');
    await wait(1500);
    const o2 = E().newOrder('Pick up IW-2110 downstream via TS-12', [{ dev: 'TS-12', action: 'close', exec: '230' }]);
    E().activateOrder(o2.id);
    await step(o2.id, 0, false);
    await wait(1500);
    // Clearance
    api.setTab('sw');
    await wait(500);
    await say(10);
    const clr = pend('clearance');
    if (clr) E().approve(clr.id);
    await live(() => E().s.radio.some(m => /repeating, clearance CL-/.test(m.text) && voiced.has(m.id)), 25000);
    await opSay('op|correct', "That's correct, 233.");
    // Release and back to normal
    api.setTab('gis');
    await jump(() => !!pend('release'), 'Repairs underway', 9000);
    const rel = pend('release');
    if (rel) E().approve(rel.id);
    await live(() => E().s.radio.some(m => /clearance CL-\d+ released/.test(m.text) && voiced.has(m.id)), 15000);
    const o3 = E().newOrder('Restore normal IW-2110', [{ dev: 'S-2114', action: 'close', exec: '233' }, { dev: 'TS-12', action: 'open', exec: '230' }, { dev: 'S-2116', action: 'close', exec: 'SCADA' }]);
    E().activateOrder(o3.id);
    for (let i = 0; i < 3; i++) await step(o3.id, i, false);
    await jump(() => false, 'Restoring normal', 40);
    E().verifyIncident(inc.id);
    await jump(() => false, 'Restoring normal', 15);
    E().s.paused = true;
    [...document.querySelectorAll<HTMLButtonElement>('button')].find(b => b.textContent?.trim() === 'System view')?.click();
    api.select(null);
    await say(11);
    // After-action and scenarios
    api.aar(true); await wait(700);
    await say(12);
    api.aar(false); api.scen(true); await wait(700);
    await say(13);
    api.scen(false);
    await say(14);
    await say(15);
    mark('end');
    (window as any).__tourDone = true;
    if (!CAPTURE) { setCard(null); setPhase('end'); }
  };

  useEffect(() => { if (CAPTURE) { const t = setTimeout(run, 1500); return () => clearTimeout(t); } }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const togglePause = () => {
    paused = !paused; setPaused(paused);
    const e = api.engine();
    if (paused) { cur?.pause(); e.s.paused = true; } else { cur?.play().catch(() => { /* ignore */ }); e.s.paused = false; }
  };
  const exit = () => { window.location.href = '/'; };

  const pad = 8;
  const capTop = rect ? rect.top + rect.height / 2 > window.innerHeight * 0.55 : false;

  return (
    <div className="tour">
      {rect && phase === 'run' && !card && (
        <div className="tspot" style={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }} />
      )}
      {cap && phase === 'run' && !card && <div className={`tcap ${capTop ? 'top' : ''}`}>{cap.text}</div>}
      {ff && <div className="tff">⏩ {ff}</div>}
      {tx && <div className="ttx"><span className="dot" />TRANSMITTING · <b>{tx}</b></div>}
      {card === 'intro' && <div className="tcard"><div className="tlogo">SME</div><h1>How Sparks Command works</h1><p>A feeder lockout, start to finish, on the live simulator.</p></div>}
      {card === 'dev' && <div className="tcard"><div className="tkicker">Now in development</div><h1>Your yard. Your crews.</h1><p>Your own training yard built into the map, with real crews in the field: phones in their pockets, tags on the poles, switching orders sent to the truck, and clearances requested from the pole.</p></div>}
      {card === 'end' && <div className="tcard"><div className="tlogo">SME</div><h1>Sparks Command</h1><p>Built by a lineman, for the people who train them.</p></div>}
      {phase === 'start' && (
        <div className="tcard">
          <div className="tlogo">SME</div>
          <h1>How Sparks Command works</h1>
          <p>Watch a feeder lockout handled start to finish on the live simulator, with narration and crew radio. About five minutes. Turn your sound on.</p>
          <div className="tbtns">
            <button className="tgo" onClick={run}>▶ Start the tour</button>
            <button className="tghost" onClick={exit}>Skip to the simulator</button>
          </div>
        </div>
      )}
      {phase === 'end' && (
        <div className="tcard">
          <div className="tlogo">SME</div>
          <h1>Your turn</h1>
          <p>Same simulator, your call. Pick a scenario and take the controls.</p>
          <div className="tbtns">
            <button className="tgo" onClick={exit}>Take the controls</button>
            <button className="tghost" onClick={() => window.location.reload()}>Watch again</button>
          </div>
        </div>
      )}
      {phase === 'run' && !CAPTURE && (
        <div className="tctl">
          <button onClick={togglePause}>{isPaused ? '▶ Resume' : '❚❚ Pause'}</button>
          <button onClick={() => skipNarr?.()}>Skip ›</button>
          <button onClick={exit}>Exit tour</button>
        </div>
      )}
    </div>
  );
}
