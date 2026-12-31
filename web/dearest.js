// "The most expensive …" (dearest.html, build/dearest.js): the whole list is in the page. This fetches the pictures, puts it in another order for one of each card, says how much of it is someone's own, and keeps which binders are ticked to stand side by side (side.js).
// The address says what's on: ?one, and for the comparison ?pick=set=skyridge,p=charizard or ?of=set.
import { $, $$, calm, play } from './app/base.js';
import { aim, cover, full, put, sharpen, watch } from './crop.js';
import { facts, owned, placed, unpacked, worth } from './dear.js';
import { lazy, style } from './get.js';
import { have, lost } from './pages.js';
import { address, marked, other } from './pictures.js';

const root = document.documentElement, page = $('#page'), list = $('#ranks'), side = $('#side'), h1 = $('h1'), what = page.dataset.what, small = matchMedia('(max-width:699px)'), MOST = 6;
const rows = $$(':scope>li', list).map(li => ({ li, a: $('a', li), art: $('.art', li), key: `${what}=${li.dataset.k}`, i: +li.dataset.i, name: $('b', li).textContent, ...unpacked(li.dataset.v) })), byLi = new Map(rows.map(r => [r.li, r])), names = { all: [h1.textContent, document.title], one: [h1.dataset.one, document.title.replace(h1.textContent, h1.dataset.one)] };
let one = false, mine = new Map(), now = rows, y = 0;

// ── pictures ── A row shows the art of its dearest card, the first three have it behind their cards, softened.
const winOf = r => r.win ??= (r.art.dataset.p ?? '').split(',').slice(1).map(Number), large = r => now.indexOf(r) < 3, shape = r => large(r) ? (r.art.clientWidth || 3) / (r.art.clientHeight || 1) : small.matches ? 62 / 52 : 108 / 64;
const show = r => { const p = r.art.dataset.p; if (p && !r.art.put) put(r.art, { src: p.split(',')[0], at: cover(winOf(r), shape(r)), v: r.art.dataset.v }); };
const shaped = l => { for (const r of l) if (r.art.put) aim(r.art, cover(winOf(r), shape(r))); };
for (const box of $$('.fan>i', list)) {
  const { p, v } = box.dataset, img = $('img', box), src = address(full(p)); box.put = { src: p, at: [0, 0, 1000], v };
  if (v) img.src = marked(src, v); else if (img.complete && !img.naturalWidth && img.loading !== 'lazy' && other(src)) img.src = other(src); // it failed before this script was there
}
watch(rows.map(r => r.li), (li, on) => { if (on) show(byLi.get(li)); }, seen => { const l = seen.map(li => byLi.get(li)); for (const r of rows) r.art.seen = false; for (const r of l) { r.art.seen = true; for (const i of $$('.fan>i', r.li)) i.seen = large(r); } sharpen(l.flatMap(r => large(r) ? $$('.fan>i', r.li).slice(0, now[0] === r ? 5 : 3) : [r.art])); });
small.addEventListener('change', () => shaped(rows)); let width = innerWidth; addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; shaped(now.slice(0, 3)); } });

// ── the order ──
const sumOf = (r, v) => { r.sumAt ??= $('em', r.li).firstChild; r.sumAt.data = worth(v); };
function fill(r) {
  // The first three say both, what's in it and what someone has of it; a row has room for one.
  const box = $('.say', r.li), says = $$('small', box), own = mine.get(r.key)?.[one ? 'one' : 'all'], em = $('em', r.li), top = large(r), lines = [...(top || !own ? [facts(r, one)] : []), ...(own ? [owned(r, ...own, one, !top)] : [])];
  for (const s of says.slice(lines.length)) s.remove(); for (const [i, t] of lines.entries()) { const s = says[i] ?? box.appendChild(document.createElement('small')), has = own && i === lines.length - 1; s.textContent = t; s.className = has ? own[0] >= r.cards ? 'has all' : 'has' : ''; if (has) s.style.setProperty('--p', own[0] / r.cards); }
  let left = $('small', em); if (own?.[0] && own[0] < r.cards) { left ??= em.appendChild(document.createElement('small')); left.textContent = `${worth(own[1])} to go`; } else left?.remove();
}
const run = (r, to) => { const t0 = performance.now(), turn = r.turn = (r.turn ?? 0) + 1, step = t => { if (r.turn !== turn) return; const k = Math.min(1, (t - t0) / 700); sumOf(r, k < 1 ? Math.max(100, to * (1 - (1 - k) ** 3)) : to); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); };
function order(moved = false) {
  const before = moved && !calm.matches ? new Map(rows.map(r => [r, r.li.getBoundingClientRect()]).filter(([, b]) => b.bottom > -300 && b.top < innerHeight + 300)) : null, was = now.slice(0, 3);
  now = placed(rows, one).map(p => Object.assign(byLi.get(p.li), { value: p.value, cards: p.cards, place: p.place, share: p.share }));
  list.append(...now.map(r => r.li)); for (const r of now) { $('.no', r.li).textContent = r.place; r.li.style.setProperty('--w', r.share.toFixed(4)); sumOf(r, r.value); fill(r); }
  shaped(new Set([...was, ...now.slice(0, 3)]));
  [h1.textContent, document.title] = names[one ? 'one' : 'all']; for (const b of $$('.what button')) b.setAttribute('aria-pressed', (b.dataset.one === '1') === one); for (const a of $$('.kinds a')) a.href = a.getAttribute('href').split('?')[0] + (one ? '?one' : ''); for (const e of $$('[data-all]', page)) e.hidden = one;
  if (!before) return; const l = now.map(r => [r, r.li.getBoundingClientRect()]).filter(([, b]) => b.bottom > 0 && b.top < innerHeight);
  for (const [r, b] of l) { const a = before.get(r); if (a) play(r.li, [{ translate: `${a.left - b.left}px ${Math.max(-500, Math.min(500, a.top - b.top))}px` }, { translate: '0 0' }], { duration: 520, fill: 'none' }); else play(r.li, [{ opacity: 0, translate: '0 22px' }, { opacity: 1, translate: '0 0' }], { duration: 380, fill: 'none' }); } for (const r of now.slice(0, 3)) run(r, r.value);
}
$('.what').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || (b.dataset.one === '1') === one) return; one = !one; history.replaceState(history.state, '', location.pathname + (one ? '?one' : '')); order(true); });

// ── someone's own ──
let turn = 0; async function own() {
  const ids = have.list(), my = ++turn; if (!ids.length) { if (mine.size) { mine = new Map(); rows.forEach(fill); } return; }
  try { const m = await lazy(() => import('./dearown.js')), got = await m.ownOf({ what, rows, ids }); if (my === turn) { mine = got; rows.forEach(fill); } } catch (e) { console.warn(e); }
}
have.watch(own); let due; addEventListener('kept', e => { if (e.detail === 'binder-have') { clearTimeout(due); due = setTimeout(own, 80); } });

// ── ticks ── kept for this tab, over all five pages
const TICKS = 'binder-ticks'; let ticks = []; try { const l = JSON.parse(sessionStorage.getItem(TICKS)); if (Array.isArray(l)) ticks = l.filter(k => typeof k === 'string' && /^\w+=[\w-]+$/.test(k)).slice(0, MOST); } catch {}
const tray = document.createElement('div'); tray.id = 'tray'; tray.setAttribute('role', 'group'); tray.setAttribute('aria-label', 'Side by side'); tray.innerHTML = '<button type="button" class="off" aria-label="Clear"></button><button type="button" class="go"></button>'; page.after(tray);
const circle = document.createElement('button'); circle.type = 'button'; circle.className = 'tick'; circle.innerHTML = '<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></i>';
for (const r of rows) { r.tick = circle.cloneNode(true); r.tick.setAttribute('aria-label', `Compare ${r.name}`); r.li.append(r.tick); }
function tell() {
  try { sessionStorage.setItem(TICKS, JSON.stringify(ticks)); } catch {} const on = new Set(ticks); for (const r of rows) r.tick.setAttribute('aria-pressed', on.has(r.key));
  const b = $('.go', tray); tray.classList.toggle('up', ticks.length > 0); if (ticks.length) { b.textContent = ticks.length > 1 ? `Compare these ${ticks.length}` : 'Tick another'; b.disabled = ticks.length < 2; }
}
list.addEventListener('click', e => { const b = e.target.closest('.tick'); if (!b) return; const { key } = byLi.get(b.parentElement); ticks = ticks.includes(key) ? ticks.filter(k => k !== key) : [...ticks, key].slice(-MOST); tell(); });
$('.off', tray).addEventListener('click', () => { const first = rows.find(r => ticks.includes(r.key)); ticks = []; tell(); first?.tick.focus({ preventScroll: true }); });
$('.go', tray).addEventListener('click', () => forth(`?pick=${ticks.join(',')}${one ? '&one' : ''}`));

// ── the comparison ── has the page to itself. Back, and both arrows, lead to the list where it was. Someone who came straight here from another page of the site goes back there with the arrow (its own script, build/bar.js), from anywhere else to the list.
const guest = document.referrer.startsWith(location.origin + '/') && !/^\/compare\b/.test(new URL(document.referrer).pathname) && document.referrer.split(/[?#]/)[0] !== location.href.split(/[?#]/)[0];
const compares = () => /[?&](pick|of)=/.test(location.search), plainly = e => !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.button;
const forth = to => { y = scrollY; history.pushState({ list: true }, '', location.pathname + to); view(true); };
function back() { if (history.state?.list) history.back(); else { history.pushState(null, '', location.pathname + (/[?&]one(?=[&=]|$)/.test(location.search) ? '?one' : '')); view(true); } }
$('.any').addEventListener('click', e => { if (plainly(e)) { e.preventDefault(); forth(`?of=${what}${one ? '&one' : ''}`); } });
document.addEventListener('click', e => { if (compares() && (history.state?.list || !guest) && plainly(e) && e.target.closest?.('.goback,.back')) { e.preventDefault(); e.stopImmediatePropagation(); back(); } }, true);
let kit; async function view(moved = false) {
  if (!compares()) {
    const was = root.dataset.view; delete root.dataset.view; side.hidden = true; const next = /[?&]one(?=[&=]|$)/.test(location.search); if (next !== one || !moved && next) { one = next; order(); } else document.title = names[one ? 'one' : 'all'][1];
    delete root.dataset.sort; tell(); if (was && moved) { shaped(now.slice(0, 3)); scrollTo({ top: y, behavior: 'instant' }); requestAnimationFrame(() => scrollTo({ top: y, behavior: 'instant' })); } return;
  }
  root.dataset.view = 'side'; side.hidden = false; if (moved) scrollTo({ top: 0, behavior: 'instant' });
  try { kit ??= Promise.all([lazy(() => import('./side.js'), moved), style(new URL('side.css', import.meta.url))]).then(([m]) => m.sideBySide({ box: side, what, back, picked: l => { ticks = l.slice(0, MOST); } })); (await kit).show(moved); }
  catch (e) { console.error(e); kit = null; side.innerHTML = '<p class="wrap lost" role="status"></p>'; side.firstChild.textContent = lost('The comparison didn’t load. Please reload the page to try again.'); }
}
addEventListener('popstate', () => view(true));

// ── one of them ── most-expensive-master-sets#skyridge: straight to its row, which lights up.
function find() {
  const slug = decodeURIComponent(location.hash.slice(1)), r = slug && !compares() && rows.find(r => r.li.dataset.k === slug); if (!r) return; const go = () => r.li.scrollIntoView({ block: 'center', behavior: 'instant' }); go(); requestAnimationFrame(() => { go(); requestAnimationFrame(go); });
  if (!calm.matches) play(r.li, [{ filter: 'brightness(2.2)' }, { filter: 'none' }], { duration: 1400, delay: 150, fill: 'none' });
}
addEventListener('hashchange', find);
{ const nav = $('.kinds'), a = $('[aria-current]', nav); nav.scrollLeft = a.offsetLeft - nav.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2; }
now = rows; rows.forEach((r, i) => Object.assign(r, { place: +$('.no', r.li).textContent, cards: r.n, value: r.sum })); tell(); view(); if (!/^(reload|back_forward)$/.test(performance.getEntriesByType('navigation')[0]?.type)) find(); setTimeout(own, 60);
globalThis.fits = true; try { sessionStorage.removeItem('binder-again'); } catch {} // the scripts fit together (build/again.js)
