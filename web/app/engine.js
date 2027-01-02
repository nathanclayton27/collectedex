// What the app does, whatever it looks like: routes, the binder with its page turns, the list, the opened card and the ticks.
// look.js brings the scenes and motion, glass.js the 3D pages. They only put data-attributes in their markup; the clicks are handled here.
import { lazy } from '../get.js';
import { layout } from '../calc.js';
import { have, wish as wants } from '../pages.js';
import { nowOf } from '../moved.js';
import { cameFrom, CONDITIONS, rel, shops as shopsOf } from '../shops.js';
import { closeJoined, joinedOpen, openJoined, showFrames } from './joined.js';
import { $, $$, app, calm, clamp, copyText, count, dlg, esc, flicked, icon, limit, mix, offerTour, ownSwipe, phone, picture, S, signs, slim, spring, store, tell, usd, total } from './base.js';
import { binderOf, byDate, byId, cardIn, choose, emblem, factsOf, findBinder, index, keepPin, load, narrow, oldest, owned, pin, pinned, pinsAgain, setPrizes, shelfLook, shelve, shelved, slotPages, sparesIn, sparesOf, symbolOf, tagOn, titleOf, worth } from './data.js';
import { close as closeSizes, onSize, sizeFrom, sizeName, sizeShown } from './sizes.js';
import { drawMarker, holdCard, markBar, markMany, markOne, markSwitch, startMarking, useMarking } from './marking.js';
import { hiddenOpen, isHidden, openHidden, refreshHidden, shutHidden, tileOf } from './hidden.js';
import { buyOpen, isBuy, missingIn, openBuy, shutBuy } from './buyrest.js';
import { badge, legend, meaning, rarity, rarityOf, spelled, symbolsOf } from './symbols.js';

import { rest } from './base.js';
import { lean, listen } from './lean.js';
import { FRONT_ABOUT, frontTitle, hasDoor, keyIn, pathOf, PLACES, titleFor } from '../share.js';
import { wordsUnder } from './words.js';
import { keepMade, newId } from '../made.js';
import { copies, copiesOf, forget, MANY, remember, setCopies, watch as watchCopies } from '../copies.js';
let look;
export const useLook = l => { look = l; };

// What's asked for while something moves isn't lost: the latest wish runs as soon as it can.
let wish = null, watching = 0; const chores = new Set();
const mind = () => { watching ||= setInterval(() => { for (const f of chores) { if (S.busy) return; chores.delete(f); f(); } if (S.busy) return; clearInterval(watching); watching = 0; const w = wish; wish = null; w?.(); }, 40); };
function soon(f) { wish = f; mind(); }
// What the page itself has to do, because the window has another size or someone went back: all of it, and nobody's wish is lost over it.
function chore(f) { chores.add(f); mind(); }

// ── pages ──
// The width is asked for once, and again after a change of size: asking makes the browser lay out the page at once.
let across = null; addEventListener('resize', () => { across = null; }); new ResizeObserver(() => { across = app.clientWidth; }).observe(app);
export const sides = () => (across ??= app.clientWidth) >= 860 ? 2 : 1;
// The binder's pages: lists of cards, with null for a pocket that stays empty so the pieces of one card lie together.
const cut = new WeakMap();
export function pagesOf(b) { let p = cut.get(b.cards); if (p?.cols !== S.cols || p.rows !== S.rows) cut.set(b.cards, p = { cols: S.cols, rows: S.rows, list: b.slots && b.cards === b.every ? slotPages(b, S.cols, S.rows) : layout(b.cards, S.cols, S.rows) }); return p.list; }
export const pageCount = b => Math.max(1, pagesOf(b).length);
// The cards on a spread, and the spread a card is on.
export function cardsOn(b, s) { const k = sides(), first = s * k - 1; return pagesOf(b).slice(Math.max(0, first), Math.max(0, first + k)).flat().filter(Boolean); }
const spreadOf = (b, c) => Math.max(0, Math.floor((pagesOf(b).findIndex(p => p.includes(c)) + 1) / sides()));
// The first page has the binder's name and figures. It lies beside the first cards, and where one page is shown at a time (phone) it comes before them.
function leaves(b) {
  const list = Array.from({ length: pageCount(b) }, (_, i) => i);
  if (sides() === 1) return b.cards.length ? ['title', ...list] : ['title'];
  list.unshift('title'); if (list.length % 2) list.push('end');
  return list;
}
export const spreads = b => leaves(b).length / sides();
// Marking and the panels are about cards: they don't go back to a first page without any. After a filter, someone who was looking at cards goes on with cards.
const least = () => sides() === 1 && (S.marking || S.paper || S.poster) && S.b.cards.length ? 1 : 0, top = () => sides() === 1 && S.spread ? 1 : 0;

// Marks what's missing, for someone who keeps track: from their first tick on, in every binder.
const lacks = c => have.any() && !owned(c);
// What a pocket shows: the card's picture, or while Print is open a paper card for one that's missing (paper.js).
export const faceOf = c => S.paper?.keyOf(c) ?? c.img;
const wordsOf = c => [c.name, c.no, c.set, rarityOf(c)?.[1], c.variant, usd(c.price), owned(c) ? 'you have it' : lacks(c) ? 'you don’t have it yet' : ''].filter(Boolean).join(', ');
function pocket(c, behind) {
  // A free slot, at the end of the binder or before a stitched picture: the card behind it shows through, faintly. It's not a button.
  if (!c) return behind?.img ? `<span class="pocket empty gap" data-behind="${esc(behind.id)}" aria-hidden="true"><img crossorigin="anonymous" src="${esc(behind.img)}" alt="" draggable="false"></span>` : '<span class="pocket empty"></span>';
  const sheet = S.paper?.keyOf(c); if (sheet) return `<button class="pocket paper${owned(c) ? ' have' : ''}" data-card="${esc(c.id)}" data-paper="${esc(sheet)}" aria-label="${esc(wordsOf(c))}, prints as a paper card"><img alt="" draggable="false"><i class="tick" aria-hidden="true"></i></button>`;
  const there = c.img && !(Date.now() - c.failed < 20000), src = there && look.flat?.() && c.page ? c.page : c.img;
  return `<button class="pocket${owned(c) ? ' have' : lacks(c) ? ' lack' : ''}" data-card="${esc(c.id)}" data-foil="${c.foil}" style="--foil-clip:${c.clip}" aria-label="${esc(wordsOf(c))}">${there ? `<img crossorigin="anonymous" src="${esc(src)}" alt="${esc([c.name, c.no, c.set].filter(Boolean).join(', '))}" draggable="false">` : `<span class="nopic"><b>${esc(c.name)}</b>${esc(c.set)}${c.no ? `<br>${esc(c.no)}` : ''}</span>`}<i class="tick" aria-hidden="true"></i>${badge(c, S.prints)}</button>`;
}
// The card that will be at the same place once this page has been turned over: on the next right page, or for a left page on the one before it. Under the first left page lies the one with the name: nothing shows through.
function behind(b, p, i) {
  const all = pagesOf(b); if (sides() === 1) return all[p + 1]?.[i];
  return all[p % 2 ? p - 2 : p + 2]?.[i];
}
function pageHTML(b, p) {
  if (p === 'title') return `<div class="page title${sides() === 1 ? ' solo' : ''}"${sides() === 1 && b.lamp ? ` style="--paper:${b.lamp}"` : ''}>${look.titlePage(b)}</div>`;
  if (p === 'end') return `<div class="page end">${look.endPage(b)}</div>`;
  const list = pagesOf(b)[p] ?? [];
  return `<div class="page" data-p="${p}"><div class="grid">${Array.from({ length: S.cols * S.rows }, (_, i) => pocket(list[i], !list[i] && behind(b, p, i))).join('')}</div></div>`;
}
export function spreadEl(b, s) {
  const el = document.createElement('div'), k = sides();
  el.className = 'spread'; el.innerHTML = leaves(b).slice(s * k, s * k + k).map(p => pageHTML(b, p)).join('');
  tallies(b, el); wishWords(b, el); // whole before it's seen: what comes later moves the rest
  S.paper?.fill(el); return el;
}

// ── turning ── `set(t)` of a turn runs 0 → 1, driven by a spring or by the finger.
export let turning = null;
let queued = 0;
function beginTurn(dir, next = S.spread + dir) {
  const b = S.b, book = $('.book', app);
  if (!book || S.mode === 'list' || S.busy || turning || next < least() || next >= spreads(b)) return null;
  cheers?.hush(); const from = $('.spread', book), to = spreadEl(b, next);
  book.append(to);
  turning = { had: from.contains(document.activeElement), dir, next, from, to, t: 0, fx: look.turn({ book, from, to, dir, next, binder: b }) };
  turning.fx.set(0);
  return turning;
}
async function endTurn(done, v = 0) {
  const u = turning; if (!u || u.ending) return; u.ending = true; u.lands = done;
  // Quick repeated turns: cut the settling short and go on with the next page.
  u.spring = spring(u.t, done ? 1 : 0, t => { u.fx.set(u.t = t); if (!u.waits) drawPlace(); if ((queued || goal !== null && goal !== u.next) && Math.abs(t - (done ? 1 : 0)) < .35) u.spring?.stop(); }, { eps: .003, ...look.turnSpring, v });
  await u.spring;
  if (turning !== u) return; // redrawn, or finished by the next swipe
  finish(u, done); if (goal === S.spread) goal = null; refresh();
  if (queued) { const d = queued; queued = 0; if (S.view === 'binder') turn(d); } else if (goal !== null) goTo(goal); else look.lying?.();
}
// The first card of the open pages goes with this entry of the browser's history, so a reload or Forward finds it again.
let first = null;
function keepSpread() { if (S.view !== 'binder' || dlg.open) return; first = S.spread ? cardsOn(S.b, S.spread)[0]?.id ?? null : null; if ((history.state?.first ?? null) !== first) history.replaceState({ ...history.state, first }, ''); keepLast(); }
// The front page offers to go on from here (look.js). Not from a collection someone else shared.
function keepLast() { if (S.b?.key && !S.b.ids && !/^(n|foil)=/.test(S.b.key)) store.set('last', { key: S.b.key, name: titleOf(S.b), filter: { ...S.b.filter }, first }); }
const spreadOfFirst = id => { const c = id && S.b.cards.find(x => x.id === id); return c ? spreadOf(S.b, c) : 0; };
function finish(u, done) {
  u.t = done ? 1 : 0; u.fx.end(done); turning = null;
  if (!done) { u.to.remove(); return; }
  // Someone with a keyboard goes on from the first card of the new pages.
  u.from.remove(); S.spread = u.next; keepSpread(); if (u.had) ($('.pocket[data-card]', u.to) ?? $('.thread', app))?.focus({ preventScroll: true });
  if (!document.activeElement?.matches('.thread')) tell(() => $('[data-pages]', app)?.textContent ?? '');
}
// Someone swipes on while a page is still on its way: it lands at once, and the next one follows the finger.
function landNow() {
  const u = turning; if (!u?.ending && !u?.waits) return !u;
  queued = 0; goal = null; const done = u.ending ? u.lands : true; finish(u, done); u.spring?.stop(); refresh(); return true;
}
// The new pages' pictures are usually there already. If not, the turn waits for them, but not for long.
function runTurn(u, ms) { u.waits = true; drawPlace(); Promise.race([u.fx.ready, limit(ms)]).then(() => { if (turning === u) endTurn(true); }); }
export function turn(dir) {
  goal = null;
  if (turning) { if (turning.ending || turning.waits) { queued = dir; drawPlace(); } return; }
  const u = beginTurn(dir); if (u) return runTurn(u, 300);
  if (S.mode === 'pages' && !S.busy) look.nudge(dir);
}
// ── the page bar ── Click it or drag along it: the page number follows at once, and the book turns to that page in one go.
let goal = null, scrub = null;
export function goTo(s) {
  goal = clamp(s, least(), spreads(S.b) - 1); queued = 0;
  if (S.busy) { const to = goal; goal = null; soon(() => S.view === 'binder' && goTo(to)); return; }
  if (turning) { drawPlace(); return; }
  if (goal === S.spread) { goal = null; drawPlace(); return; }
  const u = beginTurn(Math.sign(goal - S.spread), goal); if (u) runTurn(u, 700); else goal = null;
}
// The page number, and where the bar's handle stands: at the page someone is heading for, else the open one.
function drawPlace() {
  const b = S.b, bar = $('.thread', app); if (!bar || !b) return;
  // While a page moves: where it's going after a click, or as far along as the hand has moved it.
  const u = turning, all = spreads(b), on = scrub?.s ?? goal ?? (u ? u.waits ? clamp(u.next + queued, 0, all - 1) : mix(S.spread, u.next, clamp(u.t)) : S.spread), at = Math.round(on), k = sides(), n = pageCount(b), first = at * k, nums = k === 2 ? [first, first + 1].filter(x => x >= 1 && x <= n) : [first];
  const text = b.cards.length && k === 1 && !at ? phone.matches ? `Summary · ${count(n)} page${n > 1 ? 's' : ''}` : 'Summary' : b.cards.length ? `Page${nums.length > 1 ? 's' : ''} ${nums.join('–')} of ${n}` : b.filter.own === 'no' && b.whole?.length ? 'Nothing is missing' : 'No cards here';
  for (const el of $$('[data-pages]')) if (el.textContent !== text) el.textContent = text;
  const sum = !u && $('[data-worth]', app); if (sum) { const w = worth(S.b), n = have.any() ? S.b.cards.filter(owned).length : 0, more = sparesOf(S.b); sum.innerHTML = !b.cards.length ? (b.filter.own === 'no' && b.whole?.length ? `You have all ${b.whole.length.toLocaleString('en-US')} ${w.what}` : '') : `${w.n.toLocaleString('en-US')} ${w.n === 1 ? w.what.replace(/s$/, '') : w.what} · ${total(w.total)}${w.part ? ` <span class="part">${w.part}</span>` : ''}${more ? ` <span class="part">${more}</span>` : n ? `<span class="yours"> · you have ${n.toLocaleString('en-US')}</span>` : ''}`; }
  bar.hidden = all < 2; bar.style.setProperty('--n', all); bar.style.setProperty('--at', all > 1 ? (on / (all - 1)).toFixed(4) : 0); bar.classList.toggle('by-hand', !!u && !u.waits && !scrub && goal === null);
  if (bar.now === at && bar.all === all) return; bar.now = at; bar.all = all; bar.closest('.foot')?.classList.toggle('at-start', at === (k === 1 && all > 1 ? 1 : 0)); // the first page with cards
  for (const [a, v] of [['valuemin', 1], ['valuemax', all], ['valuenow', at + 1], ['valuetext', text]]) bar.setAttribute('aria-' + a, v);
}
function follow(e) {
  const bar = scrub.bar, r = bar.getBoundingClientRect(), knob = $('i', bar).offsetWidth, n = spreads(S.b), s = clamp(Math.round((e.clientX - r.left - knob / 2) / (r.width - knob) * (n - 1)), 0, n - 1);
  if (s === scrub.s) return; scrub.s = s; drawPlace();
  // Fetch what's there while passing by, and turn once the finger rests.
  clearTimeout(scrub.rest); scrub.rest = setTimeout(() => goTo(s), 170);
  clearTimeout(scrub.fetch); scrub.fetch = setTimeout(() => { for (const c of cardsOn(S.b, s)) if (c.img) picture(faceOf(c)); }, 40);
}
app.addEventListener('pointerdown', e => { const bar = e.target.closest?.('.thread'); if (!bar || e.button || S.busy) return; try { bar.setPointerCapture(e.pointerId); } catch {} bar.classList.add('held-bar'); scrub = { bar, id: e.pointerId, s: -1 }; follow(e); });
app.addEventListener('pointermove', e => { if (scrub?.id === e.pointerId) follow(e); });
for (const ev of ['pointerup', 'pointercancel']) app.addEventListener(ev, e => { if (scrub?.id !== e.pointerId) return; const { bar, s, rest } = scrub; clearTimeout(rest); scrub = null; bar.classList.remove('held-bar'); goTo(s); });

function dragPages(book) {
  ownSwipe(book); const bar = $('.thread', app); if (bar) ownSwipe(bar);
  let x0, y0, id = null, on = false, end = false, lastX, lastT, v, wide, unhold = null;
  book.addEventListener('pointerdown', e => { if (e.button || on || S.busy || S.marking) return; x0 = lastX = e.clientX; y0 = e.clientY; id = e.pointerId; on = false; v = 0; lastT = e.timeStamp; unhold?.(); unhold = phone.matches && e.isPrimary && !turning && !S.paper ? holdCard(e, () => { id = null; }) : null; });
  book.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    if (e.pointerType === 'mouse' && !e.buttons) { up(e); return; } // let go outside the book
    const dx = e.clientX - x0; if (unhold && Math.hypot(dx, e.clientY - y0) > 9) { unhold(); unhold = null; }
    if (!on) {
      if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(e.clientY - y0)) return;
      if (!landNow() || S.busy) { id = null; return; }
      end = !beginTurn(dx < 0 ? 1 : -1); // past the first or last page
      on = true; wide = book.clientWidth; try { book.setPointerCapture(id); } catch {} book.classList.add('dragging');
    }
    if (end) { look.pull(dx); return; }
    v = mix(v, (e.clientX - lastX) / Math.max(1, e.timeStamp - lastT), .5); lastX = e.clientX; lastT = e.timeStamp;
    if (turning) turning.fx.set(turning.t = clamp(-dx * turning.dir / (wide * (sides() === 2 ? .8 : .9)))), drawPlace();
  });
  const up = e => {
    unhold?.(); unhold = null; if (e.pointerId !== id) return; id = null;
    if (!on) return; on = false; book.classList.remove('dragging');
    // A mouse drag ends in a click that must not open a card; a finger's doesn't.
    const mute = ev => { ev.stopPropagation(); ev.preventDefault(); };
    book.addEventListener('click', mute, true); setTimeout(() => book.removeEventListener('click', mute, true), 40);
    if (end) { end = false; look.pull(null); return; }
    if (e.timeStamp - lastT > 90) v = 0; // it rested before it let go
    const fast = -v * (turning?.dir ?? 1); if (turning) endTurn(turning.t > .42 && fast > -.3 || fast > .45, clamp(fast * 3, -4, 6));
  };
  book.addEventListener('pointerup', up); book.addEventListener('pointercancel', up);
  // Two fingers drawn together: all pages at once. Not while the browser shows the page enlarged, there they make it smaller again.
  let two = 0; const apart = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  book.addEventListener('touchstart', e => { two = e.touches.length === 2 && !on && !turning && !S.busy && !S.marking && !panelNow() && !(window.visualViewport?.scale > 1.01) ? apart(e.touches) : 0; if (two) id = null; }, { passive: true });
  book.addEventListener('touchmove', e => { if (two && e.touches.length === 2 && apart(e.touches) < two * .8) { two = 0; setPanel('far'); } }, { passive: true });
}

// ── the list ──
const SORT = { date: null, name: (a, b) => a.name.localeCompare(b.name), price: (a, b) => (a.price ?? -1) - (b.price ?? -1), have: (a, b) => owned(b) - owned(a) };
const ROWS = 150; // drawn at a time
function rowHTML(c) {
  const on = owned(c);
  return `<tr class="row${on ? ' got' : ''}"><td class="tk"><button data-tick="${esc(c.id)}" role="checkbox" aria-checked="${on}" aria-label="${esc(['I have', c.name, c.no, c.variant].filter(Boolean).join(' '))}"></button></td>
    <td class="cd"><button data-card="${esc(c.id)}">${c.img ? `<img crossorigin="anonymous" src="${esc(c.img)}" alt="" loading="lazy">` : '<span class="noimg"></span>'}<span><b>${signs(c.name)}</b> ${spelled(c.variant)}<small>${c.set === S.b.name ? '' : esc(c.set)}${c.no ? `<span${S.b.byNumber ? ' class="no"' : ''}>${c.set === S.b.name ? '' : ' · '}${esc(c.nr ?? c.no)}</span>` : ''}</small></span></button></td>
    <td class="dt">${esc(S.b.byNumber ? c.nr ?? c.no : c.date)}</td><td class="ty">${rarity(c) || esc(c.rarity)}</td><td class="pr">${c.price == null ? '–' : usd(c.price)}${c.odd ? `<abbr title="${esc(oddly(c))}">!</abbr>` : ''}</td><td class="by"><a href="${esc(shops(c)[0].url)}" target="_blank" rel="${rel(shops(c)[0])}" aria-label="${esc(`Buy ${c.name} at TCGplayer`)}">Buy</a></td></tr>`;
}
function sorted(b) { const by = SORT[S.sort.by]; return by ? [...b.cards].sort((x, y) => by(x, y) * S.sort.dir) : S.sort.dir < 0 ? [...b.cards].reverse() : b.cards; }
function listHTML(b) {
  const head = (key, name, cls) => `<th class="${cls}"${S.sort.by === key && !(key === 'date' && !byDate(b)) ? ` aria-sort="${S.sort.dir > 0 ? 'ascending' : 'descending'}"` : ''}><button data-sort="${key}">${name}</button></th>`;
  return `<div class="rows"><table aria-label="Cards"><thead><tr>${head('have', 'Have', 'tk')}${head('name', 'Card', 'cd')}${head('date', b.byNumber ? 'Number' : 'Released', 'dt')}<th class="ty">Rarity</th>${head('price', 'Price', 'pr')}<th class="by"><span class="sr">Buy</span></th></tr></thead><tbody></tbody></table></div><div class="sums"></div>`;
}
// Long lists are drawn as they're scrolled.
function fillList(el, b) {
  const list = sorted(b), body = $('tbody', el), box = $('.rows', el); let n = 0;
  const more = () => {
    while (n < list.length && (n === 0 || box.scrollTop + box.clientHeight > box.scrollHeight - 900)) { body.insertAdjacentHTML('beforeend', list.slice(n, n + ROWS).map(rowHTML).join('')); n += ROWS; }
  };
  box.addEventListener('scroll', more, { passive: true }); more(); if (!paperList) setTimeout(() => getPaperList().catch(() => {}), 1500); // the browser’s own print command doesn’t wait for it
  box.whole = () => { for (; n < list.length; n += ROWS) body.insertAdjacentHTML('beforeend', list.slice(n, n + ROWS).map(rowHTML).join('')); };
}
// On paper the list is sheets of its own (listprint.js). A whole set has a checklist (build/checklists.js), with the cards ticked that someone has.
const sheetOf = b => b.key.startsWith('set=') && b.byNumber && !b.soon && b.every.length > 1 && !Object.entries(b.filter).some(([k, v]) => v && k !== 'size' && k !== 'by') ? `checklist/${esc(b.slug)}#mine` : '';
let paperList = null; const getPaperList = () => lazy(() => import('../listprint.js'), true).then(async m => { await m.ready(); return paperList = m; });
const printList = () => lazy(() => import('../inside.js')).then(m => m.printable(() => listOut())).catch(() => true).then(ok => ok && listOut());
const listOut = () => getPaperList().then(async m => { if (S.mode !== 'list') return; m.put(sorted(S.b)); await Promise.race([Promise.all($$('#onpaper img').map(i => i.decode().catch(() => {}))), limit(900)]); print(); }).catch(e => { console.warn(e); print(); });
function drawSums(b) {
  const el = $('.list .sums', app); if (!el) return;
  const every = b.whole ?? b.cards, left = every.filter(c => !owned(c)), buy = left.reduce((a, c) => a + (c.price ?? 0), 0), worthy = every.reduce((a, c) => a + (c.price ?? 0), 0);
  const cash = n => n < .005 ? '$0' : total(n), more = sparesIn(every);
  el.innerHTML = [[`${every.length - left.length} of ${every.length}`, 'in your collection'], [cash(worthy - buy), `value of your cards${more ? `, ${more}` : ''}`], [cash(buy), 'value of missing cards']].map(([n, t]) => `<p><b>${n}</b> <span>${t}</span></p>`).join('') + (own.tcgplayer ? '<p class="paid">We may earn a commission when you buy through our links.</p>' : '') + (sheetOf(b) ? `<a href="${sheetOf(b)}" data-print>Print</a>` : '<button type="button" data-print>Print</button>');
}

// ── switches ── Shared by the bar of every binder.
export const farButton = (b, cls = 'far-it') => b?.cards?.length ? `<button type="button" class="${cls}" data-far aria-haspopup="dialog" title="Every page at once, with a search"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg><span>All pages</span></button>` : '';
export const viewSwitch = b => `<div class="views" role="group" aria-label="Show as"><button data-mode="pages">Pages</button><button data-mode="list">List</button>${farButton(b, 'far-in')}${b?.dex ? '<a href="wall" aria-label="All of them on one wall">Wall</a>' : ''}</div>${b?.dex || b?.slots ? '' : `
  <div class="views" role="group" aria-label="Which cards"><button data-prints="1">Every version</button><button data-prints="0">One per card</button></div>`}`;
const PIN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3.500h6l-.8 6.200 3.300 3.300v1.500h-11v-1.500l3.300-3.300z"/><path d="M12 14.500V21"/></svg>';
export const pinIcon = PIN;
const SHELF = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.500 4.500h4v15h-4zM8.500 4.500h4v15h-4zM13.700 5.700l3.700-1 3.900 14.400-3.700 1z"/></svg>';
const PRINTER = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 8.500v-5h10v5M7 17H4.500a1 1 0 0 1-1-1v-6.500a1 1 0 0 1 1-1h15a1 1 0 0 1 1 1V16a1 1 0 0 1-1 1H17M7 14h10v6.500H7z"/></svg>';
const CAMERA = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6.500L9.500 4h5L16 6.500h3.500a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V7.500a1 1 0 0 1 1-1z"/><circle cx="12" cy="12.500" r="3.600"/></svg>';
const PENCIL = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4.500L16.500 4a1.800 1.800 0 0 1 2.600 0l.9.9a1.800 1.800 0 0 1 0 2.600L8.500 19z"/></svg>';
const ownTool = b => b?.key?.startsWith('made=') ? `<a class="pin own-it" href="plan?b=${b.slug}" title="Change this binder">${PENCIL}<span>Edit</span></a>` : b?.key?.startsWith('plan=') ? '<button class="pin own-it" data-keep title="Save a copy as your own binder"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/></svg><span>Keep</span></button>' : '';
// Filling a binder together with others (/ours, ours.js): only where the site has that.
const TOGETHER = /"shared":true/.test($('#cloud')?.textContent), withOthers = b => TOGETHER && /^(p|set|artist|t|c|kind)=/.test(b?.key) && !b.large && !b.dex ? `ours#start=${b.key}` : ''; // as canShare() in ours-plan.js
const othersTool = b => withOthers(b) ? `<a class="pin with-it" href="${withOthers(b)}" title="Fill it together"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11.5a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.4zM2.5 19.5c.4-3.6 2.9-5.5 6.5-5.5s6.1 1.9 6.5 5.5M15.5 4.4a3.7 3.7 0 0 1 0 6.8M17.8 14.4c2.2.7 3.5 2.5 3.8 5.1"/></svg><span>Fill it together</span></a>` : '';
export const pinSwitch = () => `<div class="acts">${ownTool(S.b)}${markSwitch()}${othersTool(S.b)}<button class="pin" data-pin aria-pressed="false">${PIN}<span></span></button>${S.b.key.startsWith('plan=') ? '' : `<button class="pin on-shelf" data-shelf aria-pressed="false">${SHELF}<span></span></button>`}<button class="pin print-it" data-paper aria-pressed="${!!S.paper}" title="Print paper cards for the empty pockets">${PRINTER}<span>Print</span></button><button class="pin pic-it" data-poster aria-pressed="${!!S.poster}" title="Make a picture of this page to post">${CAMERA}<span>Picture</span></button></div>`;
// The size of a page. A choice made during a turn waits for its end.
export function setSize(cols, rows) {
  if (cols === S.cols && rows === S.rows) return;
  if (S.busy || turning) { setTimeout(setSize, 90, cols, rows); return; }
  const first = S.spread && cardsOn(S.b, S.spread)[0]; Object.assign(S, { cols, rows }); if (!S.b.size) store.set('size', sizeName(cols, rows)); if ((pinned(S.b) || shelfLook(S.b)) && !S.b.size) { S.b.filter.size = sizeName(cols, rows); keepPin(S.b); } /* on the shelf it's as tall as its pages */ S.spread = first ? spreadOf(S.b, first) : 0;
  redraw(() => {}).then(() => { look.resized($('.book', app)); sizeShown(); });
}
onSize(setSize); [S.cols, S.rows] = sizeFrom(store.get('size', 3));
const FILTER = { by: 'Order', line: 'Which Pokémon', form: 'Form', era: 'Era', kind: 'Kind of card', own: 'Have or missing' };
const OWN = [['', 'Have and missing'], ['no', 'Missing only'], ['yes', 'Have only']];
export const filterRow = b => Object.entries({ ...b.choices, ...(have.any() && !b.ids && { own: OWN }) }).map(([k, list]) => k === 'frame'
  ? `<button type="button" role="switch" class="sw" data-frame aria-checked="${!!b.filter.frame}">${esc(list[0][1])} <i aria-hidden="true"></i></button>` : k === 'line'
  ? `<div class="views" role="group" aria-label="${FILTER[k]}">${list.map(([v, t]) => `<button data-filter="line" data-value="${v}" aria-pressed="${(b.filter.line ? '1' : '') === v}">${esc(t)}</button>`).join('')}</div>`
  : `<label class="pick"><span class="sr">${FILTER[k]}</span><select data-filter="${k}">${list.map(([v, t]) => `<option value="${esc(v)}"${(b.filter[k] || '') === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`).join('');
// Only the symbols on the open pages are explained. The line keeps its height, so nothing jumps when it's empty.
export const legendRow = () => S.marking ? markBar() : `<div class="under"><ul class="legend" aria-label="What the symbols mean"></ul>${offerTour(have.any())}<button class="pic-it low" data-poster aria-label="Picture of this page to post">${CAMERA}<span aria-hidden="true">Picture</span></button>${S.b?.filter.own === 'no' && !S.b.ids && S.b.cards?.length ? '<button type="button" class="left" data-wish-all></button>' : ''}${S.b?.hidden?.length ? `<button type="button" class="left" data-hidden aria-haspopup="dialog">${count(S.b.hidden.length)}<span> prize and staff card${S.b.hidden.length > 1 ? 's' : ''}</span> hidden</button>` : ''}</div>`;
function drawLegend() {
  const el = $('.legend', app); if (!el || turning) return;
  const html = legend($$('.book .spread .pocket[data-card]:not(.paper)', app).map(p => byId.get(p.dataset.card)), S.prints);
  if (el.innerHTML !== html) el.innerHTML = html;
}
// The tab's title, and for search engines the binder's own address and what's in it.
const meta = q => document.querySelector(`meta[name=${q}]`), about = meta('description')?.content, called = document.title, begun = keyIn(location.pathname.slice(new URL('.', document.baseURI).pathname.length)); // the binder this page was made for, with its own title and description (build/written.js)
const words = wordsUnder(app, { begun, root: new URL('.', document.baseURI).pathname, front: frontTitle(meta('site')?.content ?? '') });
function named(b) {
  const site = meta('site').content, domain = meta('domain')?.content; const plain = b && titleOf(b) === b.name && !b.ids; document.title = !b ? frontTitle(site) : plain && b.key === begun ? called : `${plain ? titleFor(b) : titleOf(b)} · ${site}`;
  if (meta('description')) meta('description').content = b ? `${titleOf(b)}: ${b.now?.count ?? b.count} Pokémon cards in ${b.now?.printings ?? b.printings} versions on binder pages, with today’s prices.` : FRONT_ABOUT; if (b && b.key === begun && about) meta('description').content = about;
  if (domain) { let l = document.querySelector('link[rel=canonical]'); if (!l) { l = document.createElement('link'); l.rel = 'canonical'; document.head.append(l); } l.href = `https://${domain}/${b && !b.ids ? pathOf(b.key) : ''}`; }
  visit(b ? b.ids ? '/collection-as-binder' : `/${pathOf(b.key)}` : '/');
}
// Tells the visit counter which binder was opened, if there is a counter (site/settings.json, build/build.js).
let toldOf; const visit = path => { if (path !== toldOf) window.visit?.(toldOf = path); }; // drawn twice, told once
async function redraw(change) {
  if (S.busy) { soon(() => S.view === 'binder' && redraw(change)); return; }
  if (turning && !landNow()) return;
  const top = app.scrollTop, a = document.activeElement?.closest?.('[data-mode],[data-prints],[data-sort],[data-filter],[data-frame],[data-sizes],[data-marking]')?.dataset, was = a && Object.entries(a).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join('');
  const b = S.b, view = S.view; await change(); if (S.b !== b || S.view !== view) return; // someone left while it was loading
  draw(); app.scrollTop = top; route(true); keepSpread(); if (S.b) keepPin(S.b);
  if (was) $(was, app)?.focus({ preventScroll: true });
  if (!S.marking && S.view === 'binder') tell(() => `${$('[data-worth]', app)?.textContent ?? ''}${S.mode === 'pages' ? `. ${$('[data-pages]', app)?.textContent ?? ''}` : ''}`);
}

// ── views ──
// The symbols on a pocket grow with it.
const sizeIcons = book => { S.cell = book.clientWidth / sides() / S.cols * .82; book.style.setProperty('--icon', clamp(S.cell * .2, 14, 26).toFixed(1) + 'px'); };
export function draw() {
  shutHidden(); S.busy = false; turning = null; queued = 0; goal = null; scrub = null; look.leave();
  app.dataset.view = S.view; app.dataset.mode = S.view === 'binder' ? S.mode : ''; app.scrollTop = 0;
  if (S.view === 'home') { closeSizes(); S.marking = false; } if (panelNow() && (S.view === 'home' || S.mode === 'list')) leavePanel();
  const v = document.createElement('div'); v.className = 'view ' + S.view; app.replaceChildren(v);
  if (S.view === 'home') { v.innerHTML = look.home(); look.homeReady(v); named(); words.show(); }
  else {
    const b = S.b; choose(b);
    v.classList.toggle('marking', !!S.marking); v.style.setProperty('--hero', b.hero); v.style.setProperty('--hero-dark', b.heroDark); v.innerHTML = look.binder(b);
    const book = $('.book', v); for (const [k, x] of [['--sides', sides()], ['--cols', S.cols], ['--rows', S.rows]]) for (const e of [v, book]) e.style.setProperty(k, x); /* on the view too: in a low window the name beside the page asks how wide that is */ sizeIcons(book);
    S.spread = clamp(S.spread, least(), spreads(b) - 1); book.append(spreadEl(b, S.spread)); dragPages(book);
    if (S.mode === 'list') { const el = document.createElement('section'); el.className = 'list'; el.setAttribute('aria-label', 'All cards'); el.innerHTML = listHTML(b); book.after(el); fillList(el, b); }
    look.binderReady(v, b); named(b); words.show(b);
  }
  refresh();
}
// The cards the last click on "Add all to my wish list" put there, so a second click takes only those off again.
let wished = { key: '', cards: [] };
const toWish = (b = S.b) => b.cards.filter(c => !wants.has(c) && !owned(c)); // one that was marked since the page was drawn isn't missing anymore
function wishAll() {
  const list = toWish(), n = list.length, some = n => `${n.toLocaleString('en-US')} card${n === 1 ? '' : 's'}`;
  if (n) { wants.markAll(list, true); wished = { key: S.b.key, cards: list }; warn(true); say(`${some(n)} added to your wish list.`, 5000, true); } else if (wished.key === S.b.key) { wants.markAll(wished.cards, false); say(`${some(wished.cards.length)} taken off your wish list.`, 5000, true); wished = { key: '', cards: [] }; }
  refresh();
}
// Everything that shows a count, a page number or a tick.
// what: "versions", "cards" or "Pokémon"
function tally(b, what) { const all = b.whole ?? b.cards, n = all.filter(owned).length; return n && n === all.length ? n === 1 ? 'You have the only one here.' : `You have all ${count(n)} ${what} here.` : `You have ${count(n)} of the ${count(all.length)} ${what} here.`; }
function tallies(b, root = document) { for (const el of $$('[data-count]', root)) el.textContent = tally(b, el.dataset.count); for (const el of $$('[data-had]', root)) { const all = b.whole ?? b.cards; el.textContent = `${count(all.filter(owned).length)}/${count(all.length)}`; } }
// "Add all to my wish list": on the title page, under the page and in a phone's options.
function wishWords(b = S.b, root = document) {
  for (const el of $$('[data-buy-rest]', root)) { const l = missingIn(b), all = l.length === b.cards.length; el.hidden = !l.some(c => c.price != null); const words = !all ? 'the rest' : l.length === 1 ? 'it' : 'them all'; $('span', el).innerHTML = `Buy<i> ${words}</i>`; el.setAttribute('aria-label', `Buy ${words}`); } // <i>: only where there's room for it
  const all = $$('[data-wish-all]', root); if (all.length) { const n = toWish(b).length, lacking = b.cards.filter(c => !owned(c)).length, mine = !n && wished.key === b.key, missing = b.filter.own === 'no', some = n.toLocaleString('en-US'), whole = missing || lacking === b.cards.length;
    for (const el of all) {
      el.hidden = !lacking; el.disabled = !n && !mine;
      if (!el.matches('.enter')) { (el.matches('.row') ? $('span', el) : el).textContent = !lacking ? '' : n ? n < lacking ? `Add the other ${some} to my wish list` : whole ? 'Add all to my wish list' : 'Add the rest to my wish list' : mine ? 'All on my wish list. Undo' : 'All on my wish list'; continue; }
      $('span', el).innerHTML = n ? `Wish list<i> ${whole && n === lacking ? 'them all' : 'the rest'}</i>` : mine ? 'Undo' : 'All<i> wish listed</i>'; el.classList.toggle('full', !n);
      el.setAttribute('aria-label', n ? `Add the ${some} you don’t have to my wish list` : mine ? 'Take them off my wish list again' : 'Everything you don’t have is on your wish list'); el.title = el.getAttribute('aria-label');
    } }
}
export function refresh() {
  const b = S.b;
  tallies(b);
  for (const el of $$('[data-got]')) { const all = b.whole ?? b.cards, n = all.filter(owned).length, what = worth(b).what, mine = b.ids && !b.slots; el.innerHTML = mine ? `${count(all.length)} ${all.length === 1 ? what.replace(/s$/, '') : what}` : `<i class="ring" style="--v:${all.length ? n / all.length * 100 : 0}"></i><span aria-hidden="true">${count(n)} of ${count(all.length)}</span><span class="sr">${tally(b, what)}</span>`; } // on phones, at the top
  for (const el of $$('.pocket[data-card]')) { const c = byId.get(el.dataset.card); el.classList.toggle('have', owned(c)); el.classList.toggle('lack', !el.dataset.paper && lacks(c)); el.setAttribute('aria-label', wordsOf(c) + (el.dataset.paper ? ', prints as a paper card' : '')); if (S.marking) el.setAttribute('aria-pressed', owned(c)); }
  for (const el of $$('button[data-mode]')) el.setAttribute('aria-pressed', el.dataset.mode === S.mode);
  for (const el of $$('[data-pin]')) { const on = pinned(b); el.setAttribute('aria-pressed', on); $('span', el).textContent = on ? 'Pinned' : 'Pin'; el.title = on ? 'Pinned to the front page. Click to unpin.' : 'Pin to the front page'; if (el.matches('.pin-top')) el.setAttribute('aria-label', on ? 'Unpin' : 'Pin to the front page'); }
  for (const el of $$('[data-shelf]')) { const on = shelved(b); el.setAttribute('aria-pressed', on); $('span', el).textContent = on ? 'On my shelf' : 'Put on shelf'; el.title = on ? 'On your shelf. Click to remove it.' : 'Put on shelf'; }
  for (const el of $$('[data-prints]')) el.setAttribute('aria-pressed', el.dataset.prints === String(+S.prints));
  for (const el of $$('[data-tick]')) { const on = owned(byId.get(el.dataset.tick)); el.setAttribute('aria-checked', on); el.closest('tr').classList.toggle('got', on); }
  if (S.view === 'binder') {
    drawPlace(); drawMarker();
    const row = $('.filters', app); if (row && have.any() && !b.ids && !$('[data-filter=own]', row) && !row.contains(document.activeElement)) row.innerHTML = filterRow(b);
    for (const el of $$('[data-turn]')) { const off = !(S.spread + +el.dataset.turn >= least() && S.spread + +el.dataset.turn < spreads(b)); if (off && el === document.activeElement) $('.thread', app)?.focus({ preventScroll: true }); el.disabled = off; }
    if (S.mode === 'list') drawSums(b); else drawLegend();
    kit?.refreshOptions(); wishWords(b);
  }
  cardButtons();
  refreshHidden(); look.refresh(); (S.paper ?? S.poster ?? S.far)?.refresh();
}
// Whether the opened card is someone's own, how many of it they have, and whether they want it.
function cardButtons() {
  if (S.card) { const c = byId.get(S.card), on = owned(c), h = $('[data-have]', dlg); if (h) { h.setAttribute('aria-pressed', on); $('span', h).textContent = slim.matches ? on ? 'I have it' : 'Add to my cards' : on ? 'In my collection' : 'Add to my collection'; } const m = $('.many', dlg); if (m) { const n = copiesOf(c); m.hidden = !on; $('b', m).textContent = n === 1 ? '1 copy' : `${n} copies`; $('[data-copies="-1"]', m).disabled = n < 2; $('[data-copies="1"]', m).disabled = n >= MANY; } const w = $('[data-wish]', dlg); if (w) { const wanted = wants.has(c); w.setAttribute('aria-pressed', wanted); w.hidden = on && !wanted; $('span', w).textContent = wanted ? 'On my wish list' : 'Add to wish list'; } }
}
// ── the sheet of options on a phone ── What the bars above and below the pages hold on a computer (phone.js). It has an entry of its own in the history, so Back closes it.
let kit = null; const sheets = async () => kit ??= await lazy(() => import('../phone.js'), true).catch(e => { console.warn(e); say('That didn’t load. Please try again.'); return null; });
// One step back that the page asked for itself. What comes after it waits until the browser is there: it goes back a moment later, from wherever it is by then.
const stepped = [], stepBack = () => new Promise(done => { stepped.push(done); ignore++; shut = true; history.back(); setTimeout(done, 900); });
async function showOptions() {
  const m = await sheets(); if (S.busy) { soon(showOptions); return; } if (!m || S.view !== 'binder' || dlg.open || m.optionsOpen() || turning && !landNow()) return;
  history.pushState({ ...history.state, options: true }, ''); m.openOptions({ close: hideOptions, words: wishWords, setSize, prints: !(S.b.dex || S.b.slots), send: /^(mine|wish|made)=/.test(S.b.key) ? null : sendBinder, others: withOthers(S.b), markAll: () => redraw(() => { S.marking = true; startMarking(); }).then(() => markMany('all')) });
}
function hideOptions(popped) { if (!kit?.closeOptions()) return Promise.resolve(); if (popped) { route(true); keepSpread(); return Promise.resolve(); } return stepBack(); }
phone.addEventListener?.('change', () => { if (S.view === 'binder') drawPlace(); if (!phone.matches) hideOptions(); });
// A link to this binder, as it's shown now, without whose cards are missing.
async function sendBinder() {
  const at = new URL(addressOf(S.b), document.baseURI), title = titleOf(S.b); at.searchParams.delete('own');
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title, url: at.href }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  say(await copyText(at.href) ? 'Link copied.' : at.href);
}
// ── a panel beside the binder ── Print, where the empty pockets fill with paper (paper.js), a picture of the open page (poster.js), or over it all its pages at once (allpages.js). Each module comes when it's first asked for.
// The panel has an entry of its own in the history, so Back closes it; its `paper` is true for Print, else the panel's name. popped: the browser has gone there already.
const PANELS = { paper: { load: () => lazy(() => import('../paper.js'), true), cls: 'papering', button: '.print-it' }, poster: { load: () => lazy(() => import('../poster.js'), true), cls: 'postering', button: '.pic-it' }, far: { load: () => lazy(() => import('../allpages.js'), true), cls: 'stepped', button: '[data-far]' } };
const panelNow = () => S.paper ? 'paper' : S.poster ? 'poster' : S.far ? 'far' : null, panelIn = state => !state?.paper ? null : state.paper === true ? 'paper' : state.paper, besides = (panel = panelNow()) => panel && { paper: panel === 'paper' || panel };
let coming = false, shut = false, closed = -1e4; const stepOut = () => { if (history.state?.paper) { ignore++; shut = true; history.back(); } };
const leavePanel = () => { const { mod, cls } = PANELS[panelNow()]; mod.close(); document.body.classList.remove(cls); across = null; };
export async function setPanel(panel, popped) {
  const now = panelNow(); if (panel === now || coming) return;
  // One that lies over the whole binder leaves the pages as they are.
  const swap = change => PANELS[panel ?? now].mod.covers?.() && !S.marking && !S.busy && !turning && (!now || !panel) ? (change(), refresh()) : redraw(change);
  if (!panel) { closed = performance.now(); if (!popped) stepOut(); await swap(() => { leavePanel(); keepSides(); }); if (document.activeElement === document.body) [...$$(PANELS[now].button, app), ...$$('[data-options]', app)].find(x => x.offsetParent)?.focus({ preventScroll: true }); return; }
  const b = S.b, it = PANELS[panel]; coming = true;
  try { it.mod ??= await it.load(); await it.mod.ready(); } catch (e) { console.error(e); it.mod = null; say('That didn’t load. Please try again.'); return; } finally { coming = false; }
  if (S.view !== 'binder' || S.b !== b || S.mode === 'list' || dlg.open) return;
  if (!popped) history[now ? 'replaceState' : 'pushState']({ ...history.state, ...besides(panel) }, '');
  await swap(() => { if (panelNow() === panel) return; if (panelNow()) leavePanel(); S.marking = false; document.body.classList.add(it.cls); across = null; it.mod.open({ pages: () => pagesOf(panel === 'paper' && S.b.full ? { cards: S.b.full } : S.b), sides, redraw: () => redraw(() => {}), say, clear, show, close: () => setPanel(null), far: () => look.far(), settled: () => look.settled() }); keepSides(); });
  $(`#${panel} .shut`)?.focus({ preventScroll: true });
}
// From a first page without cards to the first ones (tour.js).
export const toCards = () => sides() === 1 && !S.spread && spreads(S.b) > 1 ? redraw(() => { S.spread = 1; }) : null;
// Another page, without turning to it: nobody sees the book meanwhile.
const show = p => { const s = Math.floor((p + 1) / sides()); if (s !== S.spread) { S.spread = s; $('.book .spread', app).replaceWith(spreadEl(S.b, s)); } };
// The binder is narrower or wider now: it may show one page instead of two, but the same cards.
function keepSides() { const k = sides(); if (k !== was) { was = k; S.spread = spreadOfFirst(first); } }
// A card or its tick changed.
const full = () => S.b?.cards.length > 4 && (!S.b.ids || S.b.slots) && !S.b.now?.filtered && S.b.cards.every(owned);
function celebrate() { if (dlg.open) say(`Complete: you have all ${S.b.cards.length.toLocaleString('en-US')} ${S.prints ? 'versions' : 'cards'} of ${titleOf(S.b)}!`); else { say(`Complete: you have all ${S.b.cards.length.toLocaleString('en-US')} ${S.prints ? 'versions' : 'cards'} of ${titleOf(S.b)}!`); } look.party?.(); }
// A page is full: the card drops in and light runs over the page (cheer.js), once for each page. With a card open it waits until that's back in its pocket. Without movement or 3D effects there are only the words.
const cheered = new Set(store.get('cheered', [])); let due = null, cheers;
function filled(cards, whole) {
  if (dlg.open && whole) setTimeout(celebrate, 60);
  const b = S.b, mine = new Set(cards), pages = S.view === 'binder' && b && (!b.ids || b.slots) && !b.filter.own && S.mode !== 'list' && S.cols * S.rows > 3 ? pagesOf(b) : [], id = l => `${b.key} ${l.find(Boolean).id} ${l.filter(Boolean).length}`;
  const now = pages.flatMap((l, i) => l.some(c => mine.has(c)) && l.filter(Boolean).length > 2 && l.every(c => !c || owned(c)) && !cheered.has(id(l)) ? [i] : []);
  for (const i of now) cheered.add(id(pages[i])); if (now.length) store.set('cheered', [...cheered].slice(-500));
  if (now.length || whole) { due = { b, pages: now, mine, whole }; if (!dlg.open) setTimeout(moment, 60); }
}
async function moment() {
  const d = due; due = null; if (!d || S.b !== d.b || S.view !== 'binder' || dlg.open) return;
  const seen = $$('.page[data-p]', app).filter(p => d.pages.includes(+p.dataset.p) || d.whole), still = calm.matches || store.get('3d', true) === false;
  if (d.whole && (still || !seen.length || S.mode === 'list')) return celebrate(); if (!seen.length) return;
  const here = seen.map(p => +p.dataset.p + 1).sort((x, y) => x - y), words = d.whole ? `${titleOf(S.b)} is complete` : here.length > 1 ? `Pages ${here[0]} and ${here.at(-1)} are complete` : `Page ${here[0]} is complete`;
  if (still) return say(words);
  try { cheers ??= await lazy(() => import('../cheer.js')); } catch { return say(words); }
  if (S.b === d.b && !dlg.open && seen[0].isConnected) cheers.cheer({ pages: seen, pockets: seen.flatMap(p => $$('.pocket[data-card]', p)).filter(p => d.mine.has(byId.get(p.dataset.card))), words, all: d.whole, light: force => d.whole ? look.party?.() : look.flash?.(force) });
}
// Said once: a browser that saves nothing would lose the cards without a word.
let warned = false; const warn = above => { if (warned || have.kept() && wants.kept()) return; warned = true; setTimeout(say, 80, 'This browser isn’t saving your cards. They’ll be gone when you close this page.', 5000, above); };
function mark(c, on) { const was = full(); have.mark(c, on); on ? remember([c.id]) : forget([c.id]); warn(); if (on) filled([c], !was && full()); if (on && wants.has(c)) { wants.mark(c, false); say('Added to your collection and taken off your wish list.'); } refresh(); }
useMarking({ mark(cards, on) { const was = full(), ids = cards.map(c => c.id); have.markAll(cards, on); on ? remember(ids) : forget(ids); warn(); if (on) filled(cards, !was && full()); if (on) wants.markAll(cards.filter(wants.has), false); }, turn: dir => turn(dir), wished: wants.has, wish: cards => wants.markAll(cards, true), hold: (c, on) => { mark(c, on); tell(wordsOf(c)); }, refresh: () => refresh(), open: () => cardsOn(S.b, S.spread), list: () => S.mode === 'list' ? sorted(S.b) : S.b.cards });
const setMarking = on => { if (S.busy) return; redraw(() => { S.marking = on; startMarking(); }).then(() => { if (document.activeElement === document.body) $('[data-marking]', app)?.focus({ preventScroll: true }); }); };

// ── routes ── ?p=charizard&line=1&kind=gold, ?set=delta-reign, ?kind=gold-star, ?t=misty, ?artist=…
const KEYS = ['p', 'set', 'artist', 't', 'c', 'n', 'mine', 'wish', 'cards', 'made', 'plan', 'foil', 'kind']; // kind last: next to one of the others it's a filter. In a kind's own binder that filter is called and: ?kind=reverse-holo&and=psychic-type
function keyFrom(q) { const what = KEYS.find(k => q.has(k)); return what ? `${what}=${q.get(what)}` : null; }
const filtersFrom = (q, key) => ({ line: q.get('line') === '1', form: q.get('form') ?? '', era: q.get('era') ?? '', kind: q.get(key.startsWith('kind=') ? 'and' : 'kind') ?? '', by: q.get('by') ?? '', own: { no: 'no', yes: 'yes' }[q.get('own')] ?? '', frame: q.get('frame') === '1' });
// What the address asks for: /set/aquapolis?by=dear. Shared cards stand behind #, where no server sees them.
const ROOT = new URL('.', document.baseURI).pathname;
function query() {
  if (/^#(cards|plan)=/.test(location.hash)) return new URLSearchParams(location.hash.slice(1));
  const q = new URLSearchParams(location.search), key = keyIn(location.pathname.slice(ROOT.length)); if (!key) return q;
  for (const k of KEYS) if (k !== 'kind') q.delete(k); const [what, slug] = key.split('='); q.set(what, slug); return q;
}
function addressOf(b) {
  if (S.view === 'home') return ROOT;
  const [what, slug] = b.key.split('='), own = Object.hasOwn(PLACES, what), q = new URLSearchParams(own ? {} : { [what]: slug }), f = b.filter;
  if (f.line) q.set('line', '1'); if (f.form) q.set('form', f.form); if (f.era && b.large) q.set('era', f.era); if (f.kind) q.set(what === 'kind' ? 'and' : 'kind', f.kind); if (f.by) q.set('by', f.by); if (f.own) q.set('own', f.own); if (f.frame && b.choices?.frame) q.set('frame', '1');
  const rest = String(q); return what === 'cards' || what === 'plan' ? `${ROOT}#${rest}` : `${ROOT}${own ? pathOf(b.key) : ''}${rest && `?${rest}`}`; // no q.size: Safari 16 hasn't got it
}
function route(replace) { const to = addressOf(S.b), now = location.pathname + location.search + location.hash; if (new URL(to, location.href).href === location.href) return; history[replace ? 'replaceState' : 'pushState']({ from: now, ...(replace && history.state?.paper && { paper: history.state.paper }), ...(replace && history.state?.options && { options: true }) }, '', to); }
// The cards the address asks for, before anything is drawn.
export async function getReady() { const q = query(), key = keyFrom(q), b = await findBinder(key); if (!b) return false; Object.assign(b.filter, filtersFrom(q, key)); await load(b).catch(() => {}); if (b.cards) choose(b); return b; }
export async function fromAddress() {
  const mine = ++opening, q = query(), key = keyFrom(q), b = await findBinder(key); if (mine !== opening) return; // someone went on meanwhile
  if (dlg.open) { dlg.close(); S.card = null; }
  if (!b) { look.setPlace(history.state?.place); S.view = 'home'; draw(); if (key) { say(/^mine=/.test(key) ? `No cards here yet. Open a card and choose “Add to my ${slim.matches ? 'cards' : 'collection'}”.` : /^wish=/.test(key) ? 'Your wish list is empty. Open a card and choose “Add to wish list”.' : /^made=/.test(key) ? 'That binder isn’t saved in this browser. If it’s on another device, sign in on both.' : /^(cards|plan)=/.test(key) ? 'That link is incomplete. Ask for it again.' : 'There’s no binder at this address.'); history.replaceState(history.state, '', ROOT); } return; }
  Object.assign(b.filter, filtersFrom(q, key)); asChosen();
  try { await load(b); if (mine !== opening) return; } catch (e) { console.error(e); if (mine !== opening) return; S.view = 'home'; draw(); say('The cards didn’t load. Please try again.'); return; }
  [S.cols, S.rows] = sizeFrom(b.size || pinned(b) && b.filter.size || shelfLook(b)?.size || store.get('size', 3)); S.view = 'binder'; S.b = b; choose(b); S.spread = spreadOfFirst(history.state?.first);
  const [id] = nowOf([q.get('card')]), c = id && /^\d+(-\w+)?$/.test(id) && b.all.find(x => x.id === id);
  if (c && b.cards.includes(c)) S.spread = spreadOf(b, c); draw(); keepSpread();
  history.replaceState(history.state, '', addressOf(b)); // as this site writes it: else closing a card with Back draws the whole binder again
  if (q.has('print') && b.cards.length) setTimeout(() => S.view === 'binder' && S.b === b && setPanel('paper'), 60); // from a set's checklist (sheet.html)
  { if (c) setTimeout(() => S.view === 'binder' && S.b === b && !dlg.open && openCard(c.id, home(c.id)), 900); }
}
// Not on the symbols it may be about: over them, wherever they are (in a book's foot, at the bottom of all pages, in what a button opened).
export function clear(el = $('#say')) { if (!el) return; el.style.bottom = ''; const a = el.getBoundingClientRect(); for (const l of $$('.legend')) { const b = l.getBoundingClientRect(); if (l.inert || !b.height || getComputedStyle(l).visibility === 'hidden' || a.bottom <= b.top || a.top >= b.bottom || a.right <= b.left || a.left >= b.right || b.top - a.height < 20) continue; el.style.bottom = innerHeight - b.top + 10 + 'px'; return; } }
export function say(text, ms = 5000, above = false) { const host = dlg.open ? dlg : document.body; let el = $('#say'); if (!el) { el = document.createElement('p'); el.id = 'say'; } if (el.parentNode !== host) host.append(el); el.classList.toggle('above', above); el.textContent = text; clear(el); tell(text); clearTimeout(say.t); say.t = setTimeout(() => el.remove(), ms); }

// A slip in an animation must not lock the page: what follows it still happens.
const safely = p => Promise.resolve(p).catch(e => console.error(e));
// A link to this one card, in its binder (or its set, when it's someone's own list). Phones open their own menu for sending.
async function sendCard(c) {
  const set = index.sets.find(s => !s.mixed && s.groups.includes(c.gid)) ?? index.sets.find(s => s.groups.includes(c.gid)), at = new URL((S.b.ids || S.b.dex) && set ? pathOf(`set=${set.slug}`) : addressOf(S.b), document.baseURI), domain = meta('domain')?.content, url = domain && set && hasDoor(c) ? `https://${domain}/c/${set.slug}/${c.id}` : (at.searchParams.delete('own'), at.searchParams.set('card', c.id), at.href), title = `${c.name}${c.no ? ` ${c.no}` : ''}, ${c.set}`;
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  say(await copyText(url, dlg) ? 'Link copied.' : url);
}
let opening = 0;
// card: [set, number] of a card to open right away.
// Lets go of a binder that's still loading: something newer was asked for.
let loading = false; const drop = () => { opening++; if (loading) loading = S.busy = false; };
// every: with all versions, whatever someone chose for the others. That choice stays as it is and counts again from the next binder on.
const asChosen = () => { S.prints = store.get('prints', true) !== false; };
export async function openBinder(key, tile, filter, card, first, every) {
  if (S.busy && !loading) return; drop(); S.busy = loading = true; if (every) S.prints = true; else asChosen(); const mine = opening;
  // Where the front page stood goes with its entry in the browser's history.
  if (S.view === 'home') history.replaceState({ ...history.state, place: look.keepPlace() }, '');
  const b = binderOf(key);
  // A pinned binder opens the way it was left, and one that was put on the shelf the way it stands there. Any other one opens with all its cards.
  const stood = !pinned(b) && shelfLook(b); if (filter || !pinned(b)) Object.assign(b.filter, { by: '', own: '', frame: false }, filter ?? (stood || { line: false, form: '', kind: '' }));
  const slow = setTimeout(() => tile?.classList.add('waiting'), 250);
  try { await load(b); } catch (e) { console.error(e); if (mine === opening) { S.busy = loading = false; asChosen(); say('The cards didn’t load. Please try again.'); } return; } finally { clearTimeout(slow); tile?.classList.remove('waiting'); }
  if (mine !== opening) return; loading = false; [S.cols, S.rows] = sizeFrom(b.size || pinned(b) && b.filter.size || stood?.size || store.get('size', 3));
  const c = card && cardIn(b, ...card);
  const show = () => { if (panelNow()) leavePanel(); S.view = 'binder'; S.b = b; const at = c && (b.cards.includes(c) ? c : b.cards.find(x => x.grp === c.grp)); S.spread = at ? spreadOf(b, at) : first ? spreadOfFirst(first) : 0; draw(); S.busy = true; route(); return $('.view', app); };
  if (!calm.matches) await safely(look.enter({ b, tile, show })); else show();
  S.busy = false; $('.bar h1', app)?.focus({ preventScroll: true }); look.settled?.();
  if (mine === opening) keepSpread();
  if (c && mine === opening && !wish) { openCard(c.id, home(c.id)); } // not when someone went back or home meanwhile
}
// popped: the browser went back already, so the address is right.
// The binder is the page this tab came to from another page of the site, and nothing was opened since. (navigation: not every browser has it; there the arrow goes to the front page.)
const landed = globalThis.navigation?.currentEntry?.index, fromElsewhere = () => landed > 0 && navigation.currentEntry?.index === landed && !matchMedia('(max-width:559px)').matches && document.referrer.startsWith(location.origin + '/');
export async function goHome(popped) {
  if (loading) drop(); if (S.busy) { soon(() => S.view === 'binder' && goHome(popped)); return; } S.busy = true; opening++; if (popped) look.setPlace(history.state?.place); else look.forget?.();
  const show = () => { S.view = 'home'; asChosen(); draw(); S.busy = true; if (!popped) { const over = !!history.state?.paper; if (over) history.replaceState({}, ''); route(over); } return $('.view', app); };
  cheers?.hush(); if (!calm.matches) await safely(look.exit({ b: S.b, show })); else show();
  S.busy = false;
}

// ── the opened card ──
// site/settings.json has the partner numbers and where to write to, once there are any.
const own = JSON.parse(document.getElementById('settings')?.textContent || '{}');
export const shops = c => shopsOf(c, { cond: S.cond, ids: own, from: cameFrom(S.view === 'binder' ? S.b?.key : ''), usd: v => v == null ? '' : usd(v) });
// Under the shop links: which copies they look for, that some of them pay the site, and where to report a mistake.
const report = c => { const about = `${c.name}${c.no ? ` ${c.nr ?? c.no}` : ''}, ${c.set}${c.variant ? `, ${c.variant}` : ''}`; return own.repo ? `https://github.com/${own.repo}/issues/new?template=card.yml&title=${encodeURIComponent(about)}&card=${encodeURIComponent(`${about} (${c.id})`)}` : own.email ? `mailto:${own.email}?subject=${encodeURIComponent(about)}` : ''; };
const PAID = 'We may earn a commission when you buy through our links.', pays = c => shops(c).some(s => s.paid);
export const paidNote = c => pays(c) ? `<p class="cond">${PAID}</p>` : '';
export const underShops = (c, paid = pays(c)) => `<p class="cond">${paid ? PAID + ' ' : ''}${S.cond === 'any' ? 'Shop links show copies in any condition.' : `Shop links show copies that are ${CONDITIONS[S.cond]}.`} <a href="collection#settings">Change</a>${report(c) ? ` <a class="wrong" href="${esc(report(c))}" target="_blank" rel="noopener">Report a mistake</a>` : ''}</p>`;
// What's strange about a price.
const oddly = c => c.odd === 'low' ? c.alone ? 'The only copy for sale costs far more than recent sales.' : 'Copies for sale cost much more than this. It rarely sells, so this price may be out of date.' : 'Copies for sale cost much less than this. It rarely sells, so this price may be too high.';
// Every version of this card in the binder, one click apart.
const versions = c => { const l = [...(S.b?.every ?? []), ...(hiddenOpen() ? S.b.hidden : [])].filter(x => x.grp === c.grp); return l.length > 1 && l.some(x => x.id === c.id) ? l : []; };
// The Pokémon on a card, one or up to three. Nothing for a Pokémon whose binder is open with all its versions.
const kinOf = c => (c.sp ?? []).map(id => index.pokemon.find(p => p.id === id)).filter(p => p && (S.b?.key !== `p=${p.slug}` || !S.prints || S.b.filter.own || S.b.now?.filtered));
export const part = {
  all: c => { const l = kinOf(c), n = p => count((S.prizes && p.with || p).pockets); return l.length ? `<div class="all-of${l.length > 1 ? ' few' : ''}">${l.map(p => `<button type="button" data-all="p=${esc(p.slug)}" aria-label="All ${n(p)} ${esc(p.name)} cards"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.8C10 5.3 7 4.700 3.500 5.200v13.500c3.500-.5 6.500.1 8.500 1.600 2-1.500 5-2.100 8.500-1.600V5.200C17 4.700 14 5.300 12 6.800zM12 6.800v13.500"/></svg><span><i>All ${n(p)} </i><b>${esc(p.name)}</b><i> cards</i></span></button>`).join('')}</div>` : ''; },
  others: c => { const l = versions(c); return l.length ? `<div class="others" role="group" aria-label="Versions of this card">${l.map(x => `<button data-version="${esc(x.id)}"${x.id === c.id ? ' aria-current="true"' : ''}>${x.variant ? spelled(x.variant) : '<span class="ver">Regular</span>'}<em>${x.price == null ? 'No price' : usd(x.price)}</em></button>`).join('')}</div>` : ''; },
  send: () => `<button class="send-it" data-send><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4m-4.500 4L12 3.500 16.500 8M6 12.500H4.500V20h15v-7.500H18"/></svg><span>Share</span></button>`,
  sign: c => emblem(symbolOf(c)),
  set: c => `<p class="set"><b>${emblem(symbolOf(c))}${esc(c.set)}</b>${c.no ? ` <span>${esc(c.nr ?? c.no)}</span>` : ''} <span>${esc(c.date)}</span></p>`,
  nth: () => among.at < 0 || among.list.length < 2 ? '' : `<p class="nth"><span class="sr">Card </span><b>${count(among.at + 1)}</b> of ${count(among.list.length)}</p>`, // where it stands in what's open
  version: c => { const r = rarity(c); return r || c.variant ? `<p class="which">${r}${c.variant ? `<button type="button" data-symbol="${symbolsOf(c.variant)[0]}">${spelled(c.variant)}</button>` : ''}</p>` : ''; },
  // Without what a longer one says as well: "Holo" next to "Holo rare".
  tags: c => `<ul class="tags">${[...new Set([...(c.facts?.sub ?? []), ...c.tags.map(tagOn)])].filter((t, i, all) => { const low = x => x.toLowerCase().replace(/-/g, ' '); return !all.some((u, k) => low(u) === low(t) ? k > i : ` ${low(u)} `.includes(` ${low(t)} `)); }).map(t => `<li>${esc(t)}</li>`).join('')}</ul>`,
  flavor: c => c.facts?.flavor ? `<blockquote class="flavor">${esc(c.facts.flavor)}</blockquote>` : '',
  like: c => c.like ? `<p class="like">${esc(c.like)}</p>` : '',
  artist: c => { const name = c.facts?.artist, a = name && index.artists.find(x => x.name === name); return name ? `<p class="artist">Art by ${a ? `<button type="button" class="to" data-open="artist=${esc(a.slug)}">${esc(name)}</button>` : esc(name)}</p>` : ''; },
  have: () => part.tick() + part.many(),
  tick: () => '<button class="have-it" data-have aria-pressed="false"><i aria-hidden="true"></i><span></span></button>',
  many: () => '<div class="many" role="group" aria-label="How many copies you have" hidden><button data-copies="-1" aria-label="One less">−</button><b role="status"></b><button data-copies="1" aria-label="One more">+</button></div>',
  wish: () => '<button class="wish-it" data-wish aria-pressed="false"><svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="1.600" stroke-linejoin="round" aria-hidden="true"><path d="M12 20S4 15.200 4 9.400A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 8 2.200C20 15.200 12 20 12 20z"/></svg><span></span></button>',
  onward: c => `<div class="onward"><button type="button" data-over="cross" aria-haspopup="dialog"${!c.sp?.length && c.facts && !c.facts.artist ? ' disabled' : ''}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 8.5h5v7h-5zM12 5.5v-3M12 21.5v-3M6.5 12h-4M21.5 12h-4"/></svg>Crossroads</button>${c.img ? '<button type="button" data-over="match" aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M5 3.5h14v17H5zM9.7 3.5v17M14.3 3.5v17M5 9.2h14M5 14.8h14"/></svg>Goes together</button>' : ''}</div>`,
  odd: c => c.odd ? `<p class="odd">${oddly(c)}</p>` : '',
  bars(c) {
    const late = !c.facts && c.gid && c.price, list = [...(S.cond === 'any' ? [['Lowest listing', c.low]] : []), [c.kept ? 'Price' : 'Market price', c.price], ['Typical listing', c.mid]].filter(x => x[1] || late), top = Math.max(...list.map(x => x[1] ?? 0)); // late: today's listings are still on their way, but have their place
    return list.length < 2 ? '' : `<ul class="bars">${list.map(([n, v]) => `<li${v === c.price && n !== 'Typical listing' && n !== 'Lowest listing' ? ' class="now"' : v ? '' : ' class="late"'}><span>${n}</span><i style="--n:${((v ?? 0) / top).toFixed(3)}"></i><b>${v ? usd(v) : '&nbsp;'}</b></li>`).join('')}</ul>`;
  },
};
const bigOf = c => `<div class="big" data-foil="${c.foil}" style="--foil-clip:${c.clip}"><div class="face">${c.img ? `<img crossorigin="anonymous" src="${esc(c.img)}" alt="${esc(c.name)}"><img crossorigin="anonymous" src="${esc(c.big)}" alt="">` : `<span class="nopic"><b>${esc(c.name)}</b>${esc(c.set)}<br>No picture of this one yet</span>`}<i class="foil"></i><i class="glare"></i></div></div>`;
function fillCard(c) {
  S.card = c.id; { const list = cardsNow(); among = { list, at: placeOf(list, c) }; }
  const thin = slim.matches, [frame, end] = thin ? ['<div class="frame">', '</div>'] : ['', '']; // on a phone the card takes what the rest leaves it
  dlg.innerHTML = `<div class="room">${look.scenery(c)}</div>
    <button class="close" data-close aria-label="Close">${icon.close}</button><button class="prev" data-step="-1" aria-label="Previous card">${icon.prev}</button><button class="next" data-step="1" aria-label="Next card">${icon.next}</button>
    <div class="layout">${frame}${bigOf(c)}${end}<section class="pane">${look.pane(c)}</section></div>${thin ? look.reach(c) : ''}`;
  dlg.scrollTop = 0; tilt($('.big', dlg)); if (thin) { reach(); lineUp(c); } refresh(); deeper(c);
}
// What comes a moment later: past prices, the foil's name, today's listings.
function deeper(c) {
  lazy(() => import('../past.js')).then(m => S.card === c.id && m.cardPast($('.past', dlg), c, index.home.asOf.slice(0, 10))).catch(e => console.warn(e)); // the line of its past prices
  const since = performance.now(); if (c.foil) lazy(() => import('../foilname.js')).then(m => S.card === c.id && m.foilName(c, $('.foil-name', dlg), () => S.card === c.id && $('.foil-name', dlg), since)).catch(e => console.warn(e)); // which foil it has, with a way to the foil room
  offerFinder(c);
  // Artist, flavor text and today's listings come from a file of their own.
  if (!c.facts) factsOf(c).then(x => { if (x && S.card === c.id && dlg.open) { look.repane(c); refresh(); offerFinder(c); } else if (!x && S.card === c.id) for (const li of $$('.bars .late', dlg)) li.style.visibility = 'hidden'; });
}
// ── the cards beside it, on a phone ── The one before it and the one after it look in from the sides (flank.js), and a finger moves all of them. The order is that of what's open: a page, a list, the hidden ones.
let flank = null, among = { list: [], at: -1 }; const cardsNow = () => hiddenOpen() ? S.b.hidden : S.mode === 'list' ? sorted(S.b) : S.b.cards;
// Another version of a card may not be in the binder itself: it has the place of its card.
const placeOf = (list, c) => { const at = list.findIndex(x => x.id === c.id); return at < 0 ? list.findIndex(x => x.grp === c.grp) : at; };
function lineUp(c) {
  if (flank) { flank.set({ card: c, ...among }); return; }
  lazy(() => import('./flank.js')).then(m => { if (!flank) { flank = m; m.lend({ pass, arrive, back: stayed, ahead: c => look.ahead(c) }); } if (dlg.open && slim.matches && S.card) lineUp(byId.get(S.card)); }).catch(e => console.warn(e));
}
// On the way from one card to the next: the words, the price and the buttons are those of the one that's nearest to the middle.
function pass(c) { S.card = c.id; among.at = placeOf(among.list, c); $('.pane', dlg).innerHTML = look.pane(c); $('.more h3', dlg).innerHTML = look.head(c); look.passing(c); showVersion(); cardButtons(); }
// It stands in the middle: now it's the opened card, with its foil and everything in the sheet. pictures(big) puts in those it came with.
function arrive(c, pictures) {
  const old = $('.big:not(.ghost)', dlg); old.classList.add('ghost'); old.insertAdjacentHTML('beforebegin', bigOf(c)); const big = old.previousElementSibling; pictures(big); tilt(big, true); look.arrived(c);
  const rest = $('.more .rest', dlg); rest.innerHTML = look.rest(c); rest.scrollTop = 0; $$('.away').forEach(p => p.classList.remove('away')); pageOf(c); home(c.id)?.classList.add('away'); refresh(); deeper(c); tell(wordsOf(c)); return big;
}
// It was on its way and came back. What arrived for it in the meantime found another card's name there.
function stayed(c) { if (c.facts) look.repane(c); refresh(); deeper(c); }
// "Which one is yours?", on cards whose versions can be told apart by looking (build/finder.js). It lies over the card like the whole picture, and has the same place in the history.
const WHICH = '<button type="button" class="which-one" data-which aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.500 4.500h-3a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h6"/><path d="M8.500 3.500h10a1 1 0 0 1 1 1v6"/><circle cx="14.800" cy="14.800" r="4"/><path d="M17.800 17.800L21 21"/></svg>Which one is yours?</button>';
let finder; const overCard = () => joinedOpen() || !!finder?.finding(), closeOver = () => { closeJoined(); return finder?.closeFinder(); };
const offerFinder = c => { const el = $('.yours', dlg); if (el && !el.firstChild && (c.ask || c.facts?.which)) el.innerHTML = WHICH; };
async function findMine(el) { const c = byId.get(S.card); try { finder ??= await lazy(() => import('../finder.js'), true); if (await finder.openFinder(c, el, () => enter({ card: true, joined: true, ...(more && { more }), ...besides() }), { owned, mark, report }) === 'lost') say('That didn’t load. Please try again.'); } catch (e) { console.warn(e); say('That didn’t load. Please try again.'); } }
// Crossroads and "Goes together" lie over the opened card and have addresses of their own (crossover.js). Back uncovers the card as it was; meanwhile it rests.
let beyond = null;
async function goBeyond(what) {
  if (S.busy) { soon(() => dlg.open && goBeyond(what)); return; }
  try { if (!beyond) { beyond = await lazy(() => import('../crossover.js'), true); beyond.lend({ card: () => dlg.open && S.card ? byId.get(S.card) : null, rect: () => $('.big:not(.ghost)', dlg)?.getBoundingClientRect() ?? null, quiet(on) { S.over = on; look.under(); if (!on) sway?.(); } }); } if (dlg.open) await beyond.openOver(what); } catch (e) { console.warn(e); say('That didn’t load. Please try again.'); }
}
// The place the card came from, if it's in view.
export const home = id => hiddenOpen() ? tileOf(id) : [...$$('.pocket[data-card],.list [data-card]', app), ...$$('.fanned', app)].find(p => p.dataset.card === id && p.offsetParent);

async function openCard(id, src) {
  if (loading) drop(); // the latest tap counts here too
  if (S.busy) { soon(() => S.view === 'binder' && !dlg.open && openCard(id, home(id))); return; }
  if (turning) { if (!landNow()) return; src = home(id); if (!src) return; }
  S.busy = true;
  const c = byId.get(id), pic = src?.querySelector('img,.nopic'), rect = pic?.getBoundingClientRect();
  if (c.foil) lazy(() => import('../foilname.js')).then(m => m.ahead()).catch(() => {});
  await Promise.race([factsOf(c), limit(120)]);
  fillCard(c); dlg.showModal(); enter({ card: true, ...besides() }); /* so that going back closes it */ $('.close', dlg).focus({ preventScroll: true }); dlg.scrollTop = 0;
  src?.classList.add('away');
  if (!calm.matches && rect) await safely(look.open({ c, big: $('.big', dlg), pane: $('.pane', dlg), rect }));
  S.busy = false;
}
// ignore: how many steps back are on their way that the page asked for itself. The opened card has an entry in the history, the sheet that's pulled up on a phone and the whole picture each another one.
// ours: how many of these three are in the history now. Counted here, since history.state lags behind while a step back is on its way.
let ignore = 0, ours = 0; const goBack = steps => { if (!steps) return; ours -= steps; ignore++; history.go(-steps); }, deep = s => +!!s?.card + !!s?.more + !!s?.joined, enter = state => { ours = deep(state); history.pushState({ ...state, first, ...(hiddenOpen() && { hidden: true }) }, ''); };
// The window with the hidden cards has an entry in the history too, under the card's. popped: the browser has gone back already.
function showHidden(source) { if (S.busy || !S.b?.hidden?.length || hiddenOpen() || turning && !landNow()) return; openHidden(S.b, source); history.pushState({ ...history.state, hidden: true }, ''); }
function leaveHidden(popped, all) {
  if (!hiddenOpen()) return; const got = shutHidden(); if (!popped) { ignore++; history.back(); }
  if (all) { redraw(() => setPrizes(true)); say('They’re in your binders now. The setting to hide them again is on Profile.', 7000); } else if (got) redraw(() => narrow(S.b)); // one that's someone's own now has its pocket
}
// "Buy the rest" has an entry in the history like it.
async function showBuy(source) { if (S.busy || !S.b || buyOpen() || turning && !landNow()) return; const b = S.b; try { await openBuy(b, source, own, () => S.b === b && S.view === 'binder'); } catch (e) { console.warn(e); say('That didn’t load. Please try again.'); return; } if (buyOpen()) history.pushState({ ...history.state, buying: true }, ''); }
function leaveBuy(popped) { if (!buyOpen()) return; shutBuy(); if (!popped) { ignore++; history.back(); } }
const unjoin = () => { if (overCard()) { const mine = closeOver(); goBack(1); if (mine) turnTo(mine, 1); } };
// ── the sheet of an opened card, on a phone ── Prices, shops and everything else that isn't needed at once. popped: the browser has gone back already.
let more = false;
function pullUp(on, popped) {
  if (on && S.busy) { soon(() => pullUp(true)); return; } if (on === more || on && (!dlg.open || !slim.matches)) return; more = on; if (on) enter({ card: true, more: true, ...besides() }); else if (!popped) goBack(1);
  pulled(); if (dlg.open) $(on ? '.more .shut' : '.pull', dlg)?.focus({ preventScroll: true });
}
// What's behind the open sheet can't be reached, and the closed sheet neither.
function pulled() { dlg.classList.toggle('pulled', more); const s = $('.more', dlg); if (s) s.inert = !more; for (const x of $$(':scope > :is(.close,.prev,.next,.layout),.pull', dlg)) x.inert = more; $('.pull', dlg)?.setAttribute('aria-expanded', more); }
// After the card has been drawn: a version that's chosen is in view, and the sheet follows the finger.
const showVersion = () => { const now = $('.others [aria-current]', dlg), row = now?.parentNode; if (row) { row.scrollLeft = now.offsetLeft - (row.clientWidth - now.offsetWidth) / 2; row.style.touchAction = row.scrollWidth > row.clientWidth + 1 ? '' : 'pinch-zoom'; } }; // when all of them fit, a finger there moves the cards as well
function reach() { pulled(); showVersion(); sheets().then(m => { const s = $('.more', dlg); if (s && !s.led) { s.led = true; m?.follow(s, { up: [$('.pull', dlg), $('.layout', dlg)], open: () => more, set: pullUp }); } }); }
slim.addEventListener?.('change', function again() { if (!dlg.open || !S.card) return; if (S.busy) { chore(again); return; } pullUp(false); closeOver(); fillCard(byId.get(S.card)); });
async function closeCard(popped) {
  if (!dlg.open) return; closeOver(); flank?.land(); if (S.busy) return new Promise(done => soon(() => closeCard(popped).then(done))); S.busy = true;
  if (!popped) goBack(ours); if (more) { more = false; pulled(); }
  const c = byId.get(S.card); if (!c) { dlg.close(); S.card = null; S.busy = false; return; }
  const p = home(c.id); if (hiddenOpen()) p?.scrollIntoView({ block: 'nearest' }); const rect = p?.querySelector('img,.nopic')?.getBoundingClientRect();
  for (const q of $$('.away')) if (q !== p) q.classList.remove('away');
  p?.classList.add('away'); dlg.scrollTop = 0;
  if (!calm.matches) await safely(look.close({ c, big: $('.big', dlg), pane: $('.pane', dlg), rect }));
  dlg.close(); S.card = null; p?.classList.remove('away'); S.busy = false; p?.focus({ preventScroll: true }); refresh(); keepSpread(); look.settled?.(); if (due) setTimeout(moment, 60);
}
// The browser closed the dialog by itself (Escape twice in Chrome).
dlg.addEventListener('close', () => listen(false));
dlg.addEventListener('close', () => { if (!S.card || dlg.open) return; S.card = null; more = false; dlg.classList.remove('pulled'); S.busy = false; for (const p of $$('.away')) p.classList.remove('away'); goBack(ours); refresh(); look.settled?.(); if (due) setTimeout(moment, 160); });
function stepCard(dir) {
  const c = byId.get(S.card); if (!c || !dlg.open) return; // closed while the finger was still on it
  const list = cardsNow(), from = placeOf(list, c);
  return turnTo(list[(Math.max(from, dir < 0 ? 0 : -1) + dir + list.length) % list.length], dir);
}
// The binder behind follows, so the card goes back to the right page.
function pageOf(next) {
  if (S.mode === 'pages' && S.b.cards.includes(next)) {
    const s = spreadOf(S.b, next);
    if (s !== S.spread) { S.spread = s; $('.book .spread', app).replaceWith(spreadEl(S.b, s)); }
  }
}
// From the open card to another one of this binder.
async function turnTo(next, dir) {
  if (S.busy) { soon(() => dlg.open && turnTo(next, dir)); return; }
  if (!next || next.id === S.card || !dlg.open) return;
  const same = next.grp === byId.get(S.card)?.grp, side = slim.matches && !more && !overCard() && flank?.sideOf(next);
  if (side) { factsOf(next); await flank.go(side); if (S.card === next.id && !S.busy && dlg.open) $(same ? '.others [aria-current]' : dir > 0 ? '.next' : '.prev', dlg)?.focus({ preventScroll: true }); return; } // it's in sight already, so it moves over
  S.busy = true; $$('.away').forEach(p => p.classList.remove('away'));
  await Promise.race([factsOf(next), limit(120)]);
  const swap = () => { fillCard(next); home(next.id)?.classList.add('away'); return { c: next, big: $('.big', dlg), pane: $('.pane', dlg), dir }; };
  pageOf(next);
  if (!calm.matches) await safely(look.step({ big: $('.big', dlg), pane: $('.pane', dlg), dir, swap, same })); else swap();
  tell(wordsOf(next));
  $(more ? `.more [data-step="${dir}"]` : slim.matches && same ? '.others [aria-current]' : dir > 0 ? '.next' : '.prev', dlg)?.focus({ preventScroll: true }); S.busy = false;
}
// The card leans towards the pointer or finger, and --mx/--my move the shine. Without one it sways slowly.
let sway = null; rest.with(on => { if (!on) sway?.(); });
dlg.addEventListener('scroll', () => { dlg.classList.toggle('down', dlg.scrollTop > 30); if (calm.matches) look.leaned?.(); }, { passive: true });
// A quick flick with the finger brings the next card. A slow finger moves the light. On a phone all the cards follow it instead, as soon as flank.js is there.
function flicks(el) {
  const wide = slim.matches ? $('.layout', dlg) : el; // on a phone, wherever the finger is
  let from = null, far = 0; wide.addEventListener('pointerdown', e => { from = e.pointerType === 'touch' && e.isPrimary ? [e.clientX, e.clientY, e.timeStamp] : null; far = 0; }); // a second finger ends it
  if (slim.matches) wide.addEventListener('pointermove', e => { if (from) far = Math.max(far, Math.abs(e.clientX - from[0])); });
  wide.addEventListener('pointerup', e => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1], ms = e.timeStamp - from[2]; from = null; if (!flank?.on(wide) && flicked(dx, dy, ms, slim.matches ? far : 0)) stepCard(dx < 0 ? 1 : -1); });
}
// again: the phone's row of cards has put another one into the middle, and everything around it stayed.
function tilt(el, again) {
  listen(true); if (!again) flicks(el);
  let tx = .5, ty = .4, x = .5, y = .4, hot = false, was = 0;
  el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); tx = clamp((e.clientX - r.left) / r.width); ty = clamp((e.clientY - r.top) / r.height); hot = true; });
  el.addEventListener('pointerleave', () => { hot = false; });
  // Every step paints the whole foil again. On its own the card moves so slowly that 30 steps a second look the same as 60.
  const next = () => { if (hot || S.busy) requestAnimationFrame(tick); else setTimeout(() => requestAnimationFrame(tick), 17); };
  const tick = t => {
    if (!el.isConnected || calm.matches || !dlg.open || rest.on || S.over) return; // the next touch wakes it
    next();
    const hand = flank?.light(el); if (hand) { tx = hand.x; ty = hand.y; } else if (!hot && lean.live()) { tx = lean.x; ty = lean.y; } else if (!hot) { tx = .5 + Math.sin(t / 1700) * .28; ty = .45 + Math.cos(t / 2300) * .22; }
    const k = 1 - .88 ** (Math.min(100, t - was) / 16.7); was = t; if (!S.busy && Math.abs(tx - x) + Math.abs(ty - y) < .0008) return;
    x = mix(x, tx, k); y = mix(y, ty, k);
    el.style.setProperty('--mx', x.toFixed(3)); el.style.setProperty('--my', y.toFixed(3));
    const up = flank?.upright(el) ?? 1; el.style.setProperty('--rx', ((x - .5) * 26 * up).toFixed(2)); el.style.setProperty('--ry', ((.5 - y) * 20 * up).toFixed(2));
    look.leaned?.();
  };
  sway = () => requestAnimationFrame(tick); sway();
}

// ── wiring ──
document.addEventListener('click', e => {
  const at = q => e.target.closest?.(q); let el;
  if ((e.ctrlKey || e.metaKey || e.shiftKey) && at('a[data-open],.written a')) return; // a new tab or window
  if (at('[data-unjoin]')) unjoin();
  else if (at('.finder')) return; // its answers are finder.js's
  else if (el = at('[data-joined]')) openJoined(byId.get(S.card), el, () => enter({ card: true, joined: true, ...(more && { more }), ...besides() }));
  else if (el = at('[data-which]')) findMine(el);
  else if (el = at('[data-over]')) goBeyond(el.dataset.over);
  else if (el = at('[data-frames]')) showFrames(el.dataset.frames === '1');
  // From the picture to one of its cards: the open card closes first.
  else if (el = at('.joined [data-open]')) { const { open: key, in: set, no } = el.dataset, here = S.b.cards.find(c => c.no === no && index.sets.find(s => s.slug === set)?.groups.includes(c.gid)); if (here) { unjoin(); turnTo(here, S.b.cards.indexOf(here) > S.b.cards.findIndex(c => c.id === S.card) ? 1 : -1); } else closeCard().then(() => openBinder(key, null, { line: false, form: '', kind: '' }, [set, no])); }
  else if (at('[data-more]')) pullUp(!more);
  else if (at('[data-options]')) kit?.optionsOpen() ? hideOptions() : showOptions();
  else if (el = at('[data-all]')) { const key = el.dataset.all; closeCard().then(() => openBinder(key, null, { line: false, form: '', kind: '', era: '' }, null, null, true)); }
  else if (el = at(':is(.pane,.more) [data-open]')) { const key = el.dataset.open; closeCard().then(() => openBinder(key, null, { line: false, form: '', kind: '' })); }
  else if (at('[data-close]')) closeCard();
  else if (el = at('[data-hidden]')) showHidden(el);
  else if (el = at('[data-buy-rest]')) showBuy(el);
  else if (at('[data-unbuy]')) leaveBuy();
  else if (isBuy(e.target)) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) leaveBuy(); }
  else if (el = at('[data-unhide]')) leaveHidden(false, el.dataset.unhide === 'all');
  else if (isHidden(e.target)) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) leaveHidden(); } // beside it
  else if (el = at('[data-step]')) stepCard(+el.dataset.step);
  else if (at('button[data-paper]:not(.pocket)')) setPanel(S.paper ? null : 'paper');
  else if (at('button[data-poster]')) setPanel(S.poster ? null : 'poster');
  else if (at('[data-summary]') || sides() === 1 && S.view === 'binder' && S.mode === 'pages' && at('.bar h1')) goTo(0);
  else if (at('[data-far]')) { if (turning) landNow(); setPanel('far'); }
  else if (at('[data-marking]')) setMarking(!S.marking);
  else if (el = at('[data-mark]')) markMany(el.dataset.mark);
  else if (S.marking && (el = at('.list tr.row')) && !at('a')) markOne(byId.get($('[data-tick]', el).dataset.tick), e.shiftKey);
  else if (S.marking && (el = at('.pocket[data-card]'))) { if (!e.detail) markOne(byId.get(el.dataset.card), e.shiftKey); } // a pointer has done it already
  else if (el = at('[data-version]')) { const l = versions(byId.get(S.card)), to = l.find(x => x.id === el.dataset.version); if (to) turnTo(to, l.indexOf(to) > l.findIndex(x => x.id === S.card) ? 1 : -1); }
  else if (at('[data-tour]')) lazy(() => import('./tour.js'), true).then(t => t.start(openBinder, toCards)).catch(console.warn);
  else if (el = at('[data-last]')) { const l = store.get('last', null); if (l?.key && binderOf(l.key)) openBinder(l.key, null, l.filter ?? {}, null, l.first); }
  else if (at('[data-send]')) sendCard(byId.get(S.card));
  else if (at('[data-wish-all]')) wishAll();
  else if (at('button[data-print]')) printList();
  else if (el = at('[data-symbol]')) say(meaning(el.dataset.symbol), 7000, true);
  else if (el = at('[data-wish]')) { const c = byId.get(S.card), on = !wants.has(c); wants.mark(c, on); warn(); refresh(); if (on && !calm.matches) $('svg', el).animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.35)', offset: .45 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); }
  else if (el = at('[data-copies]')) { have.list(); copies(); /* another tab may have counted too */ const c = byId.get(S.card), n = copiesOf(c) + +el.dataset.copies; if (n > 0) { setCopies(c.id, n); warn(); refresh(); if (el.disabled) $('[data-copies="1"]', dlg)?.focus({ preventScroll: true }); } }
  else if (at('[data-have]')) { const c = byId.get(S.card), on = !owned(c); mark(c, on); look.got(dlg, on); }
  else if (el = at('[data-tick]')) { const c = byId.get(el.dataset.tick); mark(c, !owned(c)); }
  else if (el = at('button[data-mode]')) { if (el.dataset.mode !== S.mode) { const panel = panelNow(); redraw(() => { S.mode = el.dataset.mode; store.set('mode', S.mode); }).then(() => { if (panel) stepOut(); }); } }
  else if (el = at('[data-prints]')) { const on = el.dataset.prints === '1'; if (on !== S.prints) redraw(() => { S.prints = on; store.set('prints', on); S.spread = top(); }); }
  else if (el = at('[data-sort]')) redraw(() => { const by = el.dataset.sort, again = S.sort.by === by && !(by === 'date' && !byDate(S.b)); S.sort = { by, dir: again ? -S.sort.dir : by === 'price' ? -1 : 1 }; S.b.filter.by = by === 'date' ? oldest(S.b) : ''; });
  else if (at('[data-frame]')) redraw(() => { S.b.filter.frame = !S.b.filter.frame; S.spread = top(); narrow(S.b); });
  else if (el = at('button[data-filter=line]')) redraw(() => { S.b.filter.line = el.dataset.value === '1'; S.b.filter.form = ''; S.spread = top(); narrow(S.b); });
  else if (el = at('button[data-filter]')) filterBy(el.dataset.filter, el.dataset.value);
  // On a page that's still turning: it lands, and the card that is there then opens.
  else if (turning && at('.book')) { if (landNow()) { const p = document.elementFromPoint(e.clientX, e.clientY)?.closest('.pocket[data-card]'); if (p) openCard(p.dataset.card, p); } }
  else if (el = at('[data-card]')) openCard(el.dataset.card, el);
  else if (el = at('[data-open]')) { e.preventDefault(); openBinder(el.dataset.open, el, el.dataset.kind ? { kind: el.dataset.kind, line: false, form: '' } : undefined, el.dataset.in && [el.dataset.in, el.dataset.no]); }
  else if (at('[data-keep]')) { const b = S.b, id = newId(); if (keepMade({ id, name: b.name, size: b.size, slots: b.slots }) === false) say('There’s no room left in this browser.'); else { pin({ key: `made=${id}`, filter: {} }, true); location.href = `plan?b=${id}`; } }
  else if (at('[data-pin]')) { const on = !pinned(S.b); if (on) S.b.filter.size = sizeName(S.cols, S.rows); const saved = pin(S.b, on); refresh(); say(!saved ? 'This browser isn’t saving your pins. They’ll be gone when you close this page.' : on ? 'Pinned to the front page.' : 'Unpinned.'); }
  else if (at('[data-shelf]')) { const on = !shelved(S.b); if (on && !S.b.size) S.b.filter.size = sizeName(S.cols, S.rows); const saved = shelve(S.b, on); refresh(); say(!saved ? 'This browser isn’t saving your shelf. It’ll be as it was when you close this page.' : on ? 'On your shelf.' : 'Off your shelf.'); }
  else if (el = at('.written a')) { const key = words.keyOf(el); if (key) { e.preventDefault(); openBinder(key); } }
  else if (at('[data-home]')) { if (performance.now() - closed > 500) { if (e.isTrusted && !e.target.closest('.brand') && fromElsewhere()) history.back(); else goHome(); } }
  else if (el = at('[data-turn]')) turn(+el.dataset.turn);
  else if (dlg.open && at('#card') && !at('.pane, .big, .reach, .more')) closeCard();
});
const filterBy = (k, v) => redraw(async () => { const b = S.b, was = { ...b.filter }; b.filter[k] = v; if (k === 'by') S.sort = { by: 'date', dir: 1 }; S.spread = top(); try { await load(b); } catch (e) { console.error(e); b.filter = was; say('The cards didn’t load. Please try again.'); } });
document.addEventListener('change', e => { const el = e.target.closest('select[data-filter]'); if (el) filterBy(el.dataset.filter, el.value); });
document.addEventListener('submit', e => e.preventDefault());
document.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const arrow = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  // Escape here, not with 'cancel': the second time, Chrome doesn't let anybody keep a dialog open.
  if (dlg.open && e.key === 'Escape' && (overCard() || more)) { e.preventDefault(); if (overCard()) unjoin(); else pullUp(false); return; }
  if (dlg.open) { if (arrow && !overCard()) { e.preventDefault(); stepCard(arrow); } return; }
  if (hiddenOpen() || buyOpen()) return;

  if (e.target.id === 'q' && e.key === 'Escape' && e.target.value) { e.preventDefault(); e.target.value = ''; e.target.dispatchEvent(new Event('input', { bubbles: true })); return; }
  if (e.target.matches?.('input,select')) return;
  if (S.view === 'binder') { if (arrow && !S.far) turn(arrow); const by = e.target.matches?.('.thread') && { ArrowUp: 1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key]; if (by) { e.preventDefault(); goTo((goal ?? S.spread) + by); } if (e.target.matches?.('.thread') && /^(Home|End)$/.test(e.key)) { e.preventDefault(); goTo(e.key === 'Home' ? 0 : Infinity); } if (e.key === 'Escape') { if (S.marking) setMarking(false); else if (panelNow()) setPanel(null); else goHome(); } }
  else look.key(e);
});
document.addEventListener('cancel', e => { if (isHidden(e.target)) { e.preventDefault(); leaveHidden(); } else if (isBuy(e.target)) { e.preventDefault(); leaveBuy(); } }, true);
dlg.addEventListener('cancel', e => { e.preventDefault(); if (overCard()) unjoin(); else if (more) pullUp(false); else closeCard(); });
function agree() {
  if (dlg.open) flank?.land(); // cards on their way are there at once
  if (S.busy) { wish = null; chore(agree); return; } // what was asked for before Back is over
  if (kit?.optionsOpen() && !history.state?.options) { hideOptions(true); return; }
  if (dlg.open) { if (!history.state?.card) closeCard(true).then(agree); return; }
  const q = query(), key = keyFrom(q), panel = panelIn(history.state);
  // Forward, to a card that was closed: its entry leads nowhere now, so it's left again. Else Back would do nothing the next time.
  if (S.view === 'binder' && key === S.b.key && deep(history.state)) { goBack(ours = deep(history.state)); return; }
  if (!history.state?.hidden) leaveHidden(true); if (!history.state?.buying) leaveBuy(true);
  if (S.view === 'binder' && key === S.b.key && panel !== panelNow() && !history.state?.card) { setPanel(panel, true); return; }
  if (S.view === 'home') { if (key || !$('.view', app)) fromAddress(); }
  else if (!key) goHome(true); else if (key !== S.b.key || new URL(addressOf(S.b), location.href).href !== location.href) fromAddress();
}
addEventListener('popstate', () => { if (beyond ? beyond.popped() : history.state?.over) { if (!beyond) location.reload(); return; } if (ignore) { ignore--; if (shut && !ignore) { shut = false; if (S.view === 'binder') { route(true); keepSpread(); } } if (!ignore) for (const f of stepped.splice(0)) f(); return; } ours = deep(history.state); if (overCard() && !history.state?.joined) { const mine = closeOver(); if (history.state?.card) { if (mine) turnTo(mine, 1); return; } } if (more && !history.state?.more) { pullUp(false, true); if (history.state?.card) return; } drop();
  agree(); });
// Reloaded with a card or the print panel open: their entries lead nowhere now.
{ const s = history.state, n = deep(s) + !!s?.paper + !!s?.hidden + !!s?.buying + !!s?.options; if (n) { const at = location.href; addEventListener('popstate', () => history.replaceState({ ...history.state, first: s.first ?? null }, '', at), { once: true }); goBack(ours = n); } }
// A reload keeps the place too.
addEventListener('pagehide', () => { if (S.view === 'home') history.replaceState({ ...history.state, place: look.keepPlace() }, ''); });
have.list(); wants.list();
// Someone's own cards or wishes as a binder: what was added somewhere else (above the bar, in another tab, on another device) gets its pocket at once, and the open page keeps its first card. What was taken out stays until something is chosen, as after a mark in this tab.
async function ownAgain() {
  const b = S.b; if (S.view !== 'binder' || !b?.ids || b.slug !== 'all' || panelNow()) return; const had = new Set(b.got?.key.split(',')); if (b.ids().every(id => had.has(id))) return;
  if (dlg.open) { dlg.addEventListener('close', ownAgain, { once: true }); return; } const at = S.spread ? cardsOn(b, S.spread)[0]?.id : null; await redraw(async () => { try { await load(b); } catch (e) { console.warn(e); } S.spread = spreadOfFirst(at); });
}
wants.watch(() => { wants.list(); refresh(); ownAgain(); });
// With "Missing only" the open pages stay as they are until something is chosen, as they do after a mark in this tab.
addEventListener('pageshow', e => { if (e.persisted && S.view === 'binder' && S.b?.slots) location.reload(); }); // it may have been changed on the page for that
const cardsAgain = () => { have.list(); copies(); if (S.b && (S.view === 'home' || !S.b.filter.own)) choose(S.b); refresh(); ownAgain(); };
have.watch(cardsAgain); watchCopies(cardsAgain);
// Something another device changed came from the account (account.js).
export function fromAccount(changed) {
  if (changed.includes('pins')) pinsAgain();
  if (changed.includes('settings')) { const on = store.get('prints', true) !== false, prizes = store.get('prizes', false) === true; S.cond = store.get('cond', 'mp'); if (prizes !== S.prizes) setPrizes(prizes); if (on !== S.prints) { if (S.view === 'binder') redraw(() => { S.prints = on; S.spread = top(); }); else S.prints = on; } }
  cardsAgain();
}
// The stamps of the versions on the pictures in the page, once the scan is there. Their second address comes from pictures.js, when one is missing or late.
document.addEventListener('load', e => { const i = e.target; if (i.tagName !== 'IMG' || !i.src.includes('#v=')) return; const src = i.src; picture(src).then(x => { if (x && i.src === src && x.src !== src) i.src = x.src; }); }, true);
// A picture that isn't there: the pocket shows the card's name instead.
const blank = name => { const s = document.createElement('span'); s.className = 'noimg'; s.textContent = name; return s; };
app.addEventListener('error', e => { const sign = e.target.closest?.('.emblem'); if (sign) { sign.remove(); return; } const t = e.target.closest?.('.tile, .list tr'); if (t && e.target.tagName === 'IMG') { e.target.replaceWith(blank($('b', t)?.textContent ?? '')); return; } const p = e.target.closest?.('.pocket'); if (!p) return; if (!p.dataset.card) { e.target.remove(); return; } const c = byId.get(p.dataset.card); c.failed = Date.now(); p.outerHTML = pocket(c); }, true);
app.addEventListener('error', e => { if (e.target.matches?.('.plate .logo')) e.target.remove(); }, true);
ownSwipe(dlg); dlg.addEventListener('error', e => { const sign = e.target.closest?.('.emblem'); if (sign) { sign.remove(); return; } const face = e.target.closest?.('.big .face'), c = byId.get(S.card); if (!face || !c || e.target.tagName !== 'IMG') return; if (e.target.previousElementSibling) { e.target.remove(); return; } face.closest('.big').dataset.foil = 0; e.target.outerHTML = `<span class="nopic"><b>${esc(c.name)}</b>${esc(c.set)}<br>The picture isn’t loading right now.</span>`; }, true);
addEventListener('beforeprint', () => { if (S.view === 'binder' && S.mode === 'list' && paperList) paperList.put(sorted(S.b)); else { paperList?.clear(); $('.list .rows', app)?.whole?.(); } });
let was;
function resized() {
  const book = $('.book', app); if (book) sizeIcons(book); const k = sides(); if (k === was) return;
  if (S.busy) { chore(resized); return; } const had = was; was = k; if (!had || S.view !== 'binder') return;
  if (turning) landNow(); S.spread = spreadOfFirst(first); draw(); // first stays, so turning the phone back shows the same page again
}
new ResizeObserver(resized).observe(app);
