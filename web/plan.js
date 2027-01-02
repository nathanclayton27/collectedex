// The page where someone puts a binder of their own together. One pocket is always the next one: a card that's tapped goes there. Cards can be dragged too, also from page to page.
// What's in the binder is kept after every change (made.js); the site then opens it like any other binder.
import { lazy } from './get.js';
import { have, lost, SESSION, store, wish } from './pages.js';
import { $, $$, calm, clamp, copyText, count, esc, ownSwipe, picture, total, usd } from './app/base.js';
import { byId, index, load, loadIndex, binderOf, pin } from './app/data.js';
import { cardsOf, findCards } from './findcards.js';
import { addPage, dropMade, dropPage, empty, keepMade, linkOf, madeOne, MOST, movePage, nameless, newId, perPage, pour, put, resize, staysApart, whole } from './made.js';

const SHOWN = 90, asked = new URLSearchParams(location.search).get('b'), kept = asked && madeOne(asked);
let b = kept ?? { id: newId(), name: '', size: '3', slots: whole([], '3') }, fresh = !kept, stored = !fresh, spread = 0, at = 0, undo = [], list = [], shown = SHOWN, from = have.list().length ? 'mine' : wish.list().length ? 'wish' : 'popular', drag = null;
const book = $('#book'), tray = $('#cards'), per = () => perPage(b.size), pages = () => b.slots.length / per(), wide = matchMedia('(min-width:900px), (min-width:600px) and (orientation:landscape)'), sides = () => wide.matches ? 2 : 1, filled = () => b.slots.filter(Boolean);
const across = () => +b.size[0], open = () => Array.from({ length: sides() }, (_, i) => spread * sides() + i), here = i => open().includes(Math.floor(i / per())), nameOf = c => c ? [c.name, c.no].filter(Boolean).join(' ') : 'A card', where = i => `pocket ${i % per() + 1} on page ${Math.floor(i / per()) + 1}`;
const say = (text, ms = Math.max(3200, text.length * 65)) => { const p = $('#say'); p.textContent = text; p.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => p.classList.remove('on'), ms); };

// A picture as the site shows it: with the stamp of this version, if it has one.
function pictures(box) { for (const i of $$('img[data-v]', box)) { const src = i.dataset.v; delete i.dataset.v; picture(src).then(p => { if (p && i.isConnected) i.src = p.src; }); } }
const img = (c, lazy = '') => c?.img ? `<img crossorigin="anonymous" ${lazy} src="${esc(c.img.split('#')[0])}"${c.img.includes('#') ? ` data-v="${esc(c.img)}"` : ''} alt="" draggable="false">` : `<b><i class="nm" style="--n:${Math.max(...nameOf(c).split(/[\s-]+/).map(w => w.length))}">${esc(nameOf(c))}</i></b>`;

// ── what changes the binder ──
// Every change goes through here: it's kept, it can be undone, and the page follows.
function change(next, words) {
  if (next.slots === b.slots && next.name === undefined && !next.size) return;
  undo.push({ name: b.name, size: b.size, slots: b.slots }); if (undo.length > 60) undo.shift(); b = { ...b, ...next }; save(); if (words) say(words); draw();
}
function save() {
  if (fresh) { fresh = false; history.replaceState(null, '', `plan?b=${b.id}`); const ok = keepMade(b); stored = ok !== false; pin({ key: `made=${b.id}`, filter: {} }, true); if (ok === false) say('This browser isn’t saving your binder. It’ll be gone when you close this page.', 8000); return; }
  if (keepMade(b) === false) say('There’s no room left in this browser, so the last change isn’t saved.', 8000);
}
const FULL = `This binder is full. It holds ${count(MOST)} cards.`;
// The next empty pocket: on the open pages first, then further on. null when every page is full.
const nextEmpty = (i = 0) => { const s = b.slots, first = open()[0] * per(), a = s.findIndex((x, n) => !x && n >= i && here(n)); if (a >= 0) return a; const c = s.findIndex((x, n) => !x && n >= first); return c >= 0 ? c : null; };
function show(i) { const to = Math.floor(Math.floor(i / per()) / sides()); if (to !== spread) spread = to; }
function place(id) {
  const c = byId.get(id); let i = at, slots = b.slots; if (!slots.includes(id) && filled().length >= MOST && !slots[i]) return say(FULL); if (i === null || slots[i] === id) i = nextEmpty();
  if (i === null) { slots = addPage(slots, per(), pages()); if (slots === b.slots) return say('This binder can’t take any more pages.'); i = b.slots.length; }
  const old = slots.indexOf(id), was = slots[i], next = put(slots, id, i); show(i); at = next.findIndex((x, n) => !x && n > i && here(n)); if (at < 0) at = null;
  const words = old >= 0 ? `Moved to ${where(i)}.` : was ? `${nameOf(c)} took the place of ${nameOf(byId.get(was))}.` : ''; change({ slots: next }, words); if (at === null) { at = nextEmpty(); mark(); } land(i);
}
function move(i, to) { if (i === to) return; const id = b.slots[i], two = b.slots[to]; at = null; change({ slots: put(b.slots, id, to) }, two ? 'They traded places.' : ''); at = nextEmpty(); mark(); land(to); }
function take(i) { const c = byId.get(b.slots[i]); change({ slots: empty(b.slots, i) }, `${nameOf(c)} is out of the binder.`); at = i; mark(); $(`[data-at="${i}"]`, book)?.focus({ preventScroll: true }); }
// A card settles into its pocket.
function land(i) { if (calm.matches) return; $(`[data-at="${i}"] :is(img,b)`, book)?.animate([{ transform: 'translateY(-14px) scale(1.1) rotate(-2deg)', opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,1.2,.4,1)' }); }

// ── the pages ──
const cross = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', chev = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d < 0 ? 'M14 5l-7 7 7 7' : 'M10 5l7 7-7 7'}"/></svg>`;
function draw() {
  const n = pages(); spread = clamp(spread, 0, Math.ceil(n / sides()) - 1); if (at !== null && at >= b.slots.length) at = null;
  const focus = document.activeElement?.closest?.('#book [data-at]')?.dataset.at;
  document.body.style.setProperty('--ratio', across() * 63 / (per() / across() * 88)); document.body.style.setProperty('--n', sides()); book.style.setProperty('--c', across());
  book.innerHTML = open().map(p => p < n ? `<div class="sheet"><div class="page" role="group" aria-label="Page ${p + 1}">${b.slots.slice(p * per(), (p + 1) * per()).map((id, i) => { const s = p * per() + i, c = byId.get(id); return `<div class="pk${id ? ' has' : ''}"><button type="button" class="spot" data-at="${s}" aria-label="${esc(`Pocket ${i + 1} on page ${p + 1}, ${id ? nameOf(c) : 'empty'}`)}">${id ? img(c) : ''}</button>${id ? `<button type="button" class="out" data-out="${s}" aria-label="Take out ${esc(nameOf(c))}">${cross}</button>` : ''}</div>`; }).join('')}</div>
    <div class="foot"><span><i>Page </i>${p + 1}<i class="of"> of ${n}</i></span>${n > 1 ? `<button type="button" data-page="${p}" data-to="-1" aria-label="Move page ${p + 1} forward"${p ? '' : ' disabled'} title="Move this page forward">${chev(-1)}</button><button type="button" data-page="${p}" data-to="1" aria-label="Move page ${p + 1} back"${p < n - 1 ? '' : ' disabled'} title="Move this page back">${chev(1)}</button><button type="button" data-page="${p}" data-to="0" aria-label="Take out page ${p + 1}" title="Take this page out">${cross}</button>` : ''}</div></div>` : '<div class="sheet none"><button type="button" class="newpage">Add a page</button></div>').join('');
  pictures(book); $('[data-go="-1"]').disabled = !spread; $('[data-go="1"]').disabled = spread >= Math.ceil(n / sides()) - 1;
  const cards = filled(), worth = cards.reduce((a, id) => a + (byId.get(id)?.price ?? 0), 0); $('#sum').textContent = cards.length ? `${count(cards.length)} ${cards.length === 1 ? 'card' : 'cards'}, ${total(worth)}` : 'No cards yet';
  $('#undo').disabled = !undo.length; $('#share').disabled = !cards.length; const v = $('#view'); if (cards.length) { v.href = `./?made=${b.id}`; v.removeAttribute('aria-disabled'); } else { v.removeAttribute('href'); v.setAttribute('aria-disabled', 'true'); } $('#drop').hidden = fresh; if (fresh) $('#sure').hidden = true;
  if (document.activeElement !== $('#name')) $('#name').value = b.name || nameless; fitName(); $('#size').value = [...$('#size').options].some(o => o.value === b.size) ? b.size : other(b.size); document.title = `${b.name || nameless} · ${$('meta[name=site]')?.content ?? 'CollecteDex'}`;
  $('#more').hidden = !!$('.newpage', book); mark(); if (focus !== undefined) $(`[data-at="${focus}"]`, book)?.focus({ preventScroll: true }); used();
}
// A size from another page of the site, such as 4×4.
function other(size) { const [c, r] = [size[0], size[2] ?? size[0]]; $('#size').add(new Option(`${c}×${r} pages`, size)); return size; }
function mark() { for (const p of $$('[data-at]', book)) p.toggleAttribute('data-next', +p.dataset.at === at); }
function used() { const inside = new Set(b.slots); for (const e of $$('[data-id]', tray)) e.classList.toggle('in', inside.has(e.dataset.id)); all(); }
function go(dir) { const n = Math.ceil(pages() / sides()), to = clamp(spread + dir, 0, n - 1); if (to === spread) return false; spread = to; if (!drag) at = nextEmpty(); draw(); if (!calm.matches) book.animate([{ transform: `translateX(${dir * 26}px)`, opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'ease-out' }); return true; }

book.addEventListener('click', e => {
  if (drag?.done) return; const out = e.target.closest('[data-out]'), spot = e.target.closest('[data-at]'), page = e.target.closest('[data-page]'); if (e.target.closest('.newpage')) return more();
  if (out) return take(+out.dataset.out); if (page) { const p = +page.dataset.page, d = +page.dataset.to; at = null; if (d) { change({ slots: movePage(b.slots, per(), p, p + d) }, `Now it’s page ${p + d + 1}.`); show((p + d) * per()); } else { const n = b.slots.slice(p * per(), (p + 1) * per()).filter(Boolean).length; change({ slots: dropPage(b.slots, per(), p) }, n ? `Page ${p + 1} is out, with ${n === 1 ? 'its card' : `its ${n} cards`}. Undo brings it back.` : `Page ${p + 1} is out.`); } at = nextEmpty(); draw(); return; }
  if (!spot) return; const i = +spot.dataset.at;
  // A chosen card goes to the pocket that's tapped next.
  if (at !== null && at !== i && b.slots[at]) return move(at, i); at = at === i && b.slots[i] ? nextEmpty() : i; mark(); if (at === i && b.slots[i]) say(`${nameOf(byId.get(b.slots[i]))}: now tap the pocket it should go to.`);
});
function more() { const n = pages(), next = addPage(b.slots, per(), n); if (next === b.slots) return say('This binder can’t take any more pages.'); change({ slots: next }); at = n * per(); show(at); draw(); }

// ── the cards to put in ──
let turn = 0;
async function gather(stay) { // stay: the same list once more, with what was added since
  const text = $('#q').value.trim(), mine = ++turn, note = $('#tally'); for (const s of $$('[data-from]')) s.setAttribute('aria-pressed', !text && s.dataset.from === from);
  $('.seg').hidden = !have.list().length && !wish.list().length; const slow = setTimeout(() => { note.textContent = 'Looking…'; }, 250); let l, failed;
  try { l = text ? await findCards(text) : from === 'popular' || !(from === 'mine' ? have : wish).list().length ? index.popular.flatMap(x => x.fan ?? []) : await cardsOf(`${from}=all`); } catch (e) { console.warn(e); failed = true; } clearTimeout(slow); if (mine !== turn) return;
  list = l ?? []; if (stay !== true) shown = SHOWN; note.textContent = failed ? 'The cards didn’t load. Please try again.' : text ? list.length ? `${count(list.length)} found` : 'Nothing found.' : from !== 'popular' && !(from === 'mine' ? have : wish).list().length ? from === 'mine' ? 'You haven’t marked any cards yet. These are popular.' : 'Your wish list is empty. These cards are popular.' : from === 'popular' ? 'Popular cards' : `${count(list.length)} ${list.length === 1 ? 'card' : 'cards'}`; if (stay !== true) tray.scrollTo(0, 0); cards();
}
function cards() {
  tray.innerHTML = list.slice(0, shown).map(c => `<button type="button" class="card" data-id="${esc(c.id)}" aria-label="${esc([nameOf(c), c.set, c.variant, c.price == null ? '' : usd(c.price)].filter(Boolean).join(', '))}">${img(c, 'loading="lazy"')}<span><b>${esc(c.no || c.name)}</b>${c.price == null ? '' : `<i>${usd(c.price)}</i>`}<em>${esc(c.variant && c.variant !== 'Regular' ? c.variant : c.set)}</em></span></button>`).join('') + (list.length > shown ? '<button type="button" class="further">Show more</button>' : ''); pictures(tray); used();
}
function all() { const inside = new Set(b.slots), left = list.filter(c => !inside.has(c.id)).length, a = $('#all'); a.hidden = left < 2; a.textContent = left < list.length ? `Add the other ${count(left)}` : `Add all ${count(left)}`; }
tray.addEventListener('click', e => { if (drag?.done) return; if (e.target.closest('.further')) { shown += SHOWN; cards(); return; } const c = e.target.closest('[data-id]'); if (c) place(c.dataset.id); });
$('#all').addEventListener('click', () => { const before = filled().length, next = pour(b.slots, list.map(c => c.id), open()[0] * per(), per()), n = next.filter(Boolean).length - before; if (!n) return say(FULL); const inside = new Set(next), left = list.filter(c => !inside.has(c.id)).length; at = null; change({ slots: next }, `${count(n)} ${n === 1 ? 'card' : 'cards'} added. ${left ? `The other ${left === 1 ? 'one doesn’t' : `${count(left)} don’t`} fit: a binder holds ${count(MOST)} cards.` : 'Undo takes them out again.'}`); at = nextEmpty(); mark(); });
let later; $('#q').addEventListener('input', () => { clearTimeout(later); later = setTimeout(gather, 240); }); $('#tray form').addEventListener('submit', e => { e.preventDefault(); clearTimeout(later); gather(); });
for (const s of $$('[data-from]')) s.addEventListener('click', () => { from = s.dataset.from; $('#q').value = ''; gather(); });

// ── dragging ── With a finger it starts when the card is pulled across the direction its list scrolls in; along it, the list scrolls.
ownSwipe(book); ownSwipe(tray); addEventListener('pointerdown', e => {
  drag = null; if (e.button) return; const card = e.target.closest?.('#cards [data-id]'), spot = e.target.closest?.('#book .has [data-at]'), el = card ?? spot; if (!el) return;
  drag = { el, id: card ? card.dataset.id : b.slots[spot.dataset.at], i: card ? null : +spot.dataset.at, x: e.clientX, y: e.clientY, pointer: e.pointerId };
});
addEventListener('pointermove', e => {
  const d = drag; if (!d || d.pointer !== e.pointerId || d.done) return;
  if (!d.ghost) {
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) return; const pic = $('img,b', d.el), r = pic.getBoundingClientRect(), g = d.ghost = document.createElement('div'); g.id = 'ghost'; g.style.width = `${Math.max(84, Math.min(150, r.width))}px`; g.append(pic.cloneNode(true)); document.body.append(g); d.el.classList.add('gone'); document.body.classList.add('dragging'); try { d.el.setPointerCapture(e.pointerId); } catch {}
  }
  d.ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-56%) rotate(-3deg)`; aim(d, e.clientX, e.clientY);
});
function aim(d, x, y) {
  const under = document.elementFromPoint(x, y), spot = under?.closest?.('[data-at]') ?? $('.spot', under?.closest?.('.pk') ?? document.createElement('i')); if (spot !== d.over) { d.over?.classList.remove('drop'); spot?.classList.add('drop'); d.over = spot; }
  d.off = d.i !== null && !!under?.closest?.('#tray'); $('#tray').classList.toggle('drop', d.off);
  // Held at the edge, the pages turn, one after the other.
  const r = $('#stage').getBoundingClientRect(), edge = y > r.top && y < r.bottom ? x < r.left + 44 ? -1 : x > r.right - 44 ? 1 : 0 : 0; if (edge !== d.edge) { clearInterval(d.t); d.edge = edge; if (edge) d.t = setInterval(() => { if (drag === d && go(edge)) { d.over = null; } }, 650); }
}
function end(e, drop) {
  const d = drag; if (!d || d.pointer !== e.pointerId) return; clearInterval(d.t); if (!d.ghost) { drag = null; return; } d.ghost.remove(); document.body.classList.remove('dragging'); d.el.classList.remove('gone'); d.over?.classList.remove('drop'); $('#tray').classList.remove('drop');
  d.done = true; setTimeout(() => { if (drag === d) drag = null; }); // the click that follows isn't one
  if (!drop) return draw(); if (d.off) return take(d.i); const to = d.over?.isConnected ? +d.over.dataset.at : null; if (to === null) { at = nextEmpty(); return draw(); } if (d.i !== null) move(d.i, to); else { at = to; place(d.id); }
}
addEventListener('pointerup', e => end(e, true)); addEventListener('pointercancel', e => end(e, false)); addEventListener('dragstart', e => { if (e.target.closest?.('#book,#cards')) e.preventDefault(); });

// ── keys and buttons ──
addEventListener('keydown', e => {
  if (drag?.ghost && e.key === 'Escape') return end({ pointerId: drag.pointer }, false); const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !typing) { e.preventDefault(); back(); return; }
  const spot = e.target.closest?.('[data-at]'); if (!spot) return; const i = +spot.dataset.at, step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -across(), ArrowDown: across() }[e.key];
  if (step) { e.preventDefault(); const to = clamp(i + step, 0, b.slots.length - 1); if (!here(to)) { show(to); draw(); } $(`[data-at="${to}"]`, book)?.focus({ preventScroll: true }); } else if (/^(Delete|Backspace)$/.test(e.key) && b.slots[i]) { e.preventDefault(); take(i); }
});
function back() { const u = undo.pop(); if (!u) return; b = { ...b, ...u }; save(); at = nextEmpty(); $('#name').value = b.name || nameless; draw(); }
$('#undo').addEventListener('click', back); for (const a of $$('[data-go]')) a.addEventListener('click', () => go(+a.dataset.go)); $('#more').addEventListener('click', more);
// 16 px at least: below that an iPhone zooms in when the field is tapped.
function fitName() {
  const n = $('#name'); n.style.fontStretch = n.style.fontSize = ''; if (document.activeElement === n) return;
  for (const [stretch, size] of [[92], [74], [58], [54, 19], [50, 17], [50, 16]]) { if (n.scrollWidth <= n.clientWidth) return; n.style.fontStretch = `${stretch}%`; if (size) n.style.fontSize = `${size}px`; }
}
for (const e of ['focus', 'blur']) $('#name').addEventListener(e, fitName);
addEventListener('resize', fitName); document.fonts?.ready.then(fitName);
$('#name').addEventListener('change', e => { const name = e.target.value.replace(/\s+/g, ' ').trim(); if (name && name !== (b.name || nameless)) change({ name }); e.target.value = b.name || nameless; }); $('#name').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); }); $('#name').addEventListener('focus', e => { if (!b.name) e.target.select(); });
$('#size').addEventListener('change', e => { const size = e.target.value, first = b.slots.slice(open()[0] * per()).find(Boolean); at = null; change({ size, slots: resize(b.slots, b.size, size) }, staysApart(b.slots, b.size, size) ? '' : `Pages were put together so all ${count(filled().length)} cards fit.`); if (first) show(b.slots.indexOf(first)); at = nextEmpty(); draw(); });
$('#drop').addEventListener('click', () => { $('#sure').hidden = false; $('#drop').hidden = true; $('#no').focus(); }); $('#no').addEventListener('click', () => { $('#sure').hidden = true; $('#drop').hidden = false; $('#drop').focus(); });
$('#yes').addEventListener('click', () => { pin({ key: `made=${b.id}` }, false); dropMade(b.id); location.href = 'collection'; });
$('#share').addEventListener('click', async () => {
  const home = JSON.parse($('#cloud')?.textContent || 'null')?.home ?? new URL('./', document.baseURI).href, url = `${home}#${linkOf({ ...b, name: b.name || nameless })}`;
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: b.name || nameless, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  say(await copyText(url) ? 'Link copied. It opens a copy of this binder as it is now.' : 'The link couldn’t be copied here.');
});

// ── start ──
globalThis.fits = true; try { sessionStorage.removeItem('binder-again'); } catch {}
wide.addEventListener('change', () => { spread = Math.floor(spread * (wide.matches ? .5 : 2)); draw(); });
// Another tab or another device changed it, or the browser brought back this page from before a change.
function again() {
  const now = !fresh && madeOne(b.id); if (!fresh && !now) { if (!stored) return; fresh = true; say('This binder was deleted. Change something here if you want to keep it after all.', 8000); return; } // it used to come back without a word, with the next change here
  if (now && JSON.stringify(now) !== JSON.stringify({ ...b, name: b.name || nameless })) { const was = b.slots[at]; b = now; undo = []; if (at !== null && b.slots[at] !== was) at = nextEmpty(); /* else the next card here would take the place of one that was put in there */ fetchCards().then(draw); } }
// Cards added above the bar or in another tab are there to put in.
const added = which => { if (drag?.ghost) { setTimeout(added, 400, which); return; } if (from === 'popular' && (which === 'mine' ? have : wish).list().length) from = which; $('.seg').hidden = !have.list().length && !wish.list().length; if (from === which && !$('#q').value.trim()) gather(true); };
have.watch(() => added('mine')); wish.watch(() => added('wish'));
addEventListener('storage', e => { if (e.key === 'binder-made') again(); }); addEventListener('pageshow', e => { if (e.persisted) again(); });
async function fetchCards() { const x = !fresh && filled().some(id => !byId.has(id)) && binderOf(`made=${b.id}`); if (!x) return; await load(x); if (x.slots.some((id, i) => id !== b.slots[i])) b = { ...b, slots: x.slots }; }
if (asked && !kept) { say('That binder isn’t saved in this browser. This is a new one.', 6000); history.replaceState(null, '', 'plan'); }
draw(); try { await loadIndex(); await fetchCards(); at = nextEmpty(); draw(); } catch (e) { console.error(e); say(lost('The cards didn’t load. Please reload the page.'), 20000); }
gather();
const cloud = JSON.parse($('#cloud')?.textContent || 'null'); if (cloud && store.get(SESSION)) lazy(() => import('./account.js')).then(m => m.account({ cloud, redraw: again })).catch(console.warn);
