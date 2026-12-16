// GRID OPS operator workstation shell: top bar, monitors, modals,
// real-time loop, audio, toasts, autosave, and multi-window linking.
//
// Multi-window: exactly one window (the MAIN console) runs the engine.
// Leadership uses the browser's Web Locks API, which is immune to the
// timer throttling browsers apply to background/minimized windows —
// so a hidden main window is never mistaken for a closed one. Linked
// windows only take over when the main window is actually closed.
import { useEffect, useMemo, useRef, useState } from 'react';
import './styles.css';
import { Engine } from '../sim/engine';
import { EngineCtx, type Ctx, type Sel, type SboReq } from './ctx';
import { GisMap, selPos } from './GisMap';
import { ScadaView } from './Scada';
import { SwitchingView } from './Switching';
import { OmsPanel } from './Oms';
import { RadioPanel } from './Radio';
import { CrewBoard, AlarmPanel } from './Bottom';
import { Inspector } from './Inspector';
import { SboModal, ScenarioModal, AarModal } from './Modals';
import { InstructorModal } from './Instructor';
import { decodeExercise, type ExerciseDef } from '../sim/exercise';
import { LOCKED_SCENARIOS, SCENARIOS } from '../sim/scenarios';
import { fieldInit } from '../sim/field';
import { getBackend, newCode } from '../field/backend';
import { useFieldLink } from '../field/useFieldLink';
import { TexasOpsView } from './TexasOps';
import { TransmissionView, DoHotlineBanner } from './Transmission';
import { Tour, type TourApi } from './Tour';
import { TOUR, CAPTURE } from './demo';

const urlParams = new URLSearchParams(window.location.search);
const urlExercise = urlParams.get('ex') ? decodeExercise(urlParams.get('ex')!) : null;
import { StatusWall, applyRoster } from './Fleet';
import { RadioPlayer, alarmTone, unlockAudio, keyChirp, PttSession, speechRecognitionSupported } from './audio';
import { TutorialCoach, TutorialWarn } from './Tutorial';
import { saveState, loadState } from '../sim/persist';
import { openChannel, remoteEngine, initialView, viewUrl, VIEWS, WIN_ID, type Msg, type View } from './link';
import type { LatLng } from '../sim/types';

interface Toast { id: number; text: string; level: string; t: string; born: number; }
type Tab = 'gis' | 'scada' | 'sw' | 'tx' | 'trn';
const MAIN: string[] = ['gis', 'scada', 'sw', 'tx', 'trn'];
type Mon = 'gis' | 'scada' | 'sw' | 'tx' | 'trn' | 'oms' | 'radio' | 'crew' | 'alarms';
type Role = 'pending' | 'master' | 'replica';
type Theme = 'dark' | 'light';
interface Peer { view: View; master: boolean; t: number; }
type Prefill = { dev: string; action: 'open' | 'close' } | null;

const LOCK = 'gridops-main';
const locksApi: any = typeof navigator !== 'undefined' ? (navigator as any).locks : undefined;
const HAS_LOCKS = !!locksApi?.request;

const themeKey = (v: View) => `gridops-theme-${v}`;
function loadTheme(v: View): Theme { try { return localStorage.getItem(themeKey(v)) === 'light' ? 'light' : 'dark'; } catch { return 'dark'; } }

function makeTicker(fn: () => void): () => void {
  // A dedicated worker keeps ticking at full rate when this window is in the background.
  try {
    const url = URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},100)'], { type: 'text/javascript' }));
    const w = new Worker(url);
    w.onmessage = fn;
    return () => { w.terminate(); URL.revokeObjectURL(url); };
  } catch {
    const id = setInterval(fn, 100);
    return () => clearInterval(id);
  }
}

export default function App() {
  const [e, setE] = useState<Engine>(() => (urlExercise ? Engine.create('X', 1000 + Math.floor(Math.random() * 9000), { exercise: urlExercise }) : Engine.create('A', 1001)));
  const eRef = useRef(e); eRef.current = e;
  if (urlParams.has('debug')) (window as any).__gridops = e;
  const [, setVer] = useState(0);

  // ── Window role & view ─────────────────────────────────────
  const chan = useMemo(() => openChannel(), []);
  const [role, setRole] = useState<Role>(chan ? 'pending' : 'master');
  const roleRef = useRef(role); roleRef.current = role;
  const gotState = useRef(false);
  const [view, setViewRaw] = useState<View>(initialView);
  const viewRef = useRef(view); viewRef.current = view;
  const [theme, setTheme] = useState<Theme>(() => loadTheme(initialView()));
  const peers = useRef(new Map<string, Peer>());
  const [peerCount, setPeerCount] = useState(0);
  const lastHeard = useRef(Date.now());
  const post = (m: Msg) => { try { chan?.postMessage(m); } catch { /* closed */ } };
  const setView = (v: View) => {
    setViewRaw(v);
    setTheme(loadTheme(v));
    if (MAIN.includes(v)) setTabRaw(v as Tab);
    try { history.replaceState(null, '', viewUrl(v)); } catch { /* file:// quirks */ }
    post({ type: 'hello', from: WIN_ID, view: v, master: roleRef.current === 'master' });
  };
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  const toggleTheme = () => { const t: Theme = theme === 'dark' ? 'light' : 'dark'; setTheme(t); try { localStorage.setItem(themeKey(view), t); } catch { /* none */ } };

  const [tab, setTabRaw] = useState<Tab>(() => (MAIN.includes(initialView()) ? initialView() as Tab : 'gis'));
  const [mon, setMon] = useState<Mon>('gis');
  const [narrow, setNarrow] = useState(() => window.innerWidth < 1280);
  // Phone: one screen at a time, bottom tab bar, big touch targets.
  const [phone, setPhone] = useState(() => window.innerWidth < 760);
  const [phoneMenu, setPhoneMenu] = useState(false);
  const [layoutPref, setLayoutPrefRaw] = useState<'auto' | 'phone' | 'full'>(() => { try { const v = localStorage.getItem('gridops.layout'); return v === 'phone' || v === 'full' ? v : 'auto'; } catch { return 'auto'; } });
  const setLayoutPref = (v: 'auto' | 'phone' | 'full') => { setLayoutPrefRaw(v); try { localStorage.setItem('gridops.layout', v); } catch { /* storage blocked */ } };
  const [focus, setFocus] = useState(false);
  useEffect(() => { const f = () => { setNarrow(window.innerWidth < 1280); setPhone(window.innerWidth < 760); }; window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);

  const [sel, setSelLocal] = useState<Sel>(null);
  const [sbo, setSbo] = useState<SboReq | null>(null);
  const [showScen, setShowScen] = useState(false);
  const [showAar, setShowAar] = useState(false);
  const [showInstr, setShowInstr] = useState(urlParams.has('instructor'));
  const [showMon, setShowMon] = useState(false);
  const [showEmg, setShowEmg] = useState(false);
  const [showObj, setShowObj] = useState(true);
  const [audioOn, setAudioOn] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [talkBack, setTalkBackRaw] = useState<boolean>(() => { try { return localStorage.getItem('gridops-talkback') !== '0'; } catch { return true; } });
  const setTalkBack = (v: boolean) => { setTalkBackRaw(v); try { localStorage.setItem('gridops-talkback', v ? '1' : '0'); } catch { /* ignore */ } };
  const [aiAvail, setAiAvail] = useState(false);
  const [aiOn, setAiOnRaw] = useState<boolean>(() => { try { return localStorage.getItem('gridops-ai') !== '0'; } catch { return true; } });
  const setAiOn = (v: boolean) => { setAiOnRaw(v); try { localStorage.setItem('gridops-ai', v ? '1' : '0'); } catch { /* ignore */ } };
  const aiOnRef = useRef(aiOn); aiOnRef.current = aiOn;
  useEffect(() => {
    if (!/^https?:/.test(location.protocol)) return;
    fetch('/.netlify/functions/interpret').then(r => r.ok ? r.json() : null).then(j => setAiAvail(!!j?.enabled)).catch(() => setAiAvail(false));
  }, []);
  const [pttActive, setPttActive] = useState(false);
  const [pttInterim, setPttInterim] = useState('');
  const [pttError, setPttError] = useState<string | null>(null);
  const pttRef = useRef<PttSession | null>(null);
  const pttSupported = useMemo(() => speechRecognitionSupported(), []);
  const [silenced, setSilenced] = useState(false);
  const [keyed, setKeyed] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [swPrefill, setSwPrefillState] = useState<Prefill>(null);
  const prefillRef = useRef<Prefill>(null);
  const [saved, setSaved] = useState<{ autosave?: number; manual?: number }>({});
  const [pendingWins, setPendingWins] = useState<{ v: View; label: string; feat: string }[]>([]);
  const mapApi = useRef<{ flyTo(p: LatLng, z?: number): void } | null>(null);
  const player = useRef(new RadioPlayer());
  const seen = useRef({ radio: 0, log: 0, alarmCount: 0, lastTone: 0 });

  const isMaster = role === 'master';
  // Voice crew (ElevenLabs client tools) acts on the master window's engine only.
  useEffect(() => { (window as any).__gridCrewEngine = isMaster ? e : null; return () => { (window as any).__gridCrewEngine = null; }; }, [e, isMaster]);
  const mapVisible = view === 'gis' || (view === 'all' && tab === 'gis' && (!narrow || mon === 'gis'));
  const mapVisRef = useRef(mapVisible); mapVisRef.current = mapVisible;
  const fieldLink = useFieldLink(e, role === 'master');
  const ce = useMemo(() => (role === 'replica' ? remoteEngine(e, post) : e), [e, role]); // eslint-disable-line react-hooks/exhaustive-deps

  const flash = (text: string, level: 'info' | 'warn' | 'alarm' | 'good' = 'info') => setToasts(t => [...t, { id: Date.now() + Math.random(), text, level, t: eRef.current.hhmm(), born: Date.now() }].slice(-5));
  const tourApi: TourApi = {
    engine: () => eRef.current,
    setEngine: ne => setE(ne),
    setTab: t => { setTabRaw(t); setMon(t); },
    fly: (p, z) => mapApi.current?.flyTo(p, z),
    select: sl => setSelLocal(sl),
    aar: on => setShowAar(on),
    scen: on => setShowScen(on),
    alarm: () => { if (!CAPTURE) { unlockAudio(); alarmTone(1); } },
  };

  const start = (id: string, seed: number, emg?: number) => {
    if (LOCKED_SCENARIOS.has(id)) { flash('That scenario needs the instructor password', 'warn'); return; }
    if (roleRef.current === 'replica') { post({ type: 'start', from: WIN_ID, id, seed, emg }); setShowScen(false); return; }
    const ne = Engine.create(id, seed); applyRoster(ne); if (emg && emg > 0) ne.scheduleDrill(emg);
    setE(ne); setShowScen(false); setShowAar(false); if (viewRef.current === 'all') setTabRaw('gis');
  };
  // Course drills open the sim with ?scen=<id>
  useEffect(() => {
    const id = urlParams.get('scen');
    if (id && SCENARIOS[id] && !LOCKED_SCENARIOS.has(id) && !TOUR) start(id, 1000 + Math.floor(Math.random() * 9000));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const startField = async (pw: string, seed: number) => {
    if (roleRef.current === 'replica') throw new Error('Open the field session from the main console window.');
    const be = getBackend();
    const code = newCode();
    await be.createSession(code, pw.trim());
    const ne = Engine.create('Z', seed); applyRoster(ne);
    fieldInit(ne, code, be.kind);
    ne.setSpeed(1);
    setE(ne); setShowScen(false); setShowAar(false);
    if (viewRef.current === 'all') setTabRaw('gis');
  };
  const startExercise = (def: ExerciseDef) => {
    if (roleRef.current === 'replica') { flash('Start exercises from the main console window', 'warn'); return; }
    const ne = Engine.create('X', 1000 + Math.floor(Math.random() * 9000), { exercise: def }); applyRoster(ne);
    setE(ne); setShowScen(false); setShowInstr(false); setShowAar(false);
    if (viewRef.current === 'all') setTabRaw('sw');
  };
  const loadInto = (state: any) => {
    if (roleRef.current === 'replica') { post({ type: 'load', from: WIN_ID, state }); return; }
    const ne = new Engine(state); ne.s.paused = false; setE(ne);
  };
  const resume = async (key: string) => { const v = await loadState(key); if (v) { loadInto(v.state); setShowScen(false); flash(`Session restored (${key})`, 'good'); } };

  function becomeMaster() {
    if (roleRef.current === 'master') return;
    if (gotState.current) {
      // Main console was closed: continue the same simulation from the last state we mirrored.
      const ne = new Engine(eRef.current.s);
      setE(ne);
      flash('Main console closed — this window took over the simulation', 'warn');
    } else {
      applyRoster(eRef.current);
    }
    roleRef.current = 'master';
    setRole('master');
  }

  function broadcast() {
    if (roleRef.current !== 'master' || !chan) return;
    const en = eRef.current;
    post({ type: 'state', from: WIN_ID, gen: 0, s: en.s, readings: en.readings, devKw: en.devKw });
  }

  // ── Leader election ────────────────────────────────────────
  useEffect(() => {
    if (!chan) { applyRoster(eRef.current); return; }
    if (HAS_LOCKS) {
      let release: (() => void) | null = null;
      let alive = true;
      locksApi.query().then((q: any) => {
        const held = (q.held ?? []).some((l: any) => l.name === LOCK);
        if (held && alive && roleRef.current === 'pending') { roleRef.current = 'replica'; setRole('replica'); }
      }).catch(() => undefined);
      // Waits (without timers) until no other window holds the lock — i.e. the main console is closed.
      locksApi.request(LOCK, () => new Promise<void>(res => { release = res; if (alive) becomeMaster(); else res(); })).catch(() => undefined);
      return () => { alive = false; release?.(); };
    }
    // Fallback (no Web Locks): generous timers.
    const t = setTimeout(() => { if (roleRef.current === 'pending') becomeMaster(); }, 2000);
    return () => clearTimeout(t);
  }, [chan]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Link: message handling ─────────────────────────────────
  useEffect(() => {
    if (!chan) return;
    const handle = (ev: MessageEvent<Msg>) => {
      const m = ev.data;
      const me = roleRef.current;
      switch (m.type) {
        case 'state': {
          if (m.from === WIN_ID || me === 'master') {
            if (me === 'master' && !HAS_LOCKS && m.from < WIN_ID) { roleRef.current = 'replica'; setRole('replica'); eRef.current.syncFrom(m.s, m.readings, m.devKw); }
            return;
          }
          lastHeard.current = Date.now();
          eRef.current.syncFrom(m.s, m.readings, m.devKw);
          gotState.current = true;
          if (me === 'pending') { roleRef.current = 'replica'; setRole('replica'); }
          setVer(v => v + 1);
          break;
        }
        case 'hello': {
          if (m.from === WIN_ID) return;
          const isNew = !peers.current.has(m.from);
          peers.current.set(m.from, { view: m.view, master: m.master, t: Date.now() });
          if (me === 'master' && isNew) broadcast();
          break;
        }
        case 'act': {
          if (me !== 'master') return;
          const fn = (eRef.current as any)[m.method];
          if (typeof fn !== 'function') return;
          let r: any;
          try { r = fn.apply(eRef.current, m.args); } catch (err) { r = String(err); }
          const text = typeof r === 'string' ? r : r && r.ok === false ? r.reason : null;
          if (text) post({ type: 'result', to: m.from, text });
          broadcast(); setVer(v => v + 1);
          break;
        }
        case 'bye': peers.current.delete(m.from); setPeerCount(peers.current.size); break;
        case 'result': if (m.to === WIN_ID) flash(m.text, 'warn'); break;
        case 'sel': {
          if (m.from === WIN_ID) return;
          setSelLocal(m.sel);
          if (m.sel && mapVisRef.current) { const p = selPos(eRef.current, m.sel); if (p) mapApi.current?.flyTo(p); }
          break;
        }
        case 'goto': {
          if (m.to !== WIN_ID) return;
          if (viewRef.current === 'all') setTabRaw(m.tab); else setView(m.tab);
          if (m.prefill) { prefillRef.current = m.prefill; setSwPrefillState(m.prefill); }
          window.focus();
          break;
        }
        case 'start': if (me === 'master') start(m.id, m.seed, m.emg); break;
        case 'load': if (me === 'master') loadInto(m.state); break;
      }
    };
    chan.addEventListener('message', handle);
    post({ type: 'hello', from: WIN_ID, view: viewRef.current, master: false });
    const bye = () => post({ type: 'bye', from: WIN_ID });
    window.addEventListener('pagehide', bye);
    return () => { chan.removeEventListener('message', handle); window.removeEventListener('pagehide', bye); };
  }, [chan]); // eslint-disable-line react-hooks/exhaustive-deps

  // Heartbeat + peer list (+ timer takeover only when Web Locks are unavailable)
  useEffect(() => {
    if (!chan) return;
    const hb = setInterval(() => {
      post({ type: 'hello', from: WIN_ID, view: viewRef.current, master: roleRef.current === 'master' });
      const now = Date.now();
      for (const [id, p] of peers.current) if (now - p.t > 65000) peers.current.delete(id); // background windows may only beat once a minute
      setPeerCount(peers.current.size);
      if (!HAS_LOCKS && roleRef.current === 'replica' && gotState.current && now - lastHeard.current > 10000) becomeMaster();
    }, 1000);
    return () => clearInterval(hb);
  }, [chan]); // eslint-disable-line react-hooks/exhaustive-deps

  // Main console clock: worker-driven so it keeps full speed in the background.
  useEffect(() => {
    if (!isMaster) return;
    let last = performance.now(), lastRender = 0, lastBc = 0;
    return makeTicker(() => {
      const now = performance.now();
      eRef.current.tick(now - last); last = now;
      if (now - lastBc > 250) { lastBc = now; broadcast(); }
      if (now - lastRender > 240) { lastRender = now; setVer(v => v + 1); }
    });
  }, [isMaster]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reset watchers when the engine instance changes
  useEffect(() => {
    seen.current.radio = e.s.radio.at(-1)?.id ?? 0;
    seen.current.log = e.s.log.at(-1)?.id ?? 0;
    seen.current.alarmCount = e.s.alarms.length;
    player.current.stop();
    setSelLocal(null); setToasts([]);
  }, [e]);

  useEffect(() => { player.current.onKey = setKeyed; }, []);
  useEffect(() => { player.current.enabled = audioOn && voiceOn && isMaster; if (!voiceOn || !isMaster) player.current.stop(); }, [audioOn, voiceOn, isMaster]);

  // Per-render side effects: radio audio, alarm tones (main console only), toasts, AAR
  const s = e.s;
  useEffect(() => {
    const newMsgs = s.radio.filter(m => m.id > seen.current.radio);
    if (newMsgs.length) { seen.current.radio = newMsgs.at(-1)!.id; if (isMaster) player.current.push(newMsgs, s.paused ? 1 : s.speed); }
    if (s.alarms.length > seen.current.alarmCount) { seen.current.alarmCount = s.alarms.length; setSilenced(false); }
    const unack = s.alarms.filter(a => !a.acked && a.active && a.pri <= 2);
    if (isMaster && audioOn && !silenced && unack.length && Date.now() - seen.current.lastTone > 6000) { seen.current.lastTone = Date.now(); alarmTone(Math.min(...unack.map(a => a.pri))); }
    const newLog = s.log.filter(l => l.id > seen.current.log);
    if (newLog.length) {
      seen.current.log = newLog.at(-1)!.id;
      const add = newLog.filter(l => l.level !== 'info' && l.cat !== 'RADIO').slice(-4).map(l => ({ id: l.id, text: l.text, level: l.level, t: e.hhmm(l.t), born: Date.now() }));
      if (add.length && view !== 'wall') setToasts(t => [...t, ...add].slice(-5));
    }
    if (isMaster && s.scen.done && !s.scen.aarShown) { s.scen.aarShown = true; setShowAar(true); }
  });
  useEffect(() => { const id = setInterval(() => setToasts(t => t.filter(x => Date.now() - x.born < 7000)), 1000); return () => clearInterval(id); }, []);

  // Autosave every 30 s (main console only)
  useEffect(() => {
    const id = setInterval(() => { if (roleRef.current === 'master') saveState('autosave', eRef.current.s).catch(() => undefined); }, 30000);
    Promise.all([loadState('autosave'), loadState('manual')]).then(([a, m]) => setSaved({ autosave: a?.savedAt, manual: m?.savedAt })).catch(() => undefined);
    return () => clearInterval(id);
  }, []);

  // ── Context for panels ─────────────────────────────────────
  const peerShowing = (t: Tab) => {
    for (const [id, p] of peers.current) if (p.view === t) return id;
    for (const [id, p] of peers.current) if (p.view === 'all') return id;
    return null;
  };
  const setTab = (t: Tab) => {
    if (viewRef.current === 'all') { setTabRaw(t); setMon(t); return; }
    if (viewRef.current === t) return;
    const peer = peerShowing(t);
    if (peer) { post({ type: 'goto', to: peer, tab: t, prefill: prefillRef.current }); prefillRef.current = null; setSwPrefillState(null); return; }
    if (MAIN.includes(viewRef.current)) setView(t);
    else window.open(viewUrl(t), `gridops-${t}-${Date.now()}`, 'popup,width=1400,height=900');
  };
  // ── Push-to-talk ───────────────────────────────────────────
  const voiceReq = TOUR || (talkBack && pttSupported);
  const sendTx = async (text: string) => {
    let line = text;
    if (aiAvail && aiOnRef.current) {
      try {
        const r = await fetch('/.netlify/functions/interpret', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, context: eRef.current.aiContext() }), signal: AbortSignal.timeout(5000) });
        if (r.ok) { const j = await r.json(); if (typeof j.line === 'string' && j.line.trim()) line = j.line; }
      } catch { /* fall back to the built-in parser */ }
    }
    const eng = eRef.current;
    if (aiAvail && aiOnRef.current && roleRef.current === 'master') {
      // AI crew voice: the sim acts first (authoritative), the AI words the replies.
      const { err, lines } = eng.voiceTxHeld(line, line === text ? undefined : text);
      const unit = eng.s.radioCtx?.unit ?? null;
      try {
        const r = await fetch('/.netlify/functions/crew', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ said: text, line, engineLines: lines.map(l => ({ unit: l.unit, text: l.text })), engineError: err, context: { units: Object.keys(eng.s.trucks), ...eng.aiCrewContext(unit) } }), signal: AbortSignal.timeout(7000) });
        const j = r.ok ? await r.json() : null;
        if (j && Array.isArray(j.replies)) {
          const kind = lines[0]?.kind ?? 'routine';
          for (const x of j.replies) eng.crewSay(x.unit, x.text, kind);
          if (!j.replies.length) eng.emitHeld([]);
          if (err) flash(err, 'warn');
          setVer(v => v + 1);
          return;
        }
      } catch { /* fall through to built-in replies */ }
      eng.emitHeld(lines);
      if (err) flash(err, 'warn');
      return;
    }
    const r: any = line === text ? (ceRef.current as any).voiceTx(text) : (ceRef.current as any).voiceTx(line, text);
    const msg = typeof r === 'string' ? r : r && r.ok === false ? r.reason : null;
    if (msg) flash(msg, 'warn');
  };
  const pttStart = () => {
    if (!pttSupported || pttRef.current) return;
    unlockAudio(); setPttError(null); setPttInterim('');
    keyChirp(); player.current.hold(true);
    const sess = new PttSession({
      onInterim: t => setPttInterim(t),
      onFinal: t => sendTx(t),
      onError: er => setPttError(er === 'not-allowed' || er === 'service-not-allowed' ? 'Microphone blocked — allow the mic for this site (padlock in the address bar), or use Type instead.' : `Voice input error: ${er}. Use Type instead.`),
      onEnd: () => { pttRef.current = null; setPttActive(false); player.current.hold(false); },
    });
    pttRef.current = sess; setPttActive(true); sess.start();
  };
  const pttStop = () => { pttRef.current?.stop(); };
  const ceRef = useRef(ce); ceRef.current = ce;
  const pttFns = useRef({ start: pttStart, stop: pttStop }); pttFns.current = { start: pttStart, stop: pttStop };
  useEffect(() => {
    if (!talkBack || !pttSupported) return;
    const inField = (t: EventTarget | null) => { const el = t as HTMLElement | null; return !!el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable); };
    const dn = (ev: KeyboardEvent) => { if (ev.code === 'Space' && !ev.repeat && !inField(ev.target)) { ev.preventDefault(); pttFns.current.start(); } };
    const up = (ev: KeyboardEvent) => { if (ev.code === 'Space' && pttRef.current) { ev.preventDefault(); pttFns.current.stop(); } };
    window.addEventListener('keydown', dn); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up); };
  }, [talkBack, pttSupported]);
  // Engine voice-radio mode follows the setting (main console owns the engine state).
  useEffect(() => { if (isMaster && e.s.voiceRadio !== voiceReq) e.setVoiceRadio(voiceReq); });
  useEffect(() => { if (!isMaster && ce.s.voiceRadio !== voiceReq) (ce as any).setVoiceRadio(voiceReq); }, [voiceReq, isMaster, e.s.voiceRadio]); // eslint-disable-line react-hooks/exhaustive-deps

  const ctx: Ctx = {
    e: ce, sel,
    setSel: (x: Sel) => { setSelLocal(x); post({ type: 'sel', from: WIN_ID, sel: x }); },
    openSbo: r => setSbo(r),
    flyTo: (p, z) => { if (!mapVisRef.current) return; mapApi.current?.flyTo(p, z); },
    setTab,
    swPrefill,
    setSwPrefill: (p: Prefill) => { prefillRef.current = p; setSwPrefillState(p); },
    flash,
    voiceReq,
    fieldLink,
    ptt: { supported: pttSupported, active: pttActive, interim: pttInterim, error: pttError, start: pttStart, stop: pttStop, send: sendTx },
  };

  // ── Monitor launcher ───────────────────────────────────────
  const openWin = (v: View, feat = 'popup,width=1400,height=900') => window.open(viewUrl(v), `gridops-${v}-${Date.now()}`, feat);
  const spread = async () => {
    const w = window as any;
    if (!('getScreenDetails' in w)) { flash('This browser cannot place windows on screens automatically — use Chrome or Edge, or open windows and drag them.', 'warn'); return; }
    let sd: any;
    try { sd = await w.getScreenDetails(); } catch { flash('Window placement permission denied — open windows from the list and drag them to each screen.', 'warn'); return; }
    const others: any[] = sd.screens.filter((x: any) => x !== sd.currentScreen);
    if (!others.length) { flash('Only one screen detected. Connect and extend a second display first.', 'warn'); return; }
    // Largest screen (TV / projector) gets the status wall when there is room for one.
    others.sort((a, b) => b.width * b.height - a.width * a.height);
    let plan: View[];
    if (others.length === 1) plan = ['gis'];
    else if (others.length === 2) plan = ['wall', 'gis'];
    else if (others.length === 3) plan = ['wall', 'gis', 'scada'];
    else plan = ['wall', 'gis', 'scada', 'ops'];
    const queue = plan.map((v, i) => {
      const sc = others[i];
      return { v, label: `${VIEWS.find(x => x[0] === v)![1]} → ${sc.label || `screen ${i + 2}`}`, feat: `popup,left=${sc.availLeft},top=${sc.availTop},width=${sc.availWidth},height=${sc.availHeight}` };
    });
    setView('all'); setTabRaw(plan.includes('scada') ? 'sw' : 'scada');
    const left: typeof queue = [];
    for (const q of queue) { const win = openWin(q.v, q.feat); if (!win) left.push(q); }
    setPendingWins(left);
    if (left.length) flash('Browser allowed only one new window per click — use “Open next” for the rest.', 'warn');
    else setShowMon(false);
  };

  // ── Header data ────────────────────────────────────────────
  const out = e.customersOut();
  const served = e.T.totalCustomers - out;
  const openInc = e.openIncidents().filter(i => i.status !== 'Restored').length;
  const unackAl = s.alarms.filter(a => !a.acked).length;
  const pendReq = s.requests.filter(r => r.status === 'Pending').length;
  const txAlert = s.alarms.some(a => !a.acked && /^(tx|dir:|backfeed)/.test(a.key));
  const rel = e.reliability();
  const d = e.clock();
  const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'], mons = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const objs = useMemo(() => e.scen.objectives, [e, s.scenario]); // eslint-disable-line react-hooks/exhaustive-deps

  const emgActive = (s.scen.flags.emT !== undefined && s.scen.flags.confT === undefined) || (!!s.scen.flags.cdUnit && !s.scen.flags.cdDone);
  const compact = view === 'all' && (narrow || layoutPref === 'phone');
  const isPhone = compact && layoutPref !== 'full' && (phone || layoutPref === 'phone');
  const toggleLayout = () => { setLayoutPref(isPhone ? 'full' : 'phone'); setPhoneMenu(false); };
  const wsCls = view === 'all' ? `ws ${compact ? 'compact' : ''} ${isPhone ? 'phone' : ''} ${focus && !narrow ? 'focus' : ''}` : `ws single v-${view}`;
  const showMain = view === 'all' || MAIN.includes(view);
  const curTab: Tab = MAIN.includes(view) ? view as Tab : tab;
  const pickTab = (t: Tab) => (view === 'all' ? (setTabRaw(t), setMon(t)) : setView(t));

  const radio = <RadioPanel keyed={keyed} voiceOn={voiceOn} setVoiceOn={setVoiceOn} audioOn={audioOn && isMaster} talkBack={talkBack} setTalkBack={setTalkBack} aiAvail={aiAvail} aiOn={aiOn} setAiOn={setAiOn} />;
  const alarms = <AlarmPanel silenced={silenced} setSilenced={setSilenced} />;
  const waiting = role === 'pending' || (role === 'replica' && !gotState.current);

  return (
    <EngineCtx.Provider value={ctx}>
      <div className={wsCls}>
        {isPhone && (
          <div className="topbar ptop">
            <button className="btn pscen" onClick={() => setShowScen(true)}><span className="badge cyan">{e.scen.id}</span></button>
            <div className="clock">{e.hhmmss().slice(0, 5)}</div>
            <button className={`btn ${s.paused ? 'on' : ''}`} onClick={() => { ce.setPaused(!s.paused); setVer(v => v + 1); }}>{s.paused ? '▶' : '❚❚'}</button>
            <button className="btn" disabled={!!s.field?.code} onClick={() => { const nx = s.speed === 1 ? 5 : s.speed === 5 ? 10 : 1; ce.setSpeed(nx); setVer(v => v + 1); }}>{s.speed}×</button>
            <div className="stat"><span className="k">Out</span><span className={`v ${out ? 'c-red' : 'c-green'}`}>{out.toLocaleString()}</span></div>
            <span style={{ flex: 1 }} />
            {pttSupported && <button className="btn" title={talkBack ? 'Voice mode: say orders on the radio. Tap for buttons.' : 'Tap mode: buttons give orders. Tap for voice.'} onClick={() => { setTalkBack(!talkBack); flash(talkBack ? 'Tap mode: Dispatch, Recall and switching buttons are back' : 'Voice mode: hold TALK and say the order', 'good'); }}>{talkBack ? '🎙' : '👆'}</button>}
            {isMaster && !audioOn && <button className="btn pri" onClick={() => { unlockAudio(); setAudioOn(true); }}>🔊</button>}
            <button className={`btn ${phoneMenu ? 'on' : ''}`} onClick={() => setPhoneMenu(!phoneMenu)}>☰</button>
          </div>
        )}
        {isPhone && phoneMenu && (
          <div className="pmenu" onClick={() => setPhoneMenu(false)}>
            <div className="pmenu-sheet" onClick={ev => ev.stopPropagation()}>
              <div className="pm-title">{e.scen.name}</div>
              <div className="pm-stats">
                <span>Served <b className="c-green">{served.toLocaleString()}</b></span><span>Out <b className={out ? 'c-red' : ''}>{out}</b></span>
                <span>Incidents <b className={openInc ? 'c-amber' : ''}>{openInc}</b></span><span>Alarms <b className={unackAl ? 'c-red' : ''}>{unackAl}</b></span>
                <span>SAIDI <b>{rel.saidi.toFixed(2)}</b></span><span className={`weather ${s.weather.level}`}>{s.weather.text}</span>
              </div>
              {objs.length > 0 && <div className="pm-obj">{objs.map(o => { const st = s.scen.obj[o.id]; return <div key={o.id}><span className={st?.status === 'pass' ? 'c-green' : st?.status === 'fail' ? 'c-red' : 'dim'}>{st?.status === 'pass' ? '✔' : st?.status === 'fail' ? '✖' : '○'}</span> {o.text}</div>; })}</div>}
              <div className="pm-grid">
                <button className="btn" onClick={() => { setShowScen(true); setPhoneMenu(false); }}>Scenarios</button>
                <button className="btn" onClick={() => { setMon('scada'); setTabRaw('scada'); setPhoneMenu(false); }}>SCADA</button>
                <button className="btn" onClick={() => { setMon('tx'); setTabRaw('tx'); setPhoneMenu(false); }}>Texas Ops</button>
                <button className="btn" onClick={() => saveState('manual', s).then(() => { setSaved(x => ({ ...x, manual: Date.now() })); flash('Saved on this phone', 'good'); setPhoneMenu(false); })}>Save</button>
                <button className="btn" onClick={() => { setShowAar(true); setPhoneMenu(false); }}>After-action</button>
                <button className={`btn ${audioOn ? 'on' : ''}`} onClick={() => { if (audioOn) { setAudioOn(false); player.current.stop(); } else { unlockAudio(); setAudioOn(true); } }}>{audioOn ? 'Audio on' : 'Audio off'}</button>
                <button className="btn" onClick={toggleTheme}>{theme === 'dark' ? '☀ Light' : '☾ Dark'}</button>
                <button className={`btn ${s.autoAssist ? 'on' : ''}`} onClick={() => { ce.setAutoAssist(!s.autoAssist); setVer(v => v + 1); }}>Auto-assist {s.autoAssist ? 'on' : 'off'}</button>
                {pttSupported && <button className={`btn ${!talkBack ? 'on' : ''}`} onClick={() => { setTalkBack(!talkBack); setPhoneMenu(false); }}>{talkBack ? '👆 Tap mode' : '🎙 Voice mode'}</button>}
                <button className="btn" onClick={toggleLayout}>🖥 Full layout</button>
                <button className={`btn ${layoutPref === 'auto' ? 'on' : ''}`} onClick={() => { setLayoutPref('auto'); setPhoneMenu(false); }}>Auto layout</button>
                <a className="btn" href="/learn">📘 Course</a>
                <button className="btn danger" style={{ gridColumn: '1 / -1' }} onClick={() => { setShowEmg(true); setPhoneMenu(false); }}>⚠ Emergency tools</button>
              </div>
            </div>
          </div>
        )}
        <div className="topbar" style={isPhone ? { display: 'none' } : undefined}>
          <div className="brand"><div className="mark">SME</div><div><div className="n1">SPARKS MUNICIPAL ELECTRIC</div><div className="n2">GRID OPS · DISTRIBUTION CONTROL</div></div></div>
          <div className="tb-sep" />
          <button className="btn" onClick={() => setShowScen(true)} title="Scenarios"><span className="badge cyan">{e.scen.id}</span> {e.scen.name}</button>
          <div className="tb-sep" />
          <div><div className="clock">{e.hhmmss()}</div></div>
          <div className="clockdate">{days[d.getDay()]} {String(d.getDate()).padStart(2, '0')} {mons[d.getMonth()]}<br />{d.getFullYear()} CDT</div>
          <div className="speed">
            <button data-tut="pause" className={`btn ${s.paused ? 'on' : ''}`} onClick={() => { ce.setPaused(!s.paused); setVer(v => v + 1); }}>{s.paused ? '▶' : '❚❚'}</button>
            {[1, 5, 10].map(x => <button key={x} disabled={!!s.field?.code && x > 1} title={s.field?.code && x > 1 ? 'Field session runs in real time' : undefined} className={`btn ${!s.paused && s.speed === x ? 'on' : ''}`} onClick={() => { ce.setSpeed(x); setVer(v => v + 1); }}>{x}×</button>)}
          </div>
          <div className="tb-sep" />
          <div className="stat"><span className="k">Served</span><span className="v c-green">{served.toLocaleString()}</span></div>
          <div className="stat"><span className="k">Out</span><span className={`v ${out ? 'c-red' : ''}`}>{out.toLocaleString()}</span></div>
          <div className="stat"><span className="k">Incidents</span><span className={`v ${openInc ? 'c-amber' : ''}`}>{openInc}</span></div>
          <div className="stat"><span className="k">Alarms</span><span className={`v ${unackAl ? 'c-red' : ''}`}>{unackAl}</span></div>
          <div className="stat" title="Exercise SAIDI (customer-minutes ÷ customers served)"><span className="k">SAIDI</span><span className="v">{rel.saidi.toFixed(2)}</span></div>
          <div className="stat" title="Exercise MAIFI (momentary interruptions ÷ customers served)"><span className="k">MAIFI</span><span className="v">{rel.maifi.toFixed(3)}</span></div>
          <div className="tb-sep" />
          <div className={`weather ${s.weather.level}`}>{s.weather.text}</div>
          <span style={{ flex: 1 }} />
          <span className={`linkpill ${isMaster ? 'main' : role === 'replica' ? 'rep' : ''}`} title={isMaster ? 'This window runs the simulation; other windows mirror it' : 'Mirroring the main console — your actions are sent to it'}>
            {role === 'pending' ? 'CONNECTING…' : isMaster ? `MAIN${peerCount ? ` · ${peerCount} LINKED` : ''}` : 'LINKED'}
          </span>
          {pttSupported && <button className={`btn ${talkBack ? 'on' : ''}`} title={talkBack ? 'Voice mode: orders are given by talking on the radio. Click for buttons.' : 'Tap mode: Dispatch, Recall and switching are buttons. Click for voice.'} onClick={() => setTalkBack(!talkBack)}>{talkBack ? '🎙 Voice' : '👆 Tap'}</button>}
          <label className="aa" title="Desk dispatcher handles routine dispatch / refuse approvals">
            <input type="checkbox" checked={s.autoAssist} onChange={ev => { ce.setAutoAssist(ev.target.checked); setVer(v => v + 1); }} /> Auto-assist
          </label>
          {isMaster && (!audioOn ? <button data-tut="audio" className="btn pri audio-cta" onClick={() => { unlockAudio(); setAudioOn(true); }}>Enable audio</button>
            : <button className="btn on" onClick={() => { setAudioOn(false); player.current.stop(); }}>Audio on</button>)}
          <button className="btn" onClick={() => saveState('manual', s).then(() => { setSaved(x => ({ ...x, manual: Date.now() })); flash('Session saved to this browser (IndexedDB)', 'good'); })}>Save</button>
          {view === 'all' && !narrow && <button data-tut="focus" className={`btn ${focus ? 'on' : ''}`} onClick={() => setFocus(!focus)}>{focus ? 'All panels' : 'Map focus'}</button>}
          <button className={`btn danger ${emgActive ? 'emg-live' : ''}`} onClick={() => setShowEmg(!showEmg)} title="Emergency tools: emergency traffic, 911, crew-down drill">⚠ EMERGENCY</button>
          <button className={`btn ${showMon ? 'on' : ''}`} onClick={() => setShowMon(!showMon)}>Monitors</button>
          <button className="btn" title={theme === 'dark' ? 'Light mode (projectors / bright rooms)' : 'Dark mode (monitors)'} onClick={toggleTheme}>{theme === 'dark' ? '☀' : '☾'}</button>
          <button className="btn" title="Full screen this window" onClick={() => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => undefined); }}>⛶</button>
          <button className="btn" onClick={() => setShowAar(true)}>AAR</button>
          {!TOUR && <a className="btn" href="/learn" title="Lessons, knowledge checks and drills">Course</a>}
          {view === 'all' && <button className="btn" title={layoutPref === 'auto' ? 'Switch to the phone layout (Auto picks by screen width)' : 'Switch to the phone layout'} onClick={toggleLayout}>📱</button>}
          {view === 'all' && layoutPref !== 'auto' && <button className="btn" title="Go back to picking the layout by screen width" onClick={() => setLayoutPref('auto')}>Auto</button>}
        </div>

        {isPhone && (
          <nav className="ptabs">
            {([['gis', '🗺', 'Map'], ['oms', '📞', 'Calls'], ['radio', '📻', 'Radio'], ['sw', '🔀', 'Switch'], ['crew', '🚚', 'Crews'], ['alarms', '🔔', 'Alarms']] as [Mon, string, string][]).map(([k, ic, label]) => {
              const badge = k === 'oms' ? openInc : k === 'radio' ? pendReq : k === 'alarms' ? unackAl : k === 'sw' ? s.requests.filter(r => r.status === 'Pending' && (r.type === 'clearance' || r.type === 'release')).length : 0;
              const on = mon === k || (k === 'gis' && (mon === 'scada' || mon === 'tx'));
              return <button key={k} className={on ? 'on' : ''} onClick={() => { setMon(k); if (k === 'gis' || k === 'sw') setTabRaw(k); }}>
                <span className="ic">{ic}</span><span className="lb">{label}</span>{badge ? <span className="pb">{badge}</span> : null}
              </button>;
            })}
          </nav>
        )}
        {compact && !isPhone && (
          <div className="monbar">
            {([['gis', 'Map'], ['scada', 'SCADA'], ['tx', 'Texas Ops'], ['trn', 'Transmission'], ['sw', 'Switching'], ['oms', 'OMS'], ['radio', 'Radio'], ['crew', 'Units'], ['alarms', 'Alarms']] as [Mon, string][]).map(([k, label]) => {
              const badge = k === 'oms' ? openInc : k === 'radio' ? pendReq : k === 'alarms' ? unackAl : k === 'sw' ? s.requests.filter(r => r.status === 'Pending' && (r.type === 'clearance' || r.type === 'release')).length : 0;
              return <button key={k} className={`btn ${mon === k ? 'on' : ''}`} onClick={() => { setMon(k); if (MAIN.includes(k)) setTabRaw(k as Tab); }}>{label}{badge ? <span className={`badge ${k === 'alarms' || k === 'radio' ? 'red' : 'amber'}`} style={{ marginLeft: 4 }}>{badge}</span> : null}</button>;
            })}
          </div>
        )}

        {showMain && (
          <div className="panel mainpane" style={compact && !MAIN.includes(mon) ? { display: 'none' } : undefined}>
            <div className="ph">
              <div className="tabs">
                <button className={`tab ${curTab === 'gis' ? 'on' : ''}`} onClick={() => pickTab('gis')}>M1 · GIS / System map</button>
                <button className={`tab ${curTab === 'scada' ? 'on' : ''}`} onClick={() => pickTab('scada')}>M2 · SCADA{s.alarms.some(a => !a.acked && a.pri === 1) ? <span className="badge red">!</span> : null}</button>
                {!TOUR && <button className={`tab ${curTab === 'tx' ? 'on' : ''}`} onClick={() => pickTab('tx')}>Texas Ops</button>}
                {!TOUR && <button className={`tab ${curTab === 'trn' ? 'on' : ''}`} onClick={() => pickTab('trn')}>Transmission{txAlert ? <span className="badge red">!</span> : null}</button>}
                <button className={`tab ${curTab === 'sw' ? 'on' : ''}`} onClick={() => pickTab('sw')}>Switching &amp; clearances{s.requests.some(r => r.status === 'Pending' && (r.type === 'clearance' || r.type === 'release')) ? <span className="badge amber">!</span> : null}</button>
              </div>
              <span className="sp" />
              <span className="mono dim" style={{ fontSize: 10 }}>SEED {s.seed} · {e.T.totalCustomers.toLocaleString()} CUST · 6 FEEDERS · 3 SUBS</span>
            </div>
            <div className="pb" style={{ position: 'relative', overflow: 'hidden' }}>
              <GisMap visible={mapVisible} apiRef={mapApi} />
              {curTab === 'scada' && <div style={{ position: 'absolute', inset: 0 }}><ScadaView /></div>}
              {curTab === 'sw' && <div style={{ position: 'absolute', inset: 0 }}><SwitchingView /></div>}
              {curTab === 'tx' && <div style={{ position: 'absolute', inset: 0 }}><TexasOpsView /></div>}
              {curTab === 'trn' && <TransmissionView />}
              {curTab !== 'sw' && curTab !== 'trn' && <Inspector />}
              {curTab !== 'trn' && !TOUR && <DoHotlineBanner />}
              {curTab === 'gis' && (
                <div className="objbar">
                  <div className="h"><span>Scenario {e.scen.id} objectives</span><a style={{ cursor: 'pointer', color: 'var(--cyan)' }} onClick={() => setShowObj(!showObj)}>{showObj ? 'hide' : 'show'}</a></div>
                  {showObj && objs.map(o => { const st = s.scen.obj[o.id]; return <div key={o.id} className="obj"><span className={st?.status === 'pass' ? 'c-green' : st?.status === 'fail' ? 'c-red' : 'dim'}>{st?.status === 'pass' ? '✔' : st?.status === 'fail' ? '✖' : '○'}</span><span style={{ color: st?.status === 'pending' ? undefined : 'var(--dim)' }}>{o.text}</span></div>; })}
                </div>
              )}
              {s.scenario === 'T' && curTab !== 'sw' && <TutorialCoach />}
              {s.scenario === 'T' && <TutorialWarn />}
              <div className="toasts">
                {toasts.map(t => <div key={t.id} className={`toast ${t.level}`}><span className="tt">{t.t}</span>{t.text}</div>)}
              </div>
            </div>
          </div>
        )}

        {view === 'all' && !compact && (
          <>
            <div className="rightcol"><OmsPanel />{radio}</div>
            <div className="bottomrow"><CrewBoard />{alarms}</div>
          </>
        )}
        {compact && (
          <>
            {mon === 'oms' && <div className="monwrap"><OmsPanel /></div>}
            {mon === 'radio' && <div className="monwrap">{radio}</div>}
            {mon === 'crew' && <div className="monwrap"><CrewBoard /></div>}
            {mon === 'alarms' && <div className="monwrap">{alarms}</div>}
          </>
        )}
        {view === 'wall' && <div className="monwrap"><StatusWall /></div>}
        {view === 'ops' && <div className="opsgrid"><OmsPanel />{radio}<CrewBoard />{alarms}</div>}
        {view === 'oms' && <div className="monwrap"><OmsPanel /></div>}
        {view === 'radio' && <div className="monwrap">{radio}</div>}
        {view === 'crew' && <div className="monwrap"><CrewBoard /></div>}
        {view === 'rel' && <div className="monwrap"><CrewBoard initial="rel" /></div>}
        {view === 'alarms' && <div className="monwrap">{alarms}</div>}
        {(() => {
          const clr = s.requests.filter(r => r.status === 'Pending' && (r.type === 'clearance' || r.type === 'release'));
          const swShown = view === 'sw' || (view === 'all' && curTab === 'sw' && (!compact || mon === 'sw'));
          if (!clr.length || swShown) return null;
          const r = clr[0];
          return <button className="clrbanner" onClick={() => setTab('sw')}>
            <b>{r.type === 'clearance' ? '🔒 CLEARANCE REQUEST' : '🔓 CLEARANCE RELEASE'}</b>
            <span>Truck {r.truck}{clr.length > 1 ? ` · +${clr.length - 1} more` : ''}</span>
            <span className="go">Review ›</span>
          </button>;
        })()}
        {isPhone && !['gis', 'scada', 'tx', 'oms'].includes(mon) && sel && <div className="pinsp"><Inspector /></div>}
        {(!showMain || (isPhone && !MAIN.includes(mon))) && toasts.length > 0 && <div className="toasts fixed">{toasts.map(t => <div key={t.id} className={`toast ${t.level}`}><span className="tt">{t.t}</span>{t.text}</div>)}</div>}

        {showEmg && (
          <div className="monmenu emgmenu">
            <div className="sec-t" style={{ marginTop: 0 }}>Emergency</div>
            <div className="monbtns" style={{ gridTemplateColumns: '1fr' }}>
              <button className="btn danger" onClick={() => { const r = (ce as any).declareEmergency(); if (typeof r === 'string') flash(r, 'warn'); setShowEmg(false); }}>Declare emergency traffic (clear the channel)</button>
              <button className="btn danger" onClick={() => { (ce as any).notify911(); flash('911 called — EMS requested', 'alarm'); setShowEmg(false); }}>☎ Call 911 / EMS</button>
              {s.scen.flags.emT !== undefined && s.scen.flags.confT === undefined && <button className="btn warn" onClick={() => { (ce as any).confirmDead(); setShowEmg(false); }}>Tell crew the line is dead &amp; locked out</button>}
              <button className="btn" onClick={() => { const r = (ce as any).crewDownDrill(); if (typeof r === 'string') flash(r, 'warn'); setShowEmg(false); }}>Training: crew member hurt (drill)</button>
            </div>
            <div className="dim" style={{ fontSize: 10.5, marginTop: 6, lineHeight: 1.45 }}>The drill makes a working crew call a mayday in any scenario. Respond: emergency traffic, 911, send a second unit.</div>
          </div>
        )}

        {showMon && (
          <div className="monmenu">
            <div className="sec-t" style={{ marginTop: 0 }}>This window shows</div>
            <select value={view} onChange={ev => setView(ev.target.value as View)} style={{ width: '100%' }}>
              {VIEWS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <div className="sec-t">Open a linked window</div>
            {!chan ? <div className="warnbox">This browser blocks window linking here. Open GRID OPS from the Netlify link, or with Chrome/Edge.</div> : (
              <div className="monbtns">
                {VIEWS.map(([v, l]) => <button key={v} className="btn" onClick={() => openWin(v)}>{l}</button>)}
              </div>
            )}
            {chan && <>
              <div className="sec-t">Auto-arrange</div>
              <button className="btn pri" style={{ width: '100%' }} onClick={spread}>Spread across all screens</button>
              {pendingWins.length > 0 && (
                <button className="btn warn" style={{ width: '100%', marginTop: 4 }} onClick={() => { const [q, ...rest] = pendingWins; if (openWin(q.v, q.feat)) setPendingWins(rest); }}>Open next: {pendingWins[0].label}</button>
              )}
              <div className="dim" style={{ fontSize: 10.5, marginTop: 6, lineHeight: 1.45 }}>
                This window stays the full console. Largest extra screen gets the status wall; then map, SCADA, Ops desk.<br />Press ⛶ in each window for full screen, ☀ for light mode on a projector.
              </div>
            </>}
            <div className="sec-t">Linked windows</div>
            <div style={{ fontSize: 11 }}>
              <div><span className="mono">{isMaster ? 'MAIN' : 'LINKED'}</span> · this window · {VIEWS.find(x => x[0] === view)![1]}</div>
              {[...peers.current.entries()].map(([id, p]) => <div key={id} className="dim"><span className="mono">{p.master ? 'MAIN' : 'LINKED'}</span> · {VIEWS.find(x => x[0] === p.view)?.[1] ?? p.view}</div>)}
            </div>
          </div>
        )}
      </div>

      {waiting && <div className="modal-bg"><div className="mono" style={{ color: 'var(--cyan)', textAlign: 'center' }}>{role === 'pending' ? 'Connecting to GRID OPS console…' : 'Waiting for the main console…'}<div className="dim" style={{ fontSize: 11, marginTop: 6 }}>If the main window is minimized this can take a few seconds.</div></div></div>}
      {sbo && <SboModal req={sbo} onClose={() => setSbo(null)} />}
      {showScen && <ScenarioModal current={e.scen.id} onStart={start} onClose={() => setShowScen(false)} saved={saved} onResume={() => resume('autosave')} onLoadManual={() => resume('manual')} onInstructor={() => { setShowScen(false); setShowInstr(true); }} onStartExercise={startExercise} onStartField={startField} />}
      {showInstr && <InstructorModal onClose={() => setShowInstr(false)} onStartExercise={startExercise} />}
      {TOUR && isMaster && <Tour api={tourApi} />}
      {showAar && <AarModal onClose={() => setShowAar(false)} onNew={() => { setShowAar(false); setShowScen(true); }} />}
    </EngineCtx.Provider>
  );
}
