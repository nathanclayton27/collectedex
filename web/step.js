// "Step back": one card with its foil, and scrolling goes away from it, to its page, to its whole binder, to all 1,025. On that wall a tap goes down to another Pokémon.
// It lies over the front page, which stays as it is underneath (stepdoor.js decides who starts with it). One canvas for everything; scrolling moves a camera, and every step keeps the point it came from in its place.
// Where everything is and how the camera moves: stepplan.js. Foil: casefoil.js, all of it on one hidden WebGL surface. Pockets and the wall: stepfar.js. Both come after the card.
import { lazy, style } from './get.js';
import { $, $$, calm, count, esc, limit, picture, play, rest, S, signs, siteName, store, tell, usd, app } from './app/base.js';
import { binderOf, index, load, loadFoils, owned, toCard } from './app/data.js';
import { openBinder, say, setPanel } from './app/engine.js';
import { lean, listen } from './app/lean.js';
import { borderless, soften } from './app/look.js';
import { fullOf, pacer } from './app/pace.js';
import { forget, remember } from './copies.js';
import { getJson, have, wish } from './pages.js';
import { fromHash, toHash } from './stepday.js';
import { show as showDoor, today } from './stepdoor.js';
import { between, clamp, layout, PAGEH, PAGEW, PH, PW, settled, smooth, view, whoAt, yearOf } from './stepplan.js';
import { TALL } from './walldata.js';

// How many screens of scrolling one step is. A finger that's gone a third of a screen has passed the middle, so it goes on and not back.
const PER = matchMedia('(pointer:coarse)').matches ? .62 : 1.13;
// So many pixels are meant, less is a trembling hand. One notch of a wheel is 100 to 120 in Chrome and about half of that in Firefox, however large the window is.
const FEW = 40;
const NAMES = ['The card', 'Its page', 'Its binder', 'All 1,025'], finger = matchMedia('(pointer:coarse)'), saves = () => !!navigator.connection?.saveData, wait = ms => limit(calm.matches ? 0 : ms), ROOT = new URL('.', document.baseURI).pathname;
const FOIL = ['casefoil.js', 'app/balls.js', 'app/cells.js', 'app/cosmos.js', 'app/foilart.js', 'app/foilfx.js', 'app/foilkinds.js', 'app/mosaic.js', 'app/typesheet.js']; // asked for together, not one level after the other (test/step.test.js keeps this right)
let css, foil = null, foiling = null, far = null, faring = null;
const styled = () => css ??= style(new URL('./step.css', import.meta.url)).catch(e => { css = null; throw e; });
const getFoil = () => foiling ??= (FOIL.forEach(f => document.body.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: new URL(f, import.meta.url).href }))), lazy(() => import('./casefoil.js'))).then(m => { foil = m; wake(true); }).catch(e => { foiling = null; console.warn('The card without its foil:', e?.message ?? e); });
const getFar = () => faring ??= lazy(() => import('./stepfar.js')).then(m => { far = m; m.onNews(() => wake(true)); wake(true); return m; }).catch(e => { faring = null; throw e; });

// ── whose card ── One of them for each Pokémon and card that's been shown: { mon, c, day, n, at, list }. n: pockets in its binder, at: which of them it's in; for the card of the day both are known before the binder is here.
const spots = new Map(), monOf = p => index.pokemon.find(x => x.slug === p);
async function spotOf({ p, c: id }) {
  const days = p ? await today().catch(() => null) : await today(), day = days?.card, its = day && index.pokemon.find(x => x.id === day.sp[0]);
  if (day && its && (!p || p === its.slug && (!id || id === day.id))) { const key = `${its.slug} ${day.id}`; let s = spots.get(key); if (!s) spots.set(key, s = { key, mon: its, c: toCard(day), day: true, n: day.n ?? 9, at: day.at ?? 4, room: day.room, year: day.year ?? null, list: null }); if (!p || id) return s; }
  const mon = monOf(p); if (!mon) throw new Error(`no Pokémon is called ${p}`); if (id && spots.has(`${p} ${id}`)) return spots.get(`${p} ${id}`);
  const s = { mon, day: false, list: null, year: undefined }; await fill(s, id); const old = spots.get(s.key = `${p} ${s.c.id}`); if (!old) spots.set(s.key, s); return old ?? s;
}
// The binder's cards, every version, as it opens for somebody who has never filtered it.
function fill(s, id) {
  return s.filling ??= (async () => {
    const b = await load(binderOf(`p=${s.mon.slug}`)), l = b.all.filter(c => c.sp?.includes(s.mon.id) && (S.prizes || !c.tags.includes('prize') || owned(c))); if (!l.length) throw new Error('an empty binder');
    if (!s.c) { const best = id ? null : (await getFar().then(m => m.loadWall()).catch(() => null))?.best[s.mon.id]; s.c = l.find(c => c.id === (id ?? best)) ?? [...l].filter(c => c.img).sort((x, y) => y.grade - x.grade || (y.price ?? 0) - (x.price ?? 0))[0] ?? l[0]; }
    else s.c = l.find(c => c.id === s.c.id) ?? s.c;
    if (!l.includes(s.c)) l.push(s.c); s.list = l; s.n = l.length; s.at = l.indexOf(s.c); s.cards = new Set(l.map(c => c.grp)).size; if (s === cur) { if (V.length) lay(); words(); nine(); } return s;
  })().catch(e => { s.filling = null; throw e; });
}
// The foil's name with a way to it, and a year of prices. The card of the day brings both along.
async function facts(s) {
  if (s.room === undefined) s.room = await Promise.all([loadFoils(), lazy(() => import('./foilrooms.js')), lazy(() => import('./app/foilkinds.js'))]).then(([rooms, r, k]) => { const x = s.c.foil ? r.roomOf(rooms, k.kindOf(s.c), s.c) : null; return x ? [x.key, x.name, x.cards] : null; }).catch(() => null);
  if (s.year === undefined) s.year = s.c.kept || s.c.price == null ? null : await Promise.all([getJson(`data/past/${s.c.gid}.json`), lazy(() => import('./past.js'))]).then(([f, m]) => yearOf(m.lineOf({ days: f.days, values: m.rowsOf(f, new Set([s.c.id])).get(s.c.id), today: index.home.asOf.slice(0, 10), price: s.c.price }))).catch(() => null);
}

// ── what the front page asks ──
const first = s => { const i = s.c.img && picture(s.c.img); return i ? i.then(x => { s.small = x; }) : null; };
// Everything it opens with, but no foil yet: styles, the card and its small picture.
export async function ready(state) { const [s] = await Promise.all([spotOf(state), styled(), state.at > 0 && getFar()]); await Promise.all([first(s), state.at > 0 && fill(s), !s.day && Promise.race([facts(s), limit(700)])]); if (state.own && !s.small) throw new Error('no picture of the card of the day'); s.is = true; }
export const has = state => !!pick(state)?.is;
export const isOpen = () => !!el;

// ── the page ──
let el = null, api, cur = null, own = false, under = 0, scroll, cv, g, says, rail, tip, nines, backs, P, V = [], book, wall, w = 0, h = 0, r = 1, wide = true;
let z = 0, near = 0, was = 0, dirty = true, id = 0, last = 0, moved = 0, way = 0, runs = false, held = 0, hover = -1, fly = null, waiting = 0, falling = false, watch = null, still = 0, noted = '';
const icon = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const IC = { foil: 'M12 3l1.900 5.600L19.500 10.500l-5.600 1.900L12 18l-1.900-5.600L4.500 10.500l5.600-1.900zM18.500 16.500v4M16.500 18.500h4', book: 'M5 4h10.500a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5zM8 4v16', print: 'M7 9V4h10v5M7 17H4.500V9.500h15V17H17M7 14h10v6H7z', show: 'M12 3v3M5.500 5.500l2 2M18.500 5.500l-2 2M8 10h8l1.500 7.500h-11zM5 20.500h14', trade: 'M4 8.500h14.500M15 5l3.500 3.500L15 12M20 15.500H5.500M9 12l-3.500 3.500L9 19', wall: 'M4 4.500h4.500v6H4zM10 4.500h4.500v6H10zM16 4.500h4v6h-4zM4 13h4.500v6.500H4zM10 13h4.500v6.500H10zM16 13h4v6.500h-4z', years: 'M4 6h16v14H4zM4 10h16M8 3.500v4M16 3.500v4', down: 'M12 5v14M6.500 13.500L12 19l5.500-5.500', go: 'M5 12h14M13.500 6.500L19 12l-5.500 5.500', price: 'M4 17l5-6 4 3.500L20 6M15.500 6H20v4.500' };
const door = (to, k, name, fact = '', does = '') => `<a class="step-door" href="${esc(to)}"${does && ` data-step-does="${does}"`}>${k.startsWith('<') ? k : icon(IC[k])}<span><b>${name}</b>${fact && `<small>${fact}</small>`}</span></a>`;

// state: { p, c, at, own }. own: a first visit, which starts with it. from the front page: { page, door }, and push: it gets an entry of its own in the browser's history. fade: it comes over a page that's seen already.
export function open(state, lent) {
  if (el) return; api = lent; own = !!state.own; under = lent.push ? 1 : history.state?.step?.under ?? 0; const s = pick(state); if (!s) return; el = document.createElement('section'); el.id = 'step'; el.setAttribute('aria-label', 'Card of the day'); el.classList.toggle('own', own); near = was = clamp(state.at ?? 0, 0, 3); z = near;
  el.innerHTML = `<div class="step-back" aria-hidden="true"></div><header>${own ? '' : '<button type="button" class="step-x" aria-label="Close"></button>'}<p><img src="web/icons/icon.svg?2" alt="" width="24" height="24">${siteName()}</p></header>
    <div class="step-scroll" tabindex="0" role="region" aria-label="One card, its page, its binder, all Pokémon. Scroll to step back."><div class="step-track"><i></i><i></i><i></i><i></i><div class="step-stick"><canvas class="step-world" tabindex="-1" role="application" aria-label="The wall. The arrow keys go from Pokémon to Pokémon, Enter goes down to one."></canvas><div class="step-shade"></div><div class="step-nine" role="group" aria-label="The cards on this page"></div>
    <div class="step-says">${NAMES.map(() => '<section></section>').join('')}</div><nav class="step-rail" aria-label="How far away"><i></i>${NAMES.map((n, i) => `<button type="button" data-to="${i}"><span>${n}</span></button>`).join('')}</nav>${own ? `<button type="button" class="step-start">Get started${icon(IC.go)}</button>` : ''}<button type="button" class="step-on">${icon(IC.down)}</button><p class="step-tip" aria-hidden="true" hidden></p></div></div></div>`;
  $('#app').after(el); app.inert = true; api.page?.rest(true);
  scroll = $('.step-scroll', el); cv = $('.step-world', el); g = cv.getContext('2d'); says = $$('.step-says section', el); rail = $('.step-rail', el); tip = $('.step-tip', el); nines = $('.step-nine', el); backs = $('.step-back', el); P = null; w = 0; V = []; cur = null; falling = false; noted = '';
  if (lent.push) history.pushState({ step: entry(s) }, '', hash(s));
  use(s); listeners(); listen(true); watch = new ResizeObserver(size); watch.observe(el); size(); reach(near); tellNear(); atStep(); if (near) ahead(near);
  const b = api.door?.(), from = lent.push && b?.firstChild?.getBoundingClientRect(); if (calm.matches) { /* it's just there */ } else if (from?.width && lent.push) { fly = { rect: from, t0: performance.now(), ms: 720, back: false }; el.classList.add('coming'); limit(60).then(() => el?.classList.remove('coming')); } else if (lent.fade || !lent.first) play(lent.fade ? el : $('.step-stick', el), [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
  if (!own || lent.fade) scroll.focus({ preventScroll: true }); wake(true); more(s);
}
const pick = state => state.p ? [...spots.values()].find(s => s.mon.slug === state.p && (state.c ? s.c.id === state.c : !s.day)) ?? [...spots.values()].find(s => s.mon.slug === state.p) : [...spots.values()].find(s => s.day);
// What comes after the card is seen: its large picture, its foil, then its binder.
async function more(s) {
  if (!saves() && s.c.big && s.c.big !== s.c.img) picture(s.c.big).then(i => { if (i) { s.large = i; foil?.sharpen(s.c); wake(true); } }); await wait(60); await getFoil(); if (cur !== s) return; await wait(900); if (cur !== s || !el) return; if (!saves()) ahead(1);
}
// The files and pictures of the next step, as soon as somebody sets out for it.
let got = 0; function ahead(n) {
  if (!cur) return; const s = cur, all = Promise.all([getFar(), fill(s)]); all.then(() => { for (const c of page(s)) if (c?.img) picture(c.img); if (n > 1 && cur === s && V.length) far.want(s.list, s.at, PW * V[2].S); }).catch(lost); if (n > 2) getFar().then(m => m.loadWall()).then(() => { if (cur === s && V.length) { lay(); if (was === 3) closer(3); } }).catch(lost); got = Math.max(got, n);
}
let told = false; const lost = e => { console.warn(e); if (told) return; told = true; say('Some of the cards didn’t load. Please try again.'); setTimeout(() => { told = false; }, 6000); };
const page = s => { const from = Math.floor(s.at / 9) * 9; return s.list ? s.list.slice(from, from + 9) : []; };

function use(s) {
  for (const x of spots.values()) if (x !== s) x.cv = null; cur = s; got = 0; s.cv ??= []; foil?.keep(new Set([s.c.id, ...page(s).map(c => c.id)])); const src = s.large ?? s.small; if (src) paintBack(s, src); else first(s)?.then(() => { if (cur === s && s.small) { paintBack(s, s.small); wake(true); } });
  words(); nine(); facts(s).then(() => { if (cur === s && (near !== 0 || falling)) words(); }); if (w) lay(); wake(true);
}
function paintBack(s, i) { if (backs.dataset.of === s.key) return; backs.dataset.of = s.key; const c = s.soft ??= soften(i, borderless(s.c)); const old = [...backs.children]; backs.append(c); if (old.length) play(c, [{ opacity: 0 }, { opacity: 1 }], { duration: 700 }).finished.then(() => old.forEach(x => x.remove())).catch(() => {}); }

// ── words ──
const spark = l => { const lo = Math.min(...l), hi = Math.max(...l), span = Math.max(hi - lo, hi * .06) || 1, at = l.map((v, i) => [3 + i / (l.length - 1) * 66, 27 - (v - lo + (span - hi + lo) / 2) / span * 24]); return `<svg class="step-spark" viewBox="0 0 72 30" width="72" height="30" aria-hidden="true"><path d="M${at.map(p => p.map(x => x.toFixed(1)).join(' ')).join('L')}"/><circle cx="${at.at(-1)[0]}" cy="${at.at(-1)[1].toFixed(1)}" r="3"/></svg>`; };
function words() {
  const { c, mon, day, room, year, list } = cur, many = Math.max(1, Math.ceil(cur.n / 9)), at = Math.floor(cur.at / 9), key = `pokemon/${mon.slug}`, set = [
    `${day ? `<p class="step-kick">${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>` : `<p class="step-kick">No. ${mon.id}</p>`}<h2 class="step-name" aria-label="${esc(c.name)}"><span>${signs(c.name)}</span></h2><p>${day ? 'Card of the day, from' : 'From'} ${esc(c.set)}, ${c.year}.</p><div>${room ? door(`foils#${room[0]}`, 'foil', esc(room[1]), room[2] && `${count(room[2])} cards`) : ''}${c.price == null ? door(`${key}?card=${c.id}`, 'book', 'Open the binder', '', 'card') : door(`${key}?card=${c.id}`, year ? spark(year.line) : 'price', usd(c.price), year?.was ? `${usd(year.was / 100)} a year ago` : '', 'card')}</div>`,
    `<p class="step-kick">Page ${at + 1} of ${many}</p><h2>Tap the cards you have. Print the ones you’re missing.</h2><div>${door(key, 'book', 'Open the binder', '', 'page')}${door(key, 'print', 'Print', '', 'print')}</div>`,
    `<p class="step-kick">${mon.first ? [...new Set([mon.first, mon.last].map(d => Math.floor(d / 100)))].join(' to ') : ''}</p><h2>Every ${esc(mon.name)} card.</h2><p>${list ? cur.cards < cur.n ? `With all versions that’s ${count(cur.n)}.` : `That’s ${count(cur.n)}.` : '&nbsp;'}</p><div>${door(key, 'book', 'Open', '', 'binder')}${door('case', 'show', 'Display case')}${door('trade', 'trade', 'Trade')}</div>`,
    `<p class="step-kick">All ${count(wallOf())}</p><h2>Every Pokémon has its own binder. Tap one to open it.</h2><div>${door('wall', 'wall', 'The wall')}${door('sets', 'years', 'Sets by year', `1999 to ${Math.floor(Math.max(...index.sets.map(s => s.d || 0)) / 100)}`)}</div>`];
  says.forEach((s, i) => { if (s.html !== set[i]) { s.html = set[i]; const on = s.contains(document.activeElement) && document.activeElement.dataset.stepDoes; s.innerHTML = set[i]; if (on) $(`[data-step-does=${on}]`, s)?.focus({ preventScroll: true }); } }); if (w) fitName();
}
const wallOf = () => far?.wall?.of.length ?? index.pokemon.length;
// The card's name fills its line: narrower letters first, then two lines, then smaller ones.
function fitName() {
  const b = $('.step-name', el), s = b?.firstChild; if (!s) return; const most = wide ? clamp(w * .05, 40, 72) : clamp(w * .118, 34, 58), room = b.clientWidth, put = (size, x) => { s.style.fontSize = `${size}px`; s.style.fontStretch = `${x}%`; return s.scrollWidth <= room && s.offsetWidth <= room; };
  s.style.whiteSpace = 'nowrap'; for (const x of [118, 105, 92, 80, 68]) if (put(most, x)) return; if (/\s/.test(cur.c.name)) { s.style.whiteSpace = 'normal'; for (const [k, x] of [[.8, 105], [.72, 92], [.66, 80], [.58, 74]]) if (put(most * k, x) && s.offsetHeight < most * k * 2.6) return; } let size = most * .6; s.style.whiteSpace = 'nowrap'; while (size > 15 && !put(size, 70)) size *= .92;
}
// The nine pockets as buttons, over the drawing: a press marks a card as one somebody has.
function nine() {
  const l = page(cur); nines.innerHTML = l.map(c => `<button type="button" data-step-have="${esc(c.id)}" aria-pressed="${owned(c)}" aria-label="${esc([c.name, c.no, c.set, c.variant].filter(Boolean).join(', '))}"><i></i></button>`).join(''); if (V.length) places();
}
const places = () => $$('button', nines).forEach((b, i) => { const [x, y] = book.card(Math.floor(cur.at / 9) * 9 + i), v = V[1]; Object.assign(b.style, { left: `${v.x + x * v.S}px`, top: `${v.y + y * v.S}px`, width: `${PW * v.S}px`, height: `${PH * v.S}px` }); });
function mark(b) {
  const c = page(cur).find(x => x.id === b.dataset.stepHave), on = c && !owned(c); if (!c) return; have.mark(c, on); on ? remember([c.id]) : forget([c.id]); if (on && wish.has(c)) { wish.mark(c, false); say('Added to your collection and taken off your wish list.'); } b.setAttribute('aria-pressed', on); if (on && !calm.matches) $('i', b).animate([{ transform: 'scale(0)' }, { transform: 'scale(1.3)', offset: .6 }, { transform: 'none' }], { duration: 320 }); if (!have.kept()) say('This browser isn’t saving your cards. They’ll be gone when you close this page.');
}

have.watch(() => { if (el) for (const b of $$('button', nines)) b.setAttribute('aria-pressed', have.has({ id: b.dataset.stepHave })); }); // marked in the bar's own list, or in another tab

// ── where everything is ──
function size() {
  if (!el) return; const a = el.clientWidth, b = el.clientHeight; if (!a || !b || a === w && b === h) return; w = a; h = b; wide = w > 900 || w > h * 1.2; el.classList.toggle('wide', wide); el.style.setProperty('--h', `${h}px`); P = pacer(fullOf(devicePixelRatio, w, h)); r = 0; fitName(); lay(); one = Math.round(PER * h * devicePixelRatio) / devicePixelRatio; $('.step-track', el).style.height = `${3 * one + h}px`; $$('.step-track>i', el).forEach((x, i) => { x.style.top = `${i * one}px`; }); reach(near);
}
function lay() {
  // end: beside the points there's the name of the step, except in a very low window (step.css).
  const end = h > 520 ? w - 144 : w, foot = parseFloat(getComputedStyle($('.step-says', el)).bottom) || 90, head = $('header', el), top = wide ? h * .045 : Math.max(head.offsetTop + head.offsetHeight + 2, h * .075), low = i => wide ? h - 98 : Math.max(h * .4, h - foot - says[i].offsetHeight - 16), rooms = [0, 1, 2].map(i => wide ? [w * .40, top, Math.min(w * .89, end), low(i)] : [w * .055, top, w * .865, low(i)]);
  const hall = wide ? [w * .385, 62, Math.min(w * .9, end), h - 96] : [8, top, w - 54, low(3)], no = Math.max(0, far?.wall ? far.wall.of.findIndex(t => t.n === cur.mon.id) : [...index.pokemon].sort((a, b) => a.id - b.id).indexOf(cur.mon));
  cur.no = no; ({ V, book, wall } = layout({ rooms, hall, n: cur.n, at: cur.at, of: wallOf(), no })); places(); lows = rooms.map(x => x[3]).concat(hall[3]); shade(); { const all = 230, low = wide ? h - 98 : Math.min(...lows); el.style.setProperty('--rail', `${Math.max(56, (top + low - all) / 2).toFixed(1)}px`); } dirty = true; if (got > 1 && far && cur.list) far.want(cur.list, cur.at, PW * V[2].S);
}
// The dark ground for the words begins where the cards end.
let lows = []; const shade = () => { const i = clamp(Math.floor(z), 0, 2); if (!wide && lows.length) el.style.setProperty('--low', `${(lows[i] + (lows[i + 1] - lows[i]) * smooth(z - i)).toFixed(1)}px`); };
// one: how far a step is, in whole pixels of the screen. Else Firefox comes to rest a fraction before a step, and the next swipe ends at that same step.
// beside: a finger can only come to rest at the steps next to the one it sets out from. step.css says it has to stop at each of them, but in a long quick swipe Chrome goes past one.
let one = 1; const where = () => clamp(scroll.scrollTop / one, 0, 3), beside = n => $$('.step-track>i', el).forEach((x, i) => { x.style.scrollSnapAlign = Math.abs(i - n) > 1 ? 'none' : ''; }), reach = n => { beside(n); scroll.scrollTop = n * one; };

// ── drawing ──
const wake = d => { if (d) dirty = true; if (el) id ||= requestAnimationFrame(step); }; rest.with(on => { if (!on) wake(); });
const lit = { x: .4, y: .3, tx: null, ty: null }; function light(now, dt) { const t = now / 1000, k = calm.matches ? 1 : 1 - Math.exp(-dt * 6), [x, y] = lean.live() ? [lean.x, lean.y] : lit.tx !== null ? [lit.tx, lit.ty] : calm.matches ? [.42, .3] : [.5 + .42 * Math.sin(t * .55), .38 + .22 * Math.cos(t * .43)]; lit.x += (x - lit.x) * k; lit.y += (y - lit.y) * k; }
function step(now) {
  id = 0; if (!el || document.hidden || !w) return; const dt = Math.min(.1, (now - last) / 1000); if (runs) P.saw(dt, now - moved < 200); last = now; // only what follows the one before says how fast it is
  let nz = where(); if (landed && !flight && !falling && !held && now - landed.t < 1500 && Math.abs(nz - landed.n) > .9 && Math.abs(nz - z) > .6) { reach(landed.n); nz = where(); } if (Math.abs(nz - z) > .0004) { moved = now; dirty = true; if (nz > .04) { if (got < 1) ahead(1); if (nz > .5 && got < 2) ahead(2); if (nz > 1.2 && got < 3) ahead(3); } if (!flight && !falling) way = Math.sign(nz - z); z = nz; atStep(); }
  light(now, dt); let v = view(V, calm.matches ? Math.round(z) : z); const moving = !!fly || now - moved < 200;
  if (fly) { const t = clamp((now - fly.t0) / fly.ms), e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, S0 = fly.rect.width / PW, [cx, cy] = book.card(cur.at), a = { S: S0, x: fly.rect.x - cx * S0, y: fly.rect.y - cy * S0 }; v = fly.back ? between(v, a, e) : between(a, v, e); dirty = true; if (t >= 1) { const f = fly; fly = null; f.done?.(); if (!el) return; } }
  const k = P.ratio(moving && !calm.matches); if (k !== r) { r = k; cv.width = Math.round(w * r); cv.height = Math.round(h * r); dirty = true; }
  const shiny = foil && PW * v.S > 62 && z < 1.98, pulse = z > 2.7 && !calm.matches && now - moved < 3000; if (dirty || shiny || pulse || moving) { dirty = false; draw(v, now); }
  runs = !!el && (moving || pulse || shiny && !rest.on && !calm.matches && !(P.weak && lit.tx === null && !lean.live()) || waiting-- > 0); if (runs) wake();
}
function face(s, i, c, x, y, a, b, now, part) {
  const n = i - Math.floor(s.at / 9) * 9, ours = n >= 0 && n < 9, hero = i === s.at; if (ours && a > 40 && c?.img) {
    if (foil) { const o = s.cv[n] ??= document.createElement('canvas'), small = PW * V[1].S, large = PW * V[0].S, wide = hero && a > small * 1.12 ? Math.max(a > large ? a : 0, large) : small, tall = wide * PH / PW; if (part > .02 && (!foil.paint(o, c, wide, tall, (lit.x * w - x) / a * wide, (lit.y * h - y) / b * tall, r) || o.key === '') && (o.tries = (o.tries ?? 0) + 1) < 500) waiting = 3; if (hero ? s.large : small * r > 290 && near === 1 && !saves()) foil.sharpen(c); if (o.key !== undefined && (o.width !== 300 || o.height !== 150)) { g.drawImage(o, x, y, a, b); return; } } // a canvas of the first size: its copy is still on the way (cells.js), so the plain picture stays for this frame
    const p = hero ? s.large ?? s.small ?? pics.get(c.img) : pics.get(c.img); if (p) { g.save(); g.beginPath(); if (g.roundRect) g.roundRect(x, y, a, b, a * .046); else g.rect(x, y, a, b); g.clip(); g.drawImage(p, x, y, a, b); g.restore(); return; } if (!pics.has(c.img)) { pics.set(c.img, null); picture(c.img).then(p => { pics.set(c.img, p); wake(true); }); }
  }
  if (far && c) far.pocket(g, c, x, y, a, b, r); else { g.fillStyle = '#ffffff14'; g.beginPath(); if (g.roundRect) g.roundRect(x, y, a, b, a * .046); else g.rect(x, y, a, b); g.fill(); }
}
const pics = new Map();
function draw(v, now) {
  g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; const s = cur, S = v.S, kx = S / V[3].S, tw = wall.w * kx, all = far?.wall, gone = z <= 2 || !all ? z <= 2 ? 1 : 1 - smooth((z - 2.5) / .5) * .4 : smooth((tw - wall.w * 1.05) / (wall.w * 1.6));
  // everybody
  if (z > 2 && all && !fly) {
    const a = smooth((190 - tw) / 110) * clamp((now - all.since) / 400); if (a < 1) wake(true); if (a > 0) {
      const o = wall.places[s.no], cx = v.x + book.w / 2 * S, cy = v.y + book.h / 2 * S, at = p => [cx + (p.x - o.x) * kx, cy + (p.y - o.y) * kx], tall = tw * TALL; g.globalAlpha = a; g.imageSmoothingQuality = moved > now - 200 ? 'medium' : 'high';
      for (let i = 0; i < wall.places.length && i < all.of.length; i++) { const [x, y] = at(wall.places[i]); if (x < -tw || y < -tall || x > w + tw || y > h + tall) continue; g.globalAlpha = i === s.no ? a * (1 - gone) : a; if (g.globalAlpha) far.tile(g, i, x, y, tw, r); }
      const f = smooth((z - 2.75) / .2); if (f > 0) { const ring = (i, big) => { const [x, y] = at(wall.places[i]), q = tw * big, X = clamp(x, q / 2 + 4, w - q / 2 - 4), Y = clamp(y, q * TALL / 2 + 4, h - q * TALL / 2 - 4); g.save(); g.globalAlpha = f; g.shadowColor = '#000c'; g.shadowBlur = 18; g.fillStyle = '#fff'; g.beginPath(); if (g.roundRect) g.roundRect(X - q / 2 - 2, Y - q * TALL / 2 - 2, q + 4, q * TALL + 4, 5); else g.rect(X - q / 2 - 2, Y - q * TALL / 2 - 2, q + 4, q * TALL + 4); g.fill(); g.shadowBlur = 0; far.tile(g, i, X, Y, q / .94, r); g.restore(); }; if (hover !== s.no) ring(s.no, 1.5 + (calm.matches ? 0 : .3 * Math.sin((now - moved) / 230) * clamp(1 - (now - moved) / 2900))); if (hover >= 0) ring(hover, Math.max(2, 44 / tw)); }
      g.globalAlpha = 1; } }
  // its binder, page by page
  if (gone <= 0) return; const here = Math.floor(s.at / 9), others = smooth((z - .12) / .75), pages = smooth((z - 1.15) / .7);
  for (let p = 0; p < book.many; p++) {
    if (p !== here && !pages) continue; const [px, py] = book.page(p), x = v.x + px * S, y = v.y + py * S, pw = PAGEW * S, ph = PAGEH * S; if (x > w || y > h || x + pw < 0 || y + ph < 0) continue; const part = p === here ? others : pages;
    if (part > 0) { g.globalAlpha = gone * part; g.fillStyle = '#0d1019d9'; g.beginPath(); if (g.roundRect) g.roundRect(x, y, pw, ph, 5 * S); else g.rect(x, y, pw, ph); g.fill(); g.lineWidth = clamp(.35 * S, .6, 1.6); g.strokeStyle = '#ffffff38'; g.stroke(); }
    for (let i = p * 9; i < p * 9 + 9; i++) {
      const [ax, ay] = book.card(i), sx = v.x + ax * S, sy = v.y + ay * S, sw = PW * S, sh = PH * S, a = i === s.at ? 1 : part; if (!a || sx > w || sy > h || sx + sw < 0 || sy + sh < 0) continue; g.globalAlpha = gone * a;
      if (sw > 9) { g.lineWidth = clamp(.35 * S, .5, 1.6); g.strokeStyle = '#ffffff24'; g.beginPath(); if (g.roundRect) g.roundRect(sx - S * 1.1, sy - S * 1.1, sw + S * 2.2, sh + S * 2.2, 3.4 * S); else g.rect(sx - S * 1.1, sy - S * 1.1, sw + S * 2.2, sh + S * 2.2); g.stroke(); }
      if (i < s.n) face(s, i, i === s.at ? s.c : s.list?.[i], sx, sy, sw, sh, now, a);
    } }
  g.globalAlpha = 1;
}

// ── scrolling ──
function atStep() {
  const n = Math.round(z), shown = calm.matches ? n : z; says.forEach((s, i) => { const a = clamp(1.5 - Math.abs(shown - i) * 3.4); s.style.opacity = a.toFixed(3); s.style.transform = calm.matches ? '' : `translateY(${((i - z) * 46).toFixed(1)}px)`; s.style.visibility = a > .02 ? '' : 'hidden'; });
  shade(); rail.style.setProperty('--z', (shown / 3).toFixed(4)); nines.classList.toggle('on', Math.abs(z - 1) < .05 && !falling); if (n !== near) { near = n; tellNear(); } late = 0; clearTimeout(still); still = setTimeout(settle, finger.matches ? 220 : 150);
}
function tellNear() {
  const b = $('.step-on', el); b.classList.toggle('up', near === 3); b.setAttribute('aria-label', near === 3 ? 'Back to the card' : 'Step back'); for (const x of $$('button', rail)) x.setAttribute('aria-current', +x.dataset.to === near); cv.tabIndex = near === 3 ? 0 : -1; if (near !== 3) point(-1); apart();
}
const apart = () => { says.forEach((s, i) => { s.inert = i !== near; }); };
// With a finger the browser itself comes to rest at a step (step.css). Where it stays between two of them, the page does it a moment later (late). With a wheel or a trackpad it goes on to the next one as soon as they stop.
const closer = at => far?.nearer(at === 3 && V.length ? wall.w * r : 0, wall?.places, cur?.no);
let late = 0;
function settle() {
  still = 0; if (!el || falling) return; if (held || fly) { still = setTimeout(settle, 150); return; } if (flight) return; if (Math.abs(where() - z) > .001) { wake(); return; } /* the last movement isn’t drawn yet: a slow browser would go on from where it was before */ const to = settled(was, z, way || undefined, Math.min(.09, FEW / one)); if (Math.abs(z - to) > .004 && !finger.matches && !calm.matches) return go(to); if (Math.abs(z - to) > .02) { if (finger.matches && late++) return go(to); if (finger.matches) still = setTimeout(settle, 350); return; } was = to; beside(to); note(); closer(to);
}
// Somebody scrolls on while it's on its way: it counts from where they set out, or a second turn of the wheel would lead back.
// landed: where it came to rest, and when. When Firefox takes over again it may go back at once to the step it rested at before; that's undone (step).
let flight = null, landed = null; const stop = () => { landed = null; if (flight) { was = flight.from; flight.end(); } };
function go(n, slow = 1) {
  stop(); const set = was; was = n; beside(n); const top = n * one; if (calm.matches) { reach(n); wake(true); return Promise.resolve(true); } const from = scroll.scrollTop, t0 = performance.now(), ms = (700 + 420 * Math.abs(n - z)) * slow; if (Math.abs(top - from) < 2) return Promise.resolve(true); scroll.style.scrollSnapType = 'none';
  return new Promise(done => { let on = true; const f = flight = { from: set, end(all = false) { if (!on) return; on = false; if (all) reach(n); if (flight === f) flight = null; scroll.style.scrollSnapType = ''; if (all) landed = { n, t: performance.now() }; done(all); } }; (function move(now) { if (!on || !el) return f.end(); const t = clamp((now - t0) / ms), e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2; scroll.scrollTop = from + (top - from) * e; wake(); if (t < 1) requestAnimationFrame(move); else f.end(true); })(t0); });
}

// ── the address ── The step is in it, so a reload stays there and a link leads to it. Another Pokémon is an entry of its own in the browser's history, so Back goes up to the wall again.
// under: how many entries back the front page itself is, 0 when it was never there.
const entry = (s = cur, at = near) => ({ p: s.mon.slug, c: s.c.id, at, ...(own && { own }), under }), hash = (s = cur, at = near) => ROOT + toHash({ p: s.mon.slug, at, c: s.c.id });
function note(now) { const s = cur, to = own && !near && s.day ? ROOT : hash(s), key = `${to} ${near}`; if (key === noted && !now) return; noted = key; history.replaceState({ ...history.state, step: entry(s) }, '', to); }
// The browser went back or forward. state: what's there now, null for the front page itself.
export async function follow(state) {
  if (!el) return; if (!state) { shut(); return; } if (falling) { missed = true; return; } await spotOf(state).catch(() => null); const s = pick(state); if (!s || !el) return; under = state.under ?? 0;
  if (s !== cur) { falling = true; await go(3, .6); if (!el) return; await fill(s).catch(lost); use(s); falling = false; if (again()) return; } noted = ''; await go(state.at ?? 0);
}
let missed = false; const again = () => { if (!missed) return false; missed = false; follow(history.state?.step ?? fromHash(location.hash)); return true; };

// ── to somewhere ──
// Down to all cards of another Pokémon.
async function fall(i) {
  if (falling || !far?.wall) return; const t = far.wall.of[i]; if (!t) return; if (i === cur.no) { go(2); return; } falling = true; closer(0); point(i); tip.classList.add('waiting'); tell(`${t.name}. ${t.cards === 1 ? '1 card' : `${count(t.cards)} cards`}`, 0);
  try { const s = await spotOf({ p: t.slug }); await Promise.all([first(s), fill(s), Promise.race([facts(s), limit(700)])]); if (!el) return; s.is = true; note(true); if (under) under++; history.pushState({ step: entry(s, 2) }, '', hash(s, 2)); use(s); reach(3); z = 3; point(-1); more(s); await go(2, .9); } catch (e) { lost(e); point(-1); } finally { falling = false; tip?.classList.remove('waiting'); if (el && !again()) { atStep(); wake(true); } }
}
function point(i) {
  if (i === hover) return; hover = i; tip?.classList.remove('waiting'); dirty = true; wake(); if (tip) tip.hidden = i < 0; if (i < 0 || !far?.wall) return; tip.textContent = far.label(far.wall.of[i]); const p = wall.places[i], big = Math.max(wall.w * 2, 44) * TALL / 2, half = tip.offsetWidth / 2 + 8, y = wall.y + p.y, up = y - big > 60; tip.style.transform = `translate(${clamp(wall.x + p.x, half, w - half).toFixed(1)}px,${(up ? y - big - 8 : y + big + 8).toFixed(1)}px) translate(-50%,${up ? '-100%' : '0'})`;
}
// Into the binder, at the page of card c. The card flies along: it lies in a tile of the size it has right now, as on the front page (enterFrom in app/look.js).
async function enter(c, does) {
  if (!cur || falling || S.busy) return; stop(); note(true); const s = cur, v = view(V, z), i = Math.max(0, s.list?.indexOf(c) ?? s.at), [x, y] = book.card(i), box = document.createElement('div'); box.className = 'step-tile'; box.innerHTML = c.img ? `<img crossorigin="anonymous" src="${esc(c.img)}" alt="">` : ''; Object.assign(box.style, { left: `${v.x + x * v.S}px`, top: `${v.y + y * v.S}px`, width: `${PW * v.S}px`, height: `${PH * v.S}px` }); el.append(box); app.inert = false;
  const set = does === 'card' && index.sets.find(q => !q.mixed && q.groups.includes(c.gid)); await openBinder(`p=${s.mon.slug}`, box, null, set ? [set.slug, c.no] : undefined, c.id); if (S.view !== 'binder') { app.inert = true; box.remove(); return; } if (does === 'print') await setPanel('paper');
}
function leave() { store.set('stepped', true); if (under) { history.go(-under); return; } const { step, ...rest } = history.state ?? {}; history.replaceState(rest, '', ROOT); shut(); }
// The front page is there again. The card goes back to where its small one lies.
function shut(now) {
  if (!el) return; const me = el, b = api.door?.(); stop(); showDoor(cur?.day ? cur.c : null); app.inert = false; api.page?.rest(false); api.page?.lift?.(); const to = b?.firstChild?.getBoundingClientRect(), end = () => { if (el !== me) return; watch.disconnect(); for (const [t, f, o] of heard) removeEventListener(t, f, o); heard.length = 0; me.remove(); el = null; cancelAnimationFrame(id); id = 0; listen(false); clearTimeout(still); for (const s of spots.values()) s.cv = null; };
  if (now || calm.matches || S.view !== 'home') { end(); } else if (to?.width && cur.day && z < 2.2) { me.classList.add('going'); fly = { rect: to, t0: performance.now(), ms: 560, back: true, done: end }; wake(true); setTimeout(end, 1500); } else { me.classList.add('going', 'fades'); setTimeout(end, 300); }
  if (!now && S.view === 'home') (b?.offsetWidth ? b : app).focus({ preventScroll: true });
}

// ── hands ──
const heard = [], hear = (t, f, o) => { addEventListener(t, f, o); heard.push([t, f, o]); };
function listeners() {
  hear('uncover', e => { e.preventDefault(); leave(); });
  scroll.addEventListener('scroll', () => wake(), { passive: true }); for (const t of ['wheel', 'touchstart', 'pointerdown']) scroll.addEventListener(t, () => { if (!falling) stop(); }, { passive: true });
  scroll.addEventListener('touchstart', () => { held = 1; if (!falling) beside(near); }, { passive: true }); for (const t of ['touchend', 'touchcancel']) scroll.addEventListener(t, e => { held = e.touches.length; }, { passive: true });
  const stick = $('.step-stick', el), aim = e => { const q = el.getBoundingClientRect(); lit.tx = (e.clientX - q.left) / w; lit.ty = (e.clientY - q.top) / h; if (calm.matches) wake(true); return [e.clientX - q.left, e.clientY - q.top]; }, on = (x, y) => near === 3 && z > 2.85 && !falling && far?.wall ? whoAt(wall, x, y) : -1;
  stick.addEventListener('pointermove', e => { const [x, y] = aim(e); if (e.pointerType !== 'mouse') return; const i = e.target.closest('a,button') ? -1 : on(x, y); if (near === 3 && !falling) point(i); stick.style.cursor = i >= 0 || !e.target.closest('a,button') && (z < .6 || z > 1.4 && z < 2.4 && pageAt(x, y) >= 0) ? 'pointer' : ''; }); stick.addEventListener('pointerdown', e => { const [x, y] = aim(e); if (e.pointerType !== 'mouse' && !e.target.closest('a,button')) { const i = on(x, y); if (i >= 0) point(i); } }, { passive: true });
  for (const t of ['pointerleave', 'pointerup', 'pointercancel']) stick.addEventListener(t, e => { if (e.pointerType !== 'mouse' || t === 'pointerleave') { lit.tx = lit.ty = null; if (!falling && t !== 'pointerup') point(-1); } });
  const pageAt = (x, y) => { const v = view(V, z), X = (x - v.x) / v.S, Y = (y - v.y) / v.S; for (let p = 0; p < book.many; p++) { const [a, b] = book.page(p); if (X > a && X < a + PAGEW && Y > b && Y < b + PAGEH) return p; } return -1; };
  el.addEventListener('click', e => {
    const at = q => e.target.closest(q), plain = !(e.ctrlKey || e.metaKey || e.shiftKey || e.button); let b; if (b = at('[data-to]')) { go(+b.dataset.to); return; } if (at('.step-on')) { go(near === 3 ? 0 : near + 1); return; } if (at('.step-x,.step-start')) { leave(); return; } if (b = at('[data-step-have]')) { mark(b); return; }
    if (b = at('[data-step-does]')) { if (!plain) return; e.preventDefault(); enter(cur.c, b.dataset.stepDoes); return; } if (at('a,button,header')) { if (at('a')) note(true); return; } const q = el.getBoundingClientRect(), x = e.clientX - q.left, y = e.clientY - q.top;
    if (z < .6) { const v = view(V, z), [cx, cy] = book.card(cur.at); if (x > v.x + cx * v.S && x < v.x + (cx + PW) * v.S && y > v.y + cy * v.S && y < v.y + (cy + PH) * v.S) go(1); return; } if (z > 1.4 && z < 2.4) { const p = pageAt(x, y); if (p < 0) return; if (p === Math.floor(cur.at / 9) || !cur.list) go(1); else enter(cur.list[p * 9]); return; } if (z >= 2.6) { const i = on(x, y); if (i >= 0) fall(i); }
  });
  hear('keydown', keys, true); hear('visibilitychange', () => wake(true), true);
  // Binders in the bar is the front page itself.
  hear('click', e => { if (e.target.closest?.('.places [data-place=binders]') && !(e.ctrlKey || e.metaKey || e.shiftKey)) { e.preventDefault(); e.stopPropagation(); leave(); } }, true);
  const gone = new MutationObserver(() => { if (S.view !== 'home') { gone.disconnect(); shut(true); } }); gone.observe(app, { attributes: true, attributeFilter: ['data-view'] });
}
function keys(e) {
  if (e.altKey || e.ctrlKey || e.metaKey || $('dialog[open]') || e.target.closest?.('.places,.hand,input,textarea')) return; const k = e.key, inside = el.contains(e.target) || e.target === document.body; if (!inside) return; const on = () => { e.preventDefault(); e.stopPropagation(); };
  if (k === 'Escape') { if (!own) { on(); leave(); } return; } if (k === 'Home') { on(); go(0); return; } if (k === 'End') { on(); go(3); return; }
  const by = { PageDown: 1, PageUp: -1, ...(!e.target.closest('a,button') && { ' ': e.shiftKey ? -1 : 1 }) }[k]; if (by) { on(); go(clamp(was + by, 0, 3)); return; } const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
  if (e.target === cv && near === 3 && far?.wall) { if (k === 'Enter' && hover >= 0) { on(); fall(hover); } else if (dir) { on(); const i = hover < 0 ? cur.no : hover + dir[0] + dir[1] * wall.cols; if (i >= 0 && i < far.wall.of.length) { point(i); tell(far.label(far.wall.of[i]), 80); } } return; }
  if (dir?.[1]) { on(); go(clamp(was + dir[1], 0, 3)); } else if (dir || k === 'Enter' && e.target === document.body) { on(); }
}
// For the tests: what's seen right now.
export const look = () => el && { z, near, was, p: cur.mon.slug, c: cur.c.id, day: cur.day, n: cur.n, at: cur.at, list: !!cur.list, falling, rests: !still, flying: !!flight, fly: !!fly, foil: !!foil, wide, w, h, r, card: (v => { const [x, y] = book.card(cur.at); return [v.x + x * v.S, v.y + y * v.S, PW * v.S, PH * v.S]; })(view(V, z)), wall: far?.wall && { x: wall.x, y: wall.y, w: wall.w, cols: wall.cols, of: far.wall.of.map(t => t.slug), at: p => [wall.x + wall.places[p].x, wall.y + wall.places[p].y] }, own, hover };
