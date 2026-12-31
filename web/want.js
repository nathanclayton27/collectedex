// The wish list to take to a card show: by set, large enough to read at a table, and a tap puts a card into the collection.
// What it shows is kept in this browser (binder-want), so it's there at once and also without internet. With "Save for offline" the page itself and the pictures are kept too (sw.js).
import { lazy } from './get.js';
import { have, keepRows, rowsBefore, SESSION, store, wish } from './pages.js';
import { copies, copiesOf, setCopies } from './copies.js';
import { $, $$, count, esc, find, usd } from './app/base.js';
import { large, other } from './pictures.js';
import { layersOf, logoAt } from './stamps.js';
import { rarityOf } from './app/symbols.js';
import { brief, bySet, fits } from './wantlist.js';

const some = (n, one) => `${count(n)} ${n === 1 ? one : one + 's'}`, read = () => { try { const o = JSON.parse(store.get('binder-want')); return { day: String(o.day ?? ''), cards: new Map(o.cards.filter(c => typeof c?.id === 'string').map(c => [c.id, c])) }; } catch { return { day: '', cards: new Map() }; } };
let { day, cards } = read(), fresh = false, failed = false;
const got = new Map(); // found on this visit: id → how many of it there were before. They stay on the page, so a slip can be taken back.
const label = c => [c.name, c.no].filter(Boolean).join(' '), shown = () => [...new Set([...wish.list(), ...got.keys()])].map(id => cards.get(id)).filter(Boolean);

// ── the list ──
const row = c => { const on = got.has(c.id); return `<li class="w${on ? ' got' : ''}" data-id="${esc(c.id)}"><button type="button" class="see" aria-label="${esc(label(c))}, larger">${c.img ? `<img crossorigin="anonymous" loading="lazy" src="${esc(c.img.split('#')[0])}"${c.img.includes('#') ? ` data-v="${esc(c.img)}"` : ''} alt="">` : '<i class="no"></i>'}</button><div><b>${esc(c.name)}</b><strong>${esc(c.no)}</strong><em>${esc(c.kind)}</em><em class="now">${now(c)}</em></div><button type="button" class="tick" aria-pressed="${on}" aria-label="Found ${esc(label(c))}"><i aria-hidden="true"></i></button></li>`; };
const now = c => got.has(c.id) ? 'In your collection' : c.price == null ? '' : usd(c.price);
function lead() {
  const l = shown(), left = l.filter(c => !got.has(c.id)), sum = left.reduce((a, c) => a + (c.price ?? 0), 0), on = day && new Date(`${day}T12:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  $('#lead').textContent = !l.length ? 'Your wish list, made for card shows.' : [left.length ? `${some(left.length, 'card')} to find${sum ? `, ${usd(sum)} at market prices${on ? ` of ${on}` : ''}` : ''}.` : 'Everything on your list is found.', got.size ? `${some(got.size, 'card')} found today.` : ''].filter(Boolean).join(' ');
}
// It comes in parts, set by set, so thousands of wishes are no more work than a few. After a change as many are there as before.
const PART = 120; let last = '', sets = [], at = 0, drawn = rowsBefore(); const end = new IntersectionObserver(l => { if (l.at(-1).isIntersecting) further(); }, { rootMargin: '1500px' });
function further(least = drawn + PART) {
  let html = ''; for (; at < sets.length && drawn < least; at++) { drawn += sets[at][0]; html += sets[at][1]; } $('#list').insertAdjacentHTML('beforeend', html); if (drawn > PART) keepRows(drawn);
  for (const i of $$('img[data-v]')) { const src = i.dataset.v; delete i.dataset.v; find(src).then(p => { if (p && i.isConnected) i.src = p.src; }); }
  end.disconnect(); if (at < sets.length) end.observe($('#list').lastElementChild);
}
addEventListener('beforeprint', () => { if (at < sets.length) further(Infinity); });
function draw() {
  if (!cards.size && wish.list().length && !fresh && !failed) { $('#lead').textContent = 'Loading…'; $('#list').innerHTML = last = ''; return; } // the first time here: nothing yet, so nothing moves when they come
  const all = shown(), text = $('#q').value.trim(), l = text ? all.filter(c => fits(c, text)) : all; $('#find').hidden = all.length < 7; lead();
  const pieces = l.length ? bySet(l).map(s => [s.cards.length, `<section class="set"><h2>${esc(s.set)}<small>${some(s.cards.length, 'card')}</small></h2><ul>${s.cards.map(row).join('')}</ul></section>`])
    : [[0, `<p class="none">${text ? 'Nothing on your list fits that.' : wish.list().length ? fresh ? 'These cards aren’t in the list of cards any more.' : '' : 'It’s empty. Open a card you’re after and press “Add to wish list”. Every card you do that with is here when you need it.'}</p>${text || wish.list().length ? '' : '<p class="find"><a class="big" href="./">Find a binder</a></p>'}`]], html = pieces.map(x => x[1]).join('');
  if (html === last) return; last = html; const before = Math.max(drawn, PART); sets = pieces; at = drawn = 0; $('#list').innerHTML = ''; further(before);
}
$('#q').addEventListener('input', draw);
$('#list').addEventListener('click', e => {
  const li = e.target.closest('[data-id]'), c = cards.get(li?.dataset.id); if (!c) return; if (e.target.closest('.see')) return show(c); if (!e.target.closest('.tick')) return;
  // One more of it. A card someone has already gets another copy; taken back, everything is as it was.
  if (got.has(c.id)) { const n = got.get(c.id); got.delete(c.id); if (n) setCopies(c.id, n); else have.mark(c, false); wish.mark(c, true); } else { have.list(); copies(); const n = copiesOf(c); got.set(c.id, n); have.mark(c, true); if (n) setCopies(c.id, n + 1); wish.mark(c, false); }
  const on = got.has(c.id); li.classList.toggle('got', on); $('.tick', li).setAttribute('aria-pressed', on); $('.now', li).textContent = now(c); last = ''; lead();
});

// ── one picture, larger ── The better scan when there's internet, the kept one until then.
const box = $('#large');
function show(c) {
  if (!c.img) return; const i = $('img', box), from = $(`[data-id="${CSS.escape(c.id)}"] img`); i.src = from?.currentSrc || from?.src || c.img; $('figcaption', box).textContent = `${label(c)}, ${c.set}`; box.showModal(); history.pushState({ large: true }, ''); box.dataset.id = c.id;
  const [src, st] = c.img.split('#'); find(large(src) + (st ? `#${st}` : '')).then(p => { if (p && box.open && box.dataset.id === c.id) i.src = p.src; });
}
box.addEventListener('close', () => { if (history.state?.large) history.back(); }); box.addEventListener('click', () => box.close()); addEventListener('popstate', () => { if (box.open) box.close(); });

// ── without internet ──
const sw = navigator.serviceWorker, keep = $('#keep'), PICTURES = 'want-pictures', MOST = 1000; let busy = false;
const say = (text, { done = false, button = '', p = null } = {}) => { keep.hidden = false; keep.classList.toggle('done', done); $('p', keep).textContent = text; const b = $('button', keep); b.hidden = !button; b.textContent = button; $('.bar', keep).hidden = p == null; if (p != null) keep.style.setProperty('--p', p); };
const offer = () => say('Halls often have no reception. Save the list with its pictures on this device, and it opens without internet.', { button: 'Save for offline' }), ready = missing => say(!navigator.onLine ? 'No internet, still works' : missing ? `Saved for offline, without ${some(missing, 'picture')}` : 'Saved for offline', { done: true, button: 'Remove' });
// The scan itself and the logos drawn on it.
const parts = c => { if (!c.img) return []; const [url, v = ''] = c.img.split('#v='); return [url, ...(v ? layersOf(v).filter(l => l.name === 'logo').map(l => logoAt(l.words)) : [])]; };
const ask = (to, data) => new Promise(done => { const { port1, port2 } = new MessageChannel(), t = setTimeout(done, 30_000, false); port1.onmessage = e => { clearTimeout(t); done(e.data === true); }; to.postMessage(data, [port2]); });
async function save(quiet) {
  if (busy) return; busy = true;
  try {
    if (!quiet) say('Saving the page…', { p: .02 }); const r = await sw.register('sw.js'), on = await Promise.race([sw.ready, new Promise((_, no) => setTimeout(no, 60_000, Error('It took too long.')))]);
    const box = await caches.open(PICTURES), there = new Set((await box.keys()).map(q => q.url)), list = shown().filter(c => !got.has(c.id)), want = new Set(list.slice(0, MOST).flatMap(parts)), todo = [...want].filter(u => !there.has(u)); let n = 0, bad = Math.max(0, list.length - MOST);
    for (const u of there) if (!want.has(u)) await box.delete(u);
    // Four at a time, like a page of a binder would ask for them.
    await Promise.all(Array.from({ length: 4 }, async () => { for (let u; u = todo.pop();) { if (!await ask(on.active, { save: u, or: other(u) })) bad++; n++; if (!quiet) say(`Saving pictures, ${count(n)} of ${count(n + todo.length)}`, { p: n / (n + todo.length) }); } }));
    ready(bad); return r;
  } catch (e) { console.warn(e); if (quiet) ready(); else say('Saving didn’t work. Is there room left on this device?', { button: 'Try again' }); } finally { busy = false; }
}
async function remove() { try { for (const r of await sw.getRegistrations()) await r.unregister(); for (const k of await caches.keys()) if (k.startsWith('want-')) await caches.delete(k); } catch (e) { console.warn(e); } offer(); }
$('button', keep).addEventListener('click', () => keep.classList.contains('done') ? remove() : save());
const isKept = async () => !!(await sw.getRegistration())?.active;
for (const e of ['online', 'offline']) addEventListener(e, async () => { if (sw && !busy && await isKept().catch(() => false)) ready(); if (e === 'online') start(); });

// ── start ──
const back = location.hash.match(/^#from=(.*)$/); if (back) { let to = ''; try { to = decodeURIComponent(back[1]); } catch {} const u = new URL(to || './', document.baseURI); $('#instead').hidden = false; $('#instead a').href = u.origin === location.origin ? u.href : './'; history.replaceState(null, '', location.pathname); }
let turn = 0;
async function start() {
  const me = ++turn, ids = wish.list(); failed = false; have.list(); copies(); draw(); if (cards.size) await standing(ids); // with the list, so nothing moves down later
  if (ids.length) try {
    const { cardsWith } = await lazy(() => import('./findcards.js')), { index } = await lazy(() => import('./app/data.js')), l = await cardsWith(ids); if (me !== turn) return;
    const all = l.map(c => brief(c, rarityOf(c)?.[1] ?? c.rarity)); fresh = true; day = index.home.asOf.slice(0, 10); for (const c of all) cards.set(c.id, c); store.set('binder-want', JSON.stringify({ day, cards: all })); await standing(ids); if (me !== turn) return; draw();
  } catch (e) { if (me !== turn) return; console.warn(e); if (!cards.size) { failed = true; draw(); $('#lead').textContent = 'The cards didn’t load. Please open this page again when there’s internet.'; return; } }
  if (await standing(ids) && navigator.onLine && fresh) await save(true);
}
// The box about using it without internet: is the page kept on this device?
async function standing(ids) { try { if (!sw || !globalThis.caches || busy) return false; if (await isKept()) { ready(); return true; } if (ids.length && keep.hidden) offer(); } catch (e) { console.warn(e); } return false; }
have.watch(draw); wish.watch(start);
globalThis.fits = true; try { sessionStorage.removeItem('binder-again'); } catch {}
await start();
const cloud = JSON.parse($('#cloud')?.textContent || 'null'); if (cloud && store.get(SESSION)) lazy(() => import('./account.js')).then(m => m.account({ cloud, redraw: start })).catch(console.warn);
