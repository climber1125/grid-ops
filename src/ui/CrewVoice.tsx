import { useEffect } from 'react';

// ElevenLabs voice agent "Line Crew 4". Mounted only on the signed-in operator console.
const AGENT_ID = 'agent_7601m9yda7mbfn1tszhrdgcwycrm';
const SCRIPT_SRC = 'https://unpkg.com/@elevenlabs/convai-widget-embed';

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
    document.body.appendChild(el);
    return () => { el.remove(); };
  }, []);
  return null;
}
