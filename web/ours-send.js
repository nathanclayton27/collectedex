// The shared binders (ours.js) away from their own page. account.js loads this for someone who's signed in, as long as site/cloud.json says "shared".
// After a mark anywhere on the site the binders it belongs to get it too. And whoever signed in to see one is brought there from My collection, where Google sends everybody back to.
import { lazy } from './get.js';
import { getJson, have, store } from './pages.js';
import { alike, ownIn, pocketsOf } from './ours-plan.js';
import { spent, wait } from './often.js';
import { shared } from './ours-store.js';

const here = location.pathname.split('/').pop().replace(/\.html$/, ''), today = () => new Date().toISOString().slice(0, 10), ownPage = here === 'ours'; // that page sends its cards itself
let marked = false, busy = false, soon = 0, way; if (!ownPage) addEventListener('kept', e => { if (e.detail === 'binder-have') marked = true; });

// state: from sync.js. call: its way to the database, once it's there.
export function heard({ user, state }, call) {
  way = call; if (!user && state === 'out') forget();
  if (here === 'collection') { door(!!user); if (state === 'saved') goOn(); }
  if (state === 'saved') next();
}
// After a lot of saves in a short time it waits its turn, as they do (often.js).
function next() {
  if (!marked || busy || ownPage) return; clearTimeout(soon); const ms = wait({ rest: true }); if (ms) { soon = setTimeout(next, ms + 500); return; }
  busy = true; send(shared(way())).catch(e => { console.warn(e); marked = true; }).finally(() => { busy = false; });
}
// Signed out, or the account is deleted: the first name somebody gave (ours.js) isn't for whoever sits here next, and how many binders they had isn't either.
function forget() { clearTimeout(soon); marked = false; try { for (const k of ['first', 'ours']) localStorage.removeItem('binder-' + k); } catch {} }
function goOn() { let to; try { to = sessionStorage.getItem('binder-after'); sessionStorage.removeItem('binder-after'); } catch {} if (/^ours(#|$)/.test(to ?? '')) location.replace(to); }
// The way there, with the rest of the account.
function door(on) { const box = document.querySelector('#leave'); let a = document.querySelector('#toours'); if (!a && on && box) { box.querySelector('.under').insertAdjacentHTML('beforebegin', '<p class="under"><a class="soft" id="toours" href="ours">Shared binders</a></p>'); a = document.querySelector('#toours'); } if (a) a.parentNode.hidden = !on; }

async function send(db) {
  marked = false; let known; try { known = JSON.parse(store.get('binder-ours')); } catch {} if (known?.n === 0 && known.day === today()) return; // asked today, and there are none
  const l = await db.list(); store.set('binder-ours', JSON.stringify({ n: l.length, day: today() }), false); if (!l.length) return;
  // The binders' files are read as they are, and not through app/data.js: in the app that would put other cards in the place of those on the open pages.
  const { binderOf, needIndex } = await lazy(() => import('./app/data.js')); await needIndex();
  for (const x of l) { const b = binderOf(x.address); if (!b?.file) continue; const { cards, line: members } = await getJson(b.file), own = ownIn(pocketsOf(cards, { members, slug: b.slug }), have.has); if (!alike(own, x.cards)) { spent(JSON.stringify(own).length); await db.save(x.id, own); } }
}
