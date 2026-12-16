import { useEffect } from 'react';
import type { Engine } from '../sim/engine';
import type { DevEl } from '../sim/types';

// ElevenLabs voice agent "Line Crew 4". Mounted only on the signed-in operator console.
// The agent calls these client tools in the browser to read and change the live sim.
const AGENT_ID = 'agent_7601m9yda7mbfn1tszhrdgcwycrm';
const SCRIPT_SRC = 'https://unpkg.com/@elevenlabs/convai-widget-embed';
const UNIT = '4';

const eng = (): Engine | null => (window as any).__gridCrewEngine ?? null;
const NO_ENGINE = 'The game is not running in this window. Use the main console window.';

function norm(id: string) { return String(id ?? '').toUpperCase().replace(/\s+/g, '').replace(/^([A-Z]+)(\d)/, '$1-$2'); }

function findDev(e: Engine, raw: string): DevEl | null {
  const want = norm(raw);
  const ids = e.T.switchable;
  const hit = ids.find(id => id.toUpperCase() === want) ?? ids.find(id => id.toUpperCase().replace(/-/g, '') === want.replace(/-/g, ''));
  return hit ? (e.T.els[hit] as DevEl) : null;
}

function nearMatches(e: Engine, raw: string) {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (!digits) return [];
  return e.T.switchable.filter(id => id.includes(digits)).slice(0, 6);
}

function devLine(e: Engine, d: DevEl) {
  const st = e.s.dev[d.id];
  return `${d.id} (${d.type}${d.loc ? ` at ${d.loc}` : ''}): ${st.open ? 'OPEN' : 'CLOSED'}${d.normalOpen ? ', normally open' : ''}${st.lockout ? ', LOCKED OUT' : ''}${st.tags.length ? `, HOLD TAG ${st.tags.join(', ')}` : ''}${e.elEnergized(d.id) ? ', energized' : ', dead'}`;
}

function radio(e: Engine, text: string) {
  e.log('RADIO', 'info', `CREW ${UNIT}: ${text.slice(0, 280)}`);
  e.bump(); e.notify();
}

const tools = {
  get_grid_status: async () => {
    const e = eng(); if (!e) return NO_ENGINE;
    const abnormal = e.T.switchable.map(id => e.T.els[id] as DevEl)
      .filter(d => { const st = e.s.dev[d.id]; return st.open !== d.normalOpen || st.lockout || st.tags.length; })
      .slice(0, 25).map(d => devLine(e, d));
    const incidents = e.openIncidents().slice(0, 8).map(i => `${i.id}: ${i.status}, device ${i.predDev}, ${i.custOut} customers out${i.hazard ? ', HAZARD' : ''}`);
    const orders = Object.values(e.s.orders).filter(o => o.status === 'Active').map(o => `${o.id}: step ${o.cur + 1} ${o.steps[o.cur]?.action} ${o.steps[o.cur]?.dev}`);
    return [
      `Time ${e.hhmm()}. Customers out: ${e.customersOut()}.`,
      `Devices not in normal position, locked out, or tagged:\n${abnormal.join('\n') || 'none'}`,
      `Open incidents:\n${incidents.join('\n') || 'none'}`,
      `Active switching orders:\n${orders.join('\n') || 'none'}`,
    ].join('\n\n');
  },

  get_device: async ({ device_id }: { device_id: string }) => {
    const e = eng(); if (!e) return NO_ENGINE;
    const d = findDev(e, device_id);
    if (!d) { const m = nearMatches(e, device_id); return `No device "${device_id}".${m.length ? ` Did you mean: ${m.join(', ')}?` : ''}`; }
    return devLine(e, d);
  },

  operate_device: async ({ device_id, action }: { device_id: string; action: string }) => {
    const e = eng(); if (!e) return NO_ENGINE;
    const act = String(action ?? '').toLowerCase().trim();
    if (act !== 'open' && act !== 'close') return `Action must be "open" or "close".`;
    const d = findDev(e, device_id);
    if (!d) { const m = nearMatches(e, device_id); return `No device "${device_id}".${m.length ? ` Did you mean: ${m.join(', ')}?` : ''}`; }
    const r = e.devAction(d.id, act, { by: UNIT });
    e.bump(); e.notify();
    if (!r.ok) return `Could not ${act} ${d.id}: ${r.reason}`;
    return `Done. ${devLine(e, d)}. Customers out now: ${e.customersOut()}.`;
  },

  report_status: async ({ message }: { message: string }) => {
    const e = eng(); if (!e) return NO_ENGINE;
    if (!message) return 'No message given.';
    radio(e, message);
    return 'Logged on the operator radio log.';
  },
};

export function CrewVoice() {
  useEffect(() => {
    if (!document.querySelector(`script[src="${SCRIPT_SRC}"]`)) {
      const s = document.createElement('script');
      s.src = SCRIPT_SRC;
      s.async = true;
      s.type = 'text/javascript';
      document.body.appendChild(s);
    }
    const el = document.createElement('elevenlabs-convai');
    el.setAttribute('agent-id', AGENT_ID);
    const onCall = (ev: Event) => { (ev as CustomEvent).detail.config.clientTools = tools; };
    el.addEventListener('elevenlabs-convai:call', onCall);
    document.body.appendChild(el);
    return () => { el.removeEventListener('elevenlabs-convai:call', onCall); el.remove(); };
  }, []);
  return null;
}
