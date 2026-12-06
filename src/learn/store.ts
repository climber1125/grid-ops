// Student progress, kept on this device. One record per student name.
import { BASIC } from './content1';
import { SAFETY, PROTECTION, ADVANCED } from './content2';
import type { Module } from './types';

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
  return db[n];
}
export function signOut() { try { localStorage.removeItem(CUR); } catch { /* */ } }
export function update(name: string, fn: (s: Student) => void): Student {
  const db = load();
  const s = db[name]; if (!s) throw new Error('No student ' + name);
  fn(s); save(db); return s;
}
export function removeStudent(name: string) { const db = load(); delete db[name]; save(db); }
export const questionsFor = (m: Module, track: Track) => m.quiz.filter(q => track === 'operator' || !q.operator);
export const progress = (s: Student) => { const done = MODULES.filter(m => s.results[m.id]?.passed).length; return { done, total: MODULES.length, pct: Math.round((done / MODULES.length) * 100) }; };
