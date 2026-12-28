// The day each binder last changed, for the sitemap. Search engines trust such a date only when it's true, so the daily prices don't count: only which cards are in it, their pictures and what it's called.
// Kept with the other saved data, and on the site itself (api/changed.json) for a build that has lost it.
import { createHash } from 'node:crypto';
import path from 'node:path';
import { ask, load, save } from './net.js';

export const mark = (b, cards) => createHash('sha256').update(JSON.stringify([b.name, b.about ?? '', cards.map(c => [c.id, c.img ?? 0])])).digest('hex').slice(0, 12);
// marks: { key: mark }. before: what this wrote last time: { key: [mark, day] }, {} on the very first day, null when nobody knows. A day nobody knows stays empty, and the sitemap says nothing then.
export const dated = (marks, before, today) => Object.fromEntries(Object.entries(marks).map(([key, m]) => { const was = before?.[key]; return [key, was?.[0] === m ? was : [m, before ? today : '']]; }));
export async function lastChanged({ marks, dir, online, today = new Date().toISOString().slice(0, 10), log = console.log }) {
  const file = path.join(dir, 'changed.json'); let before = load(file);
  if (!before) { before = {}; if (online) try { const r = await ask(`${online}api/changed.json`, { tries: 2 }); if (r.ok) before = JSON.parse(r.body); else if (r.status !== 404) before = null; } catch (e) { before = null; log(`when the binders last changed isn’t known: ${e.message}`); } }
  const now = dated(marks, before, today); save(file, now); return now;
}
