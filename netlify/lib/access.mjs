// Shared by the license and progress functions: who a secret belongs to.
import { getStore } from '@netlify/blobs';
import { timingSafeEqual, randomInt } from 'node:crypto';

export const CLASSES = '_classes';
export const rosterKey = classId => `_roster:${classId}`;
export const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
export const isAdmin = pw => !!process.env.LICENSE_ADMIN_PW && typeof pw === 'string' && same(pw, process.env.LICENSE_ADMIN_PW);
// Passwords and student IDs match without regard to case or spaces.
export const classKey = p => String(p ?? '').toLowerCase().replace(/\s+/g, '');
export const licStore = () => getStore({ name: 'licenses', consistency: 'strong' });
export const classes = async (store = licStore()) => (await store.get(CLASSES, { type: 'json' })) ?? [];
export const roster = async (classId, store = licStore()) => (await store.get(rosterKey(classId), { type: 'json' })) ?? [];
export const newId = () => String(randomInt(100000, 1000000));

/** Find an open class whose shared password matches. */
export async function classByPassword(secret, store = licStore()) {
  const k = classKey(secret);
  if (!k) return null;
  return (await classes(store)).find(c => !c.off && c.password && same(classKey(c.password), k)) ?? null;
}
/** Find a student by their ID in any class that isn't turned off. */
export async function studentById(secret, store = licStore()) {
  const k = classKey(secret);
  if (k.length < 4) return null;
  for (const c of await classes(store)) {
    if (c.off) continue;
    const s = (await roster(c.id, store)).find(x => same(x.sid, k));
    if (s) return { cls: c, student: s };
  }
  return null;
}
