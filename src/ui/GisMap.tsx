// MONITOR 1 — GIS / System Map. Leaflet with a fully offline vector
// basemap (zones, roads, creek) plus an optional online OSM layer.
// Network styling is driven entirely by the engine's connectivity solve.
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useCtx, type Sel } from './ctx';
import { ROADS, ZONES, CREEK, localStreets } from '../sim/roads';
import { SUB_SPECS } from '../sim/topology';
import { YARD_AREAS, yardLL, JOB_POLES, ALL_POLES } from '../sim/texasYard';
import { TOUR, hideYard } from './demo';
import type { DevEl, LineEl, LatLng } from '../sim/types';
import type { Engine } from '../sim/engine';

const ZONE_FILL: Record<string, string> = { res: '#0f1722', com: '#161d2a', ind: '#1c1a15', campus: '#11202a', med: '#1d1624', park: '#0e1d17' };

interface Layers {
  lines: Map<string, L.Polyline>;
  devs: Map<string, L.CircleMarker>;
  xfmrs: Map<string, L.CircleMarker>;
  xfmrGroup: L.LayerGroup; devGroup: L.LayerGroup; fuseGroup: L.LayerGroup; lineGroup: L.LayerGroup;
  devLabels: L.LayerGroup; fuseLabels: L.LayerGroup; roadLabels: L.LayerGroup; zoneLabels: L.LayerGroup;
  tags: L.LayerGroup; trucks: Map<string, L.Marker>; truckGroup: L.LayerGroup; routes: Map<string, { tok: number; line: L.Polyline }>;
  calls: L.LayerGroup; incidents: L.LayerGroup; faults: L.LayerGroup; crit: Map<string, L.Marker>;
  selRing: L.CircleMarker; osm: L.TileLayer;
}

export interface Toggles { feeders: boolean; devices: boolean; xfmrs: boolean; calls: boolean; trucks: boolean; labels: boolean; osm: boolean; }

export function GisMap({ visible, apiRef }: { visible: boolean; apiRef: React.MutableRefObject<{ flyTo(p: LatLng, z?: number): void } | null> }) {
  const ctx = useCtx();
  const divRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const lyr = useRef<Layers | null>(null);
  const eRef = useRef<Engine>(ctx.e);
  const selRef = useRef<Sel>(ctx.sel);
  const setSelRef = useRef(ctx.setSel);
  eRef.current = ctx.e; selRef.current = ctx.sel; setSelRef.current = ctx.setSel;
  const [tg, setTg] = useState<Toggles>({ feeders: true, devices: true, xfmrs: true, calls: true, trucks: true, labels: true, osm: false });
  const tgRef = useRef(tg); tgRef.current = tg;
  const last = useRef({ netVer: -1, incKey: '', callKey: '', faultKey: '', tagKey: '', e: null as Engine | null, sel: '' });

  useEffect(() => {
    const T = eRef.current.T;
    const map = L.map(divRef.current!, { preferCanvas: true, minZoom: 12, maxZoom: 21, zoomSnap: 0.25, zoomDelta: 0.5, wheelPxPerZoomLevel: 90 }).fitBounds([[33.1885, -97.1640], [33.2500, -97.0850]], { padding: [10, 10] });
    // Phones are tall: fit the system height instead of its width (pan sideways).
    if (window.innerWidth < 760) map.setZoom(map.getZoom() + 1.25, { animate: false });
    mapRef.current = map;
    map.attributionControl.setPrefix('GRID OPS — synthetic network, Sparks TX');
    const mkPane = (n: string, z: number, noPtr = false) => { const p = map.createPane(n); p.style.zIndex = String(z); if (noPtr) p.style.pointerEvents = 'none'; return p; };
    mkPane('base', 210, true); mkPane('roads', 260, true); mkPane('rlbl', 300, true); mkPane('net', 420); mkPane('xf', 430); mkPane('dev', 450); mkPane('lbl', 520, true); mkPane('ev', 600); mkPane('trk', 640); mkPane('selp', 660, true);
    const rBase = L.canvas({ pane: 'base', padding: 0.5 }), rRoads = L.canvas({ pane: 'roads', padding: 0.5 }), rNet = L.canvas({ pane: 'net', padding: 0.5, tolerance: 4 } as any),
      rXf = L.canvas({ pane: 'xf', padding: 0.5 }), rDev = L.canvas({ pane: 'dev', padding: 0.5, tolerance: 3 } as any), rEv = L.canvas({ pane: 'ev', padding: 0.5 });

    const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 21, maxNativeZoom: 19, className: 'osm-dark', attribution: '© OpenStreetMap contributors' });

    // Offline basemap
    for (const z of ZONES) L.rectangle([[z.b[0], z.b[1]], [z.b[2], z.b[3]]], { renderer: rBase, stroke: z.cls === 'park', color: '#1c3a2c', weight: 1, fillColor: ZONE_FILL[z.cls], fillOpacity: 1, interactive: false }).addTo(map);
    const zoneLabels = L.layerGroup();
    for (const z of ZONES) {
      if (z.cls === 'park' && (z.b[2] - z.b[0]) < 0.006) continue;
      L.marker([(z.b[0] + z.b[2]) / 2, (z.b[1] + z.b[3]) / 2], { pane: 'rlbl', interactive: false, icon: L.divIcon({ className: '', html: `<div class="zlabel" style="transform:translate(-50%,-50%)">${z.name}</div>`, iconSize: [0, 0] }) }).addTo(zoneLabels);
    }
    for (const s of localStreets()) L.polyline(s, { renderer: rBase, color: '#152030', weight: 1, interactive: false }).addTo(map);
    L.polyline(CREEK, { renderer: rBase, color: '#1b4660', weight: 2.5, opacity: 0.8, interactive: false }).addTo(map);
    const roadLabels = L.layerGroup();
    for (const r of ROADS) {
      const w = r.cls === 'hwy' ? 7 : r.cls === 'art' ? 4.5 : 3.2;
      L.polyline(r.pts, { renderer: rRoads, color: r.cls === 'hwy' ? '#33465f' : r.cls === 'art' ? '#243447' : '#1e2b3a', weight: w, interactive: false, lineCap: 'butt' }).addTo(map);
      if (r.cls === 'hwy') L.polyline(r.pts, { renderer: rRoads, color: '#556d8c', weight: 1, dashArray: '6 8', interactive: false }).addTo(map);
      const a = r.pts[0], b = r.pts[r.pts.length - 1];
      const ns = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) * 1.2 && r.cls !== 'hwy';
      const spots = r.cls === 'hwy' ? [0.35, 0.8] : [0.13, 0.62];
      for (const f of spots) {
        const p: LatLng = r.pts.length > 2 ? r.pts[Math.floor(f * (r.pts.length - 1))] : [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
        L.marker(p, { pane: 'rlbl', interactive: false, icon: L.divIcon({ className: '', html: `<div class="rlabel ${ns ? 'ns' : ''} ${r.cls === 'hwy' ? 'hwy' : ''}" style="transform:translate(${ns ? '4px,-50%' : '-50%,-120%'})">${r.name}</div>`, iconSize: [0, 0] }) }).addTo(roadLabels);
      }
    }

    // NLC Texas yard: work areas and their poles (Texas Ops look), shown when zoomed in
    const yardGroup = L.layerGroup();
    const yardIds = L.layerGroup();
    for (const [id, p] of Object.entries(ALL_POLES)) L.marker(yardLL(p), { pane: 'rlbl', interactive: false, icon: L.divIcon({ className: '', html: `<div class="ypid">${id}</div>`, iconSize: [0, 0] }) }).addTo(yardIds);
    for (const a of YARD_AREAS) {
      if (!a.poly.length) { for (const [id, p] of Object.entries(a.poles)) L.circleMarker(yardLL(p), { renderer: rBase, radius: 3.2, color: '#ffffff', weight: 0.8, fillColor: '#e8a53a', fillOpacity: 1, interactive: false }).bindTooltip(id).addTo(yardGroup); continue; }
      L.polygon(a.poly.map(p => yardLL(p)), { renderer: rBase, color: a.color, weight: 1.5, dashArray: '5 4', fillColor: a.color, fillOpacity: 0.06, interactive: false }).addTo(yardGroup);
      const c = a.poly.reduce((s, p) => [s[0] + p[0] / a.poly.length, s[1] + p[1] / a.poly.length], [0, 0]) as [number, number];
      L.marker(yardLL(c), { pane: 'rlbl', interactive: false, icon: L.divIcon({ className: '', html: `<div class="yarea" style="transform:translate(-50%,-50%)">${a.name}</div>`, iconSize: [0, 0] }) }).addTo(yardGroup);
      for (const [id, p] of Object.entries(a.poles)) {
        const job = JOB_POLES.includes(id);
        L.circleMarker(yardLL(p), { renderer: rBase, radius: job ? 5.5 : 4.5, color: a.electric ? '#0b0f14' : '#fff4dc', weight: a.electric ? 2 : 1.2, fillColor: a.electric ? '#f2f5f8' : '#f0a92e', fillOpacity: 1, interactive: false }).bindTooltip(id).addTo(yardGroup);
      }
    }

    // Network lines
    const lines = new Map<string, L.Polyline>();
    const lineGroup = L.layerGroup().addTo(map);
    for (const id of Object.keys(T.els)) {
      const el = T.els[id];
      if (el.kind !== 'line' || hideYard(el.feeder)) continue;
      const ln = L.polyline((el as LineEl).path, { renderer: rNet, weight: el.lateral ? 1.6 : el.tie ? 2.4 : 3.4, color: '#555', lineCap: 'round' });
      ln.on('click', (ev) => { L.DomEvent.stopPropagation(ev); setSelRef.current({ kind: 'line', id }); });
      ln.addTo(lineGroup); lines.set(id, ln);
    }
    // Transformers
    const xfmrs = new Map<string, L.CircleMarker>();
    const xfmrGroup = L.layerGroup();
    for (const lid of T.loadIds) {
      const L0 = T.loads[lid];
      if (L0.cls === 'critical' || hideYard(L0.feeder)) continue;
      const m = L.circleMarker(L0.pos, { renderer: rXf, radius: L0.cls === 'com' || L0.cls === 'ind' ? 3.2 : 2.4, weight: 1, color: '#0a1018', fillOpacity: 1, fillColor: '#6b86a3' });
      m.on('click', (ev) => { L.DomEvent.stopPropagation(ev); setSelRef.current({ kind: 'load', id: lid }); });
      m.addTo(xfmrGroup); xfmrs.set(lid, m);
    }
    // Devices
    const devs = new Map<string, L.CircleMarker>();
    const devGroup = L.layerGroup().addTo(map), fuseGroup = L.layerGroup();
    const devLabels = L.layerGroup(), fuseLabels = L.layerGroup();
    for (const id of T.switchable) {
      const d = T.els[id] as DevEl;
      if (hideYard(d.feeder)) continue;
      const r = d.type === 'breaker' ? 6.5 : d.type === 'recloser' ? 6 : d.type === 'tie' ? 5.5 : d.type === 'switch' ? 4.8 : 2.8;
      // Fuses, disconnects and recloser bypass blades only show when zoomed in close.
      const minor = d.type === 'fuse' || d.type === 'disc' || (!!d.grp && d.type !== 'recloser' && d.type !== 'reg');
      const m = L.circleMarker(d.pos, { renderer: rDev, radius: d.type === 'reg' ? 6 : d.type === 'cap' ? 4.6 : d.type === 'disc' ? 3.2 : d.grp && d.type === 'switch' ? 3.6 : r, weight: d.type === 'fuse' ? 1 : 2 });
      m.on('click', (ev) => { L.DomEvent.stopPropagation(ev); setSelRef.current({ kind: 'dev', id }); });
      m.addTo(minor ? fuseGroup : devGroup); devs.set(id, m);
      const lblHtml = `<div class="dlabel" data-dev="${id}" style="transform:translate(8px,-50%)">${id}</div>`;
      if (d.type !== 'breaker') L.marker(d.pos, { pane: 'lbl', interactive: false, icon: L.divIcon({ className: '', html: lblHtml, iconSize: [0, 0] }) }).addTo(minor ? fuseLabels : devLabels);
    }
    // Substations
    for (const s of SUB_SPECS) {
      const m = L.marker(s.pos, { pane: 'dev', icon: L.divIcon({ className: 'sub-ic', html: s.id, iconSize: [26, 26] }) }).addTo(map);
      m.on('click', () => setSelRef.current({ kind: 'sub', id: s.id }));
      L.marker(s.pos, { pane: 'lbl', interactive: false, icon: L.divIcon({ className: '', html: `<div class="sub-name" style="transform:translate(16px,-50%)">${s.name} SUB</div>`, iconSize: [0, 0] }) }).addTo(map);
    }
    // Critical facilities
    const crit = new Map<string, L.Marker>();
    for (const lid of T.loadIds) {
      const L0 = T.loads[lid];
      if (!L0.name || hideYard(L0.feeder)) continue;
      const sym = L0.name.includes('MEDICAL') || L0.name.includes('HOSPITAL') ? 'H' : L0.name.includes('911') ? '9' : L0.name.includes('WATER') ? 'W' : L0.name.includes('FIRE') ? 'F' : L0.name.includes('SENIOR') ? 'S' : 'C';
      const m = L.marker(L0.pos, { pane: 'ev', icon: L.divIcon({ className: 'crit-ic', html: sym, iconSize: [16, 16] }) }).addTo(map);
      m.on('click', () => setSelRef.current({ kind: 'load', id: lid }));
      crit.set(lid, m);
      L.marker(L0.pos, { pane: 'lbl', interactive: false, icon: L.divIcon({ className: '', html: `<div class="crit-name" style="transform:translate(11px,-50%)">${L0.name}</div>`, iconSize: [0, 0] }) }).addTo(roadLabels);
    }

    const truckGroup = L.layerGroup().addTo(map);
    const calls = L.layerGroup().addTo(map), incidents = L.layerGroup().addTo(map), faults = L.layerGroup().addTo(map), tags = L.layerGroup().addTo(map);
    const selRing = L.circleMarker([0, 0], { pane: 'selp', radius: 13, color: '#3fb6d3', weight: 2, dashArray: '4 3', fill: false, interactive: false });

    lyr.current = { lines, devs, xfmrs, xfmrGroup, devGroup, fuseGroup, lineGroup, devLabels, fuseLabels, roadLabels, zoneLabels, tags, trucks: new Map(), truckGroup, routes: new Map(), calls, incidents, faults, crit, selRing, osm };
    void rEv;

    const zoomVis = () => {
      const z = map.getZoom(), t = tgRef.current, l = lyr.current!;
      const show = (g: L.Layer, on: boolean) => { if (on && !map.hasLayer(g)) g.addTo(map); if (!on && map.hasLayer(g)) map.removeLayer(g); };
      show(l.xfmrGroup, t.xfmrs);
      styleXfmrs();
      show(l.fuseGroup, t.devices && z >= 14.5);
      show(l.devGroup, t.devices);
      show(l.devLabels, t.labels && t.devices && z >= 14.5);
      show(l.fuseLabels, t.labels && t.devices && z >= 16);
      show(l.roadLabels, t.labels && z >= 13.5);
      show(l.zoneLabels, t.labels && z >= 13.5 && z < 16);
      show(l.lineGroup, t.feeders);
      show(l.calls, t.calls); show(l.truckGroup, t.trucks);
      show(l.osm, t.osm);
      show(yardGroup, !TOUR && z >= 16.5);
      show(yardIds, !TOUR && t.labels && z >= 19.5);
    };
    map.on('zoomend', zoomVis);
    zoomVis();
    (map as any)._zoomVis = zoomVis;

    apiRef.current = { flyTo: (p, z) => map.flyTo(p, z ?? Math.max(map.getZoom(), 15.5), { duration: 0.6 }) };

    // Refit the system view whenever the map pane is resized (focus mode, window resize, compact layout)
    let lastW = map.getSize().x, lastH = map.getSize().y;
    const ro = new ResizeObserver(() => {
      map.invalidateSize();
      const n = map.getSize();
      if (n.x < 50 || n.y < 50) return;
      if (Math.abs(n.x - lastW) > 80 || Math.abs(n.y - lastH) > 80) { lastW = n.x; lastH = n.y; map.fitBounds([[33.1885, -97.1640], [33.2500, -97.0850]], { padding: [6, 6] }); if (window.innerWidth < 760) map.setZoom(map.getZoom() + 1.25, { animate: false }); }
    });
    ro.observe(divRef.current!);

    const id = setInterval(() => update(), 150);
    return () => { ro.disconnect(); clearInterval(id); map.remove(); mapRef.current = null; lyr.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { const m = mapRef.current as any; if (m?._zoomVis) m._zoomVis(); }, [tg]);
  useEffect(() => { if (visible) setTimeout(() => mapRef.current?.invalidateSize(), 30); }, [visible]);

  function styleXfmrs() {
    const map = mapRef.current, l = lyr.current;
    if (!map || !l) return;
    const e = eRef.current, z = map.getZoom();
    for (const [lid, m] of l.xfmrs) {
      const en = e.loadEn(lid), L0 = e.T.loads[lid];
      const base = L0.cls === 'com' || L0.cls === 'ind' ? 3.2 : 2.4;
      m.setRadius(en ? (z >= 15 ? base : 0) : z >= 15 ? base + 1 : 3.4);
      m.setStyle({ fillColor: en ? '#6b86a3' : e.s.planned[lid] ? '#b08a3e' : '#ff5a5a', weight: en && z < 15 ? 0 : 1 });
    }
  }

  function update() {
    const map = mapRef.current, l = lyr.current;
    if (!map || !l) return;
    const e = eRef.current, T = e.T;
    const engineChanged = last.current.e !== e;
    if (engineChanged) { last.current = { netVer: -1, incKey: '', callKey: '', faultKey: '', tagKey: '', e, sel: '' }; for (const m of l.trucks.values()) l.truckGroup.removeLayer(m); l.trucks.clear(); for (const r of l.routes.values()) map.removeLayer(r.line); l.routes.clear(); }

    // Network style
    if (last.current.netVer !== e.netVer) {
      last.current.netVer = e.netVer;
      for (const [id, ln] of l.lines) {
        const el = T.els[id] as LineEl;
        const en = e.elEnergized(id);
        const src = e.net.src.get(el.to) || e.net.src.get(el.from);
        const planned = !en && T.normFeeder[el.to] && Object.keys(e.s.planned).length > 0 && isPlannedLine(e, el);
        const color = en ? (T.feeders[src!]?.color ?? '#888') : planned ? '#8a6d33' : '#cf4a4a';
        ln.setStyle({ color, opacity: en ? 0.95 : 0.95, dashArray: el.ug ? '5 4' : !en ? '4 3' : undefined, weight: el.lateral ? (en ? 1.6 : 2.4) : el.tie ? 2.4 : 3.6 });
      }
      for (const [id, m] of l.devs) {
        const st = e.s.dev[id], d = T.els[id] as DevEl;
        const en = e.nodeEn(d.from) || e.nodeEn(d.to);
        if (st.open) m.setStyle({ color: st.lockout ? '#ff5050' : !st.comm ? '#e3a53c' : '#34b36e', fillColor: st.lockout ? '#5a0f0f' : '#08100c', fillOpacity: 1, weight: st.lockout ? 2.5 : d.type === 'fuse' ? 1.2 : 2 });
        else m.setStyle({ color: !st.comm ? '#e3a53c' : en ? '#ffd0d0' : '#7a4040', fillColor: '#d64545', fillOpacity: en ? 1 : 0.5, weight: d.type === 'fuse' ? 0.8 : 1.5 });
      }
      styleXfmrs();
      for (const [lid, m] of l.crit) {
        const el = m.getElement();
        if (el) el.classList.toggle('out', !e.loadEn(lid));
      }
      // device label states
      for (const g of [l.devLabels, l.fuseLabels]) g.eachLayer((mk: any) => {
        const div: HTMLElement | null = mk.getElement()?.querySelector('.dlabel');
        if (!div) return;
        const id = div.dataset.dev!;
        const st = e.s.dev[id];
        div.className = 'dlabel' + (st.tags.length ? ' tag' : st.open ? ' open' : '');
        div.textContent = id + (st.lockout ? ' LO' : '') + (!st.comm ? ' ?' : '');
      });
    }

    // Tags
    const tagKey = T.switchable.filter(id => e.s.dev[id].tags.length).map(id => id + e.s.dev[id].tags.join()).join('|');
    if (tagKey !== last.current.tagKey) {
      last.current.tagKey = tagKey;
      l.tags.clearLayers();
      for (const id of T.switchable) {
        const st = e.s.dev[id];
        if (!st.tags.length) continue;
        L.marker((T.els[id] as DevEl).pos, { pane: 'ev', interactive: false, icon: L.divIcon({ className: '', html: `<div class="tagbadge" style="transform:translate(-50%,-185%)">HOLD ${st.tags.join(',')}</div>`, iconSize: [0, 0] }) }).addTo(l.tags);
      }
    }

    // Trucks
    const s = selRef.current;
    for (const tr of Object.values(e.s.trucks)) {
      let m = l.trucks.get(tr.id);
      const cls = `trk s-${tr.status.replace(/\s+/g, '')}${s?.kind === 'truck' && s.id === tr.id ? ' sel' : ''}`;
      const html = `<div class="b">${tr.id}</div><div class="h" style="transform:rotate(${Math.round(tr.heading)}deg)"></div>`;
      if (!m) {
        m = L.marker(tr.pos, { pane: 'trk', icon: L.divIcon({ className: cls, html, iconSize: [34, 18] }) });
        const id = tr.id;
        m.on('click', () => setSelRef.current({ kind: 'truck', id }));
        (m as any)._cls = cls;
        m.addTo(l.truckGroup); l.trucks.set(tr.id, m);
      } else {
        m.setLatLng(tr.pos);
        const el = m.getElement();
        if (el) {
          const prev: string = (m as any)._cls ?? '';
          if (prev !== cls) { if (prev) el.classList.remove(...prev.split(' ')); el.classList.add(...cls.split(' ')); (m as any)._cls = cls; }
          const h = el.querySelector('.h') as HTMLElement | null;
          if (h) h.style.transform = `rotate(${Math.round(tr.heading)}deg)`;
        }
      }
      const rt = l.routes.get(tr.id);
      if (tr.route && (!rt || rt.tok !== tr.route.tok)) {
        if (rt) map.removeLayer(rt.line);
        const line = L.polyline(tr.route.pts, { pane: 'ev', color: '#3fb6d3', weight: 2, opacity: 0.55, dashArray: '3 6', interactive: false }).addTo(map);
        l.routes.set(tr.id, { tok: tr.route.tok, line });
      } else if (!tr.route && rt) { map.removeLayer(rt.line); l.routes.delete(tr.id); }
    }

    // Calls (open, last 90 min)
    const openCalls = e.s.callOrder.map(c => e.s.calls[c]).filter(c => c && c.kind !== 'momentary' && e.s.t - c.t < 5400 && (!c.incident || !['Closed', 'Restored'].includes(e.s.incidents[c.incident]?.status)));
    const callKey = openCalls.length + ':' + (openCalls.at(-1)?.id ?? '');
    if (callKey !== last.current.callKey) {
      last.current.callKey = callKey;
      l.calls.clearLayers();
      for (const c of openCalls) {
        const m = L.circleMarker(c.pos, { pane: 'ev', radius: c.hazard ? 6 : 4, color: c.hazard ? '#ff5a5a' : '#ffcf73', weight: 1.5, fillColor: c.hazard ? '#ff5a5a' : '#e3a53c', fillOpacity: 0.55 });
        m.bindTooltip(`${c.id} ${e.hhmm(c.t)} — ${c.addr}<br>${c.remark}`, { className: '' });
        if (c.incident) { const inc = c.incident; m.on('click', () => setSelRef.current({ kind: 'inc', id: inc })); }
        m.addTo(l.calls);
      }
    }

    // Incidents
    const incs = e.openIncidents();
    const incKey = incs.map(i => i.id + i.predDev + i.priority + i.status).join('|');
    if (incKey !== last.current.incKey) {
      last.current.incKey = incKey;
      l.incidents.clearLayers();
      for (const inc of incs) {
        if (inc.status === 'Restored') continue;
        const pos = inc.kind === 'single' ? T.loads[inc.loadId!].pos : (T.els[inc.predDev] as DevEl).pos;
        const m = L.marker(pos, { pane: 'ev', icon: L.divIcon({ className: `inc-ic p${inc.priority}`, html: `<div class="t"></div><div class="l">${inc.id}${inc.hazard ? ' ⚠' : ''}</div>`, iconSize: [0, 0] }) });
        m.on('click', () => setSelRef.current({ kind: 'inc', id: inc.id }));
        m.addTo(l.incidents);
      }
    }
    // Found faults
    const fl = Object.values(e.s.faults).filter(f => f.active && f.found);
    const fKey = fl.map(f => f.id).join();
    if (fKey !== last.current.faultKey) {
      last.current.faultKey = fKey;
      l.faults.clearLayers();
      for (const f of fl) L.marker(f.pos, { pane: 'ev', icon: L.divIcon({ className: 'flt-ic', html: '✕', iconSize: [18, 18] }) }).bindTooltip(`${f.id}: ${f.desc}`).addTo(l.faults);
    }

    // Selection ring
    const sk = s ? s.kind + s.id : '';
    const pos = s ? selPos(e, s) : null;
    if (pos) { l.selRing.setLatLng(pos); if (!map.hasLayer(l.selRing)) l.selRing.addTo(map); }
    else if (map.hasLayer(l.selRing)) map.removeLayer(l.selRing);
    last.current.sel = sk;
  }

  const set = (k: keyof Toggles) => setTg(t => ({ ...t, [k]: !t[k] }));
  const [ctlOpen, setCtlOpen] = useState(() => window.innerWidth >= 760);
  return (
    <div className="mapwrap" style={{ display: visible ? 'block' : 'none' }}>
      <div ref={divRef} style={{ position: 'absolute', inset: 0 }} />
      {!ctlOpen && <button className="btn mapctl-btn" onClick={() => setCtlOpen(true)}>Layers</button>}
      <div className="mapctl" style={ctlOpen ? undefined : { display: 'none' }}>
        <button className="btn sm" onClick={() => setCtlOpen(false)}>✕</button>
        {(['feeders', 'devices', 'xfmrs', 'calls', 'trucks', 'labels', 'osm'] as (keyof Toggles)[]).map(k => (
          <label key={k}><input type="checkbox" checked={tg[k]} onChange={() => set(k)} />{k === 'osm' ? 'OSM basemap (online)' : k === 'xfmrs' ? 'transformers' : k}</label>
        ))}
        <button className="btn sm" onClick={() => mapRef.current?.flyToBounds([[33.1885, -97.1640], [33.2500, -97.0850]], { duration: 0.5, padding: [10, 10] })}>System view</button>
      </div>
      <div className="legend">
        <span><i style={{ background: '#4e9ad6' }} />Energized (feeder color)</span>
        <span><i style={{ background: '#cf4a4a' }} />De-energized</span>
        <span><i className="dot" style={{ background: '#d64545', display: 'inline-block' }} />Device closed</span>
        <span><i className="dot" style={{ border: '2px solid #34b36e', display: 'inline-block', width: 8, height: 8 }} />Device open</span>
        <span><i style={{ background: 'repeating-linear-gradient(90deg,#9b86d1 0 5px,transparent 5px 9px)' }} />Underground</span>
        <span><i className="dot" style={{ background: '#e3a53c', display: 'inline-block' }} />Customer call</span>
      </div>
    </div>
  );
}

function isPlannedLine(e: Engine, el: LineEl): boolean {
  // a de-energized line feeding only planned loads (cheap check via nearest load on lateral / section)
  const lat = el.lateral ? e.T.laterals[el.id.split('-L')[0]] : null;
  if (lat) return lat.loads.every(l => e.s.planned[l]);
  return Object.values(e.s.clearances).some(c => c.status === 'Active' && c.nodes.includes(el.to));
}

export function selPos(e: Engine, s: NonNullable<Sel>): LatLng | null {
  const T = e.T;
  switch (s.kind) {
    case 'dev': return (T.els[s.id] as DevEl)?.pos ?? null;
    case 'load': return T.loads[s.id]?.pos ?? null;
    case 'truck': return e.s.trucks[s.id]?.pos ?? null;
    case 'inc': { const i = e.s.incidents[s.id]; if (!i) return null; return i.kind === 'single' ? T.loads[i.loadId!].pos : (T.els[i.predDev] as DevEl).pos; }
    case 'line': { const el = T.els[s.id] as LineEl; return el ? el.path[Math.floor(el.path.length / 2)] : null; }
    case 'sub': return SUB_SPECS.find(x => x.id === s.id)?.pos ?? null;
  }
}
