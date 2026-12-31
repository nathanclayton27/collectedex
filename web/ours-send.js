// The shared binders (ours.js) away from their own page. account.js loads this for someone who's signed in, as long as site/cloud.json says "shared".
// After a mark anywhere on the site the binders it belongs to get it too. Profile gets a tile for whoever's in one. And whoever signed in to see one is brought there from Profile, where Google sends everybody back to.
import { lazy } from './get.js';
import { getJson, have, store } from './pages.js';
import { address } from './pictures.js';
import { alike, countOf, letters, ownIn, pocketsOf, shown, whose } from './ours-plan.js';
import { spent, wait } from './often.js';
import { shared } from './ours-store.js';

const here = location.pathname.split('/').pop().replace(/\.html$/, ''), today = () => new Date().toISOString().slice(0, 10), ownPage = here === 'ours'; // that page sends its cards itself
let marked = false, busy = false, soon = 0, tiled = false, turn = 0, way; if (!ownPage) addEventListener('kept', e => { if (e.detail === 'binder-have') marked = true; });

// state: from sync.js. call: its way to the database, once it's there.
export function heard({ user, state }, call) {
  way = call; if (!user && state === 'out') forget();
  if (state !== 'saved') return; if (here === 'collection') goOn(); next(); if (here === 'collection' && !tiled) { tiled = true; tile(shared(way())).catch(e => console.warn(e)); }
}
// After a lot of saves in a short time it waits its turn, as they do (often.js).
function next() {
  if (!marked || busy || ownPage) return; clearTimeout(soon); const ms = wait({ rest: true }); if (ms) { soon = setTimeout(next, ms + 500); return; }
  busy = true; send(shared(way())).catch(e => { console.warn(e); marked = true; }).finally(() => { busy = false; });
}
// Signed out, or the account is deleted: the first name somebody gave (ours.js) isn't for whoever sits here next, and how many binders they had and what the tile said isn't either.
function forget() { turn++; clearTimeout(soon); marked = false; try { for (const k of ['first', 'ours', 'ours-tile']) localStorage.removeItem('binder-' + k); } catch {} if (here === 'collection') show(null); }
function goOn() { let to; try { to = sessionStorage.getItem('binder-after'); sessionStorage.removeItem('binder-after'); } catch {} if (/^ours(#|$)/.test(to ?? '')) location.replace(to); }

// Asked today, and there are none: then that's still so. Whoever starts or joins one here sets it back (ours.js).
const none = () => { try { const known = JSON.parse(store.get('binder-ours')); return known?.n === 0 && known.day === today(); } catch { return false; } };
async function mine(db) { const my = turn, l = await db.list(); if (my !== turn) return []; /* signed out meanwhile */ store.set('binder-ours', JSON.stringify({ n: l.length, day: today() }), false); return l; }
// The binders' files are read as they are, and not through app/data.js: in the app that would put other cards in the place of those on the open pages.
async function filed(at) { const { binderOf, needIndex } = await lazy(() => import('./app/data.js')); await needIndex(); const b = binderOf(at); if (!b?.file) return null; const { cards, line: members } = await getJson(b.file); return { b, pockets: pocketsOf(cards, { members, slug: b.slug }) }; }

// ── the tile ── One binder: its name, how far everybody together has come, and who's in it. Several: how many, and everybody who's in them.
const show = o => lazy(() => import('./bento.js')).then(m => m.part('ours', o));
async function tile(db) {
  const my = turn, l = none() ? [] : await mine(db); if (my !== turn) return; if (!l.length) { try { localStorage.removeItem('binder-ours-tile'); } catch {} return show(null); }
  const x = l[0], f = await filed(x.address), o = { n: l.length, id: x.id, title: x.title, img: f?.b.src ? address(f.b.src) : '' }; let people = x.members;
  if (l.length > 1) { const by = new Map(); for (const b of l) for (const m of b.members) { const k = m.id === b.me ? 'me' : m.name; if (!by.has(k)) by.set(k, { id: k, name: m.name, seat: by.size + 1 }); } people = [...by.values()].slice(0, 6); }
  else { const box = await db.open(x.id), p = f ? shown(f.pockets, box.members) : []; o.got = countOf(null, whose(p, box.members)); o.of = p.length; people = box.members; }
  if (my !== turn) return; const say = letters(people); o.who = people.map(m => [say[m.id], m.seat]); store.set('binder-ours-tile', JSON.stringify(o), false); show(o);
}

async function send(db) {
  marked = false; if (none()) return; const l = await mine(db);
  for (const x of l) { const f = await filed(x.address); if (!f) continue; const own = ownIn(f.pockets, have.has); if (!alike(own, x.cards)) { spent(JSON.stringify(own).length); await db.save(x.id, own); } }
}
