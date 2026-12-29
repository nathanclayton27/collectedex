// Someone's account and this browser, kept the same. Loaded only where it's needed: for someone who's signed in, who comes back from Google, or who presses the button.
import { daysOf, have, putSince, since, store, wish } from './pages.js';
import { startSync } from './sync.js';
import { listOf, made } from './made.js';
import { copies, putCopies } from './copies.js';
import { fromGoogle, toGoogle } from './google.js';

const LIBRARY = new URL('./vendor/supabase-2.121.0.min.js', import.meta.url).href;
// The database takes 2,000 bytes for all settings together, or 24,000 once "roomy" stands in site/cloud.json. One byte too many and nothing would be saved any more, so each has a limit of its own.
let roomy = false; export const takes = cloud => { roomy = cloud?.roomy === true; };
const small = (v, most) => !!v && typeof v === 'object' && !Array.isArray(v) && new TextEncoder().encode(JSON.stringify(v)).length <= most;
const yes = v => typeof v === 'boolean', SETTINGS = { case: v => small(v, 500), wall: v => roomy && small(v, 20_000), swapped: v => small(v, roomy ? 3000 : 700), cond: v => ['nm', 'lp', 'mp', 'any'].includes(v), prizes: yes, prints: yes, shelf: v => typeof v === 'string' && /^(own|one)(:[\w@-]{0,80}:\d{0,3})?$/.test(v) };
const WATCHED = new Set(['binder-have', 'binder-wish', 'binder-pins', 'binder-made', 'binder-copies', 'binder-since', ...Object.keys(SETTINGS).map(k => 'binder-' + k)]);
const id = x => /^[0-9a-z-]+$/.test(x), read = k => { try { return JSON.parse(store.get('binder-' + k)); } catch { return null; } }, write = (k, v) => store.set('binder-' + k, JSON.stringify(v));
const settings = o => Object.fromEntries(Object.entries(SETTINGS).map(([k, fits]) => [k, o[k]]).filter(([k, v]) => SETTINGS[k](v)));

export const local = {
  kept: () => ![...WATCHED].some(k => store.held(k)),
  bare: () => store.bare(),
  get() { const pins = read('pins'); return { cards: have.list().filter(id), wishes: wish.list().filter(id), pins: (Array.isArray(pins) ? pins : []).filter(p => typeof p?.key === 'string').map(p => ({ key: p.key, filter: Object.fromEntries(Object.entries(p.filter ?? {}).filter(([, v]) => yes(v) || typeof v === 'string')) })), settings: settings(Object.fromEntries(Object.keys(SETTINGS).map(k => [k, read(k)]))), own: made(), copies: copies(), since: since() }; },
  set(all, changed) {
    if (changed.includes('own') && all.own) write('made', listOf(all.own));
    if (changed.includes('copies') && all.copies) putCopies(all.copies);
    if (changed.includes('cards')) have.replace(all.cards.filter(id));
    if (changed.includes('since') && all.since) putSince(daysOf(all.since), true);
    if (changed.includes('wishes')) wish.replace(all.wishes.filter(id));
    if (changed.includes('pins')) write('pins', all.pins);
    if (changed.includes('settings')) for (const [k, v] of Object.entries(settings(all.settings))) write(k, v);
  },
};

let library;
const load = () => library ??= new Promise((ok, no) => {
  const s = Object.assign(document.createElement('script'), { src: LIBRARY, onload: () => ok(globalThis.supabase), onerror: () => { library = undefined; s.remove(); no(new Error('The sign-in didn’t load.')); } });
  document.head.append(s);
});

// cloud: what site/cloud.json says. The rest goes to startSync.
export async function account(o) {
  takes(o.cloud); const back = fromGoogle(), { createClient } = await load(), sync = await startSync({ createClient, back, signIn: toGoogle, store, local, ...o });
  addEventListener('kept', e => { if (WATCHED.has(e.detail)) sync.changed(); });
  return sync;
}
