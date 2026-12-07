// Student progress, kept on this device. One record per student name.
import { BASIC } from './content1';
import { SAFETY, PROTECTION, ADVANCED } from './content2';
import type { Module } from './types';
import { saved } from '../access/license';

export const MODULES: Module[] = [...BASIC, ...SAFETY, ...PROTECTION, ...ADVANCED];
export type Track = 'core' | 'operator';
export interface Result { score: number; total: number; passed: boolean; at: number; tries: number }
export interface Student { name: string; track: Track; created: number; results: Record<string, Result>; read: Record<string, number>; drills: Record<string, number> }

const KEY = 'gridops.learn.v1';
const CUR = 'gridops.learn.current';
type DB = Record<string, Student>;
const load = (): DB => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const save = (db: DB) => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* storage blocked */ } };

export const PASS = 0.8;
export const students = () => Object.values(load()).sort((a, b) => a.name.localeCompare(b.name));
export const current = (): Student | null => { const db = load(); let n: string | null = null; try { n = localStorage.getItem(CUR); } catch { /* */ } return n && db[n] ? db[n] : null; };
export function signIn(name: string, track: Track = 'core'): Student {
  const db = load();
  const n = name.trim().slice(0, 60);
  if (!db[n]) db[n] = { name: n, track, created: Date.now(), results: {}, read: {}, drills: {} };
  save(db);
  try { localStorage.setItem(CUR, n); } catch { /* */ }
  pushSoon(db[n], 0);
  return db[n];
}
export function signOut() { try { localStorage.removeItem(CUR); } catch { /* */ } }
export function update(name: string, fn: (s: Student) => void): Student {
  const db = load();
  const s = db[name]; if (!s) throw new Error('No student ' + name);
  fn(s); save(db); pushSoon(s); return s;
}
export function removeStudent(name: string) { const db = load(); delete db[name]; save(db); }
export const questionsFor = (m: Module, track: Track) => m.quiz.filter(q => track === 'operator' || !q.operator);
export const progress = (s: Student) => { const done = MODULES.filter(m => s.results[m.id]?.passed).length; return { done, total: MODULES.length, pct: Math.round((done / MODULES.length) * 100) }; };

// ── Sync with the server so the instructor can see progress ──
// Uses the secret that unlocked the site (class password, trial code or instructor password).
const ENDPOINT = '/.netlify/functions/progress';
const secret = () => { const a = saved(); return a && a.kind !== 'dev' ? a.secret : null; };
let timer: ReturnType<typeof setTimeout> | null = null;
let pending: Student | null = null;
function pushSoon(s: Student, delay = 1500) {
  if (!secret()) return;
  pending = s;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { const st = pending; pending = null; timer = null; if (st) push(st).catch(() => { /* retried on next change */ }); }, delay);
}
async function post(body: Record<string, unknown>) {
  const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return r.json();
}
async function push(s: Student) {
  const sec = secret(); if (!sec) return;
  const r = await post({ action: 'save', secret: sec, student: s });
  if (r.ok && r.record) absorb(r.record);
}
/** Merge a server record into this device: best score per module wins. */
function absorb(rec: Partial<Student> & { name: string }): boolean {
  const db = load();
  const s = db[rec.name]; if (!s) return false;
  let changed = false;
  for (const [id, r] of Object.entries(rec.results ?? {})) {
    const o = s.results[id];
    if (!o || r.score / r.total > o.score / o.total || (r.passed && !o.passed)) { s.results[id] = { ...r, passed: r.passed || !!o?.passed }; changed = true; }
  }
  for (const k of ['read', 'drills'] as const) for (const [id, t] of Object.entries(rec[k] ?? {})) if (!s[k][id]) { s[k][id] = t; changed = true; }
  if (changed) save(db);
  return changed;
}
/** Pull this student's saved progress (from another device) into this one. */
export async function syncDown(name: string): Promise<boolean> {
  const sec = secret(); if (!sec) return false;
  try {
    const r = await post({ action: 'load', secret: sec, name });
    return r.ok && r.record ? absorb({ ...r.record, name }) : false;
  } catch { return false; }
}
/** Send this device's progress up (used when the course opens, so older progress reaches the instructor). */
export function syncUp(name: string) { const db = load(); if (db[name]) pushSoon(db[name], 500); }
