// How the site looks and moves: the picture of a card fills the screen, and everything else sits directly on it.
import { lazy } from '../get.js';
import { address } from '../pictures.js';
import { have } from '../pages.js';
import { $, $$, app, sixtieths, calm, clamp, count, dlg, esc, gotten, inPocket, lead, limit, mix, offerTour, phone, picture, play, S, signs, siteName, slim, spring, usd, wait, total } from './base.js';
import { rel } from '../shops.js';
import { nth, pageOf } from '../dear.js';
import { CART } from '../buy.js';
import { browseHTML, browseReady } from './browse.js';
import { amongAll, binderOf, choose, fillPins, front, index, load, orderPins, owned, pinned, sparesOf, titleOf, worth, years } from './data.js';
import { joinedButton } from './joined.js';
import { cardsOn, faceOf, filterRow, home, legendRow, part, pinIcon, pinSwitch, say, shops, sides, paidNote, underShops, turning, viewSwitch, farButton } from './engine.js';
import { sizeSwitch } from './sizes.js';
import { covers } from './bend.js';
import { foilOn, Glass } from './later.js';
import { under } from './under.js';
import { resting as lying, through } from './through.js';
import { lay, part as cutRings, shape, slide } from './rings.js';
import { ahead as cardFirst, cover, dailyButton } from '../stepdoor.js';

import { rest } from './base.js';
import { part as portion, store as kept } from './base.js';
// Five cards for a fan (the third stands in front); its picture fills the screen behind them.
// The three on the first page: the best looking ones, of different Pokémon where the binder has several, and of different kinds. The best lies in the middle.
export function trio(b) {
  const rest = [...(b.whole ? b.cards : b.one ?? b.cards ?? [])].filter(c => c.img).sort((x, y) => y.grade - x.grade || (y.price ?? 0) - (x.price ?? 0)), out = [], who = c => c.sp?.length ? c.sp.join() : c.name.replace(/[^\p{L}' ].*$/u, '').trim();
  const take = same => { for (const c of rest) { if (out.length === 3) return; if (!out.some(o => o.img === c.img || same(o, c))) out.push(c); } };
  if (!(b.members && !b.filter?.line)) take((o, c) => who(o) === who(c)); take((o, c) => o.rarity === c.rarity); take(() => false); return out.length === 3 ? [out[1], out[0], out[2]] : out.length === 2 ? out : [];
}
const fanned = b => { const three = b.logo ? [] : trio(b); return three.length ? `<div class="trio">${three.map((c, i) => { const k = three.length === 3 ? i - 1 : i - .5; return `<button type="button" class="fanned" data-card="${esc(c.id)}" data-lean="${k * 11}" style="--k:${k};--a:${Math.abs(k)}" aria-label="${esc([c.name, c.no, c.set].filter(Boolean).join(', '))}"><img crossorigin="anonymous" src="${esc(c.img)}" alt="" draggable="false"></button>`; }).join('')}</div>` : ''; };
// A Trainer's strip from the photo booth, taped to their first page: [[picture, left, top, width]], the part of the card in thousandths of it. It leads to everybody's (../trainers.js).
const taped = b => b.strip?.length && !onlyThose(b) ? `<a class="photos" href="trainers#${esc(b.slug)}" aria-label="${esc(b.name)} among all photo strips" draggable="false"><span style="--n:${b.strip.length}">${b.strip.map(([src, x, y, w]) => `<i><img crossorigin="anonymous" src="${esc(address(src))}" alt="" draggable="false" style="width:${1e5 / w}%;transform:translate(${-x / 10}%,${-y / 10}%)"></i>`).join('')}</span></a>` : '';
const fanOf = b => b.fan ??= [...(b.one ?? b.cards ?? [])].filter(c => c.img).sort((x, y) => y.grade - x.grade || (y.price ?? 0) - (x.price ?? 0)).slice(0, 5);
const artOf = b => fanOf(b)[fanOf(b).length >> 1] ?? b.cards?.find(c => c.img) ?? null;
// The card that lights the screen while a spread is open: the binder's own first, then the most valuable one on it.
const lightOf = (b, s) => {
  return !s ? artOf(b) : cardsOn(b, s).sort((x, y) => (y.price ?? 0) - (x.price ?? 0)).find(c => c.img) ?? artOf(b);
};
// Cards whose picture runs to the edges, also when only their upper part shines.
export const borderless = c => c.grade === 2 || (c.year >= 2012 && (/^(V|VMAX|VSTAR|GX|EX|ex)$/.test(c.rarity) || / (V|GX|ex)$|-(EX|GX)\b/.test(c.name)));

// Where a card shines: its whole face, down to the text, or the picture window (old cards have a taller one).
const frameOf = c => borderless(c) ? 'open' : c.year < 2003 ? 'old' : 'window';
const shine = '<i class="foil"></i><i class="glare"></i><i class="glit"></i>';

const cross = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const down = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v15m-6-6l6 6 6-6"/></svg>';
// Type, size, years and value. The value follows the "every version / one per card" switch, and says so.
const nameOf = b => pinned(b) && b.cards ? titleOf(b) : b.name;
// The way in, top right: the button to sign in, or the circle of whoever is, which leads to Profile (places.css shows one of them). Only where the site has accounts (index.html). The press goes to Google right away, and nothing of an account is loaded before.
const wayIn = () => $('#way-in')?.innerHTML ?? '';
async function signIn(b) { b.disabled = true; try { const gone = await (await lazy(() => import('../google.js'), true)).toGoogle(JSON.parse($('#cloud').textContent)); setTimeout(() => { b.disabled = false; }, gone === false ? 0 : 4000); } catch (e) { console.warn(e); b.disabled = false; say('That didn’t load. Please try again.'); } }
// The binder someone had open last (engine.js keeps it).
const again = () => { const l = kept.get('last', null); return l?.key && l.name && binderOf(l.key) ? `<button type="button" class="again" data-last>Continue: <b>${esc(l.name)}</b></button>` : ''; };
// Where a binder stands among all of its sort by price: [place, address of that row in the list], or nothing for one that isn't in a list, or whose total here is another (their own copies, only some cards, with prize cards).
const placeOf = b => { const n = b.rank?.[S.prints ? 0 : 1]; return n && !(pinned(b) && b.cards) && !(S.prizes && b.figures?.with) ? [n, `${pageOf(b.key.split('=')[0])}${S.prints ? '' : '?one'}#${b.slug}`] : null; };
const onward = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const figures = b => { const at = placeOf(b), mine = pinned(b) && !!b.cards, x = mine ? b : { ...b, now: null }, w = worth(x); const all = mine && (b.whole ?? b.cards); return `<p>${mine ? `${onlyThose(b) ? `<span class="sort">${esc(onlyThose(b))} · </span>` : ''}<b>${count(all.filter(owned).length)} of ${count(all.length)}</b><span class="yours"> in your collection</span>` : `${b.type === 'Pokémon' ? '' : `<span class="sort">${esc(b.type)} · </span>`}<b>${count(w.n)}</b> ${w.what}`}</p>${years(x) ? `<p><b>${years(x)}</b></p>` : ''}<p${at ? ' class="by"' : ''}><b>${total(w.total)}${at ? onward : ''}</b> ${at ? `<span>${nth(at[0])} by price</span>` : mine && b.filter.own === 'no' ? w.part?.replace('them', 'the missing ones') ?? 'for the missing ones' : w.label}${mine && sparesOf(b) ? `<span class="yours">, ${sparesOf(b)}</span>` : ''}</p>`; };
const brief = b => { const w = worth(pinned(b) && b.cards ? b : { ...b, now: null }); return [`${count(w.n)} ${w.what}`, `${total(w.total)} ${w.part ?? ''}`.trim(), pinned(b) && b.cards && sparesOf(b)].filter(Boolean).join(', '); }; // for screen readers, which don't get the scene
const dockIcon = d => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const make = (cls, html = '', tag = 'div') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });
const soft = 'cubic-bezier(.3,.1,.2,1)', out = 'cubic-bezier(.16,.9,.24,1)';
// Signs the display face doesn't have, drawn.
const arrow = d => `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d < 0 ? 'M20 12H4m6-6.5L3.5 12l6.5 6.5' : 'M4 12h16m-6-6.5l6.5 6.5-6.5 6.5'}"/></svg>`;

// ── type that fits ── The display face has a width axis: a name gets as wide as its line allows.
const STOPS = [50, 75, 100, 125, 150], widths = new Map();
// Any number of names in one layout. What was measured before the real face arrived is forgotten when it does (see the end of this file).
function survey(texts) {
  const todo = [...new Set(texts)].filter(t => !widths.has(t)); if (!todo.length) return;
  const r = make('', todo.map(t => STOPS.map(w => `<span style="position:absolute;font-stretch:${w}%">${esc(t)}</span>`).join('')).join(''));
  r.style.cssText = 'position:absolute;top:0;left:0;visibility:hidden;white-space:pre;font:650 100px Anybody,system-ui;font-kerning:none';
  document.body.append(r);
  const all = [...r.children].map(s => s.getBoundingClientRect().width / 100);
  r.remove();
  todo.forEach((t, i) => widths.set(t, all.slice(i * STOPS.length, (i + 1) * STOPS.length)));
}
const ems = text => { survey([text]); return widths.get(text); };
function fit(text, width, size) {
  const w = ems(text), need = width / size;
  if (need >= w[4]) return { size, axis: 150, width: w[4] * size };
  if (need <= w[0]) return { size: width / w[0], axis: 50, width };
  const i = w.findIndex(x => x > need);
  return { size, axis: STOPS[i - 1] + 25 * (need - w[i - 1]) / (w[i] - w[i - 1]) - .5, width };
}
const PLATE = 376; // of 480: the title page is 81% wide
const plateSize = () => 176 * Math.min(1, S.rows / S.cols);
// The name on the title page: on as many lines as make it largest. → { lines, size, axis }
// first: how much of the width the first line may take.
function plateFit(text, most = 3, part = 1, first = 1) {
  const words = text.split(' '); let best;
  for (let n = 1; n <= Math.min(most, words.length); n++) {
    const lines = Array.from({ length: n }, () => ''), each = text.length / n; let k = 0;
    for (const w of words) { if (lines[k] && k < n - 1 && lines[k].length + w.length / 2 > each) k++; lines[k] = lines[k] ? `${lines[k]} ${w}` : w; }
    const f = lines.map((l, i) => fit(l, i ? PLATE : PLATE * first, plateSize() * part * (n === 1 ? 1 : 1.22 / n))).reduce((a, x) => x.size < a.size || x.size === a.size && x.axis < a.axis ? x : a);
    // Narrow letters count as smaller ones.
    const worth = f.size * (.55 + Math.min(100, f.axis) / 220) * (n === 1 ? 1.12 : 1); if (lines.every(Boolean) && (!best || worth > best.worth)) best = { lines, size: f.size, axis: f.axis, worth };
  }
  return best;
}
export const only = b => ['own', 'form', 'kind', 'era'].map(k => k === 'own' ? { no: 'Missing cards', yes: 'Cards you have' }[b.filter.own] : b.filter[k] && (k !== 'era' || b.large) && b.choices?.[k]?.find(x => x[0] === b.filter[k])?.[1].replace(/ \([\d,]+\)$/, '')).filter(Boolean).join(', ');
// The same as a line of its own: "Missing cards only, with gold-framed cards".
const onlyThose = b => [only(b) && `${only(b)} only`, b.filter.frame && b.choices?.frame && 'With gold-framed cards'].filter(Boolean).join(' · ');
const below = line => /[gjpqy]/.test(line) ? .24 : /[Q,;]/.test(line) ? .14 : 0; // how far the letters reach under the line, for one of their size
const HEART = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 20S4 15.200 4 9.400A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 8 2.200C20 15.200 12 20 12 20z"/></svg>';
// The name leaves the pin its corner on phones. Over the logo of a set on a small one it's so small that it does so anyway (--k in app.css).
const small = (b, text) => b.logo && text.length < 26 && !onlyThose(b) && !b.soon && app.clientWidth < 376 && S.rows <= S.cols;
const plateName = b => { const text = titleOf(b), f = plateFit(text, b.logo && text.length < 26 ? 1 : b.about ? 2 : 3, b.nums && b.logo ? .74 : 1, phone.matches && !small(b, text) ? .8 : 1); return `<h2 style="font-size:calc(${(f.size / 4.8).toFixed(2)}cqw*var(--k,1));font-stretch:${f.axis.toFixed(1)}%;--low:${below(f.lines.at(-1))}">${f.lines.map(l => `<span>${esc(l)}</span>`).join(' ')}</h2>`; };
// On phones the first page has the pin itself, in its corner (phone.css): the bar with the other one isn't shown there.
const pinTop = b => { const on = pinned(b); return `<button type="button" class="pin-top" data-pin aria-pressed="${on}" aria-label="${on ? 'Unpin' : 'Pin to the front page'}">${pinIcon}<span class="sr">${on ? 'Pinned' : 'Pin'}</span></button>`; };
const setFit = (el, f) => { el.style.fontSize = f.size.toFixed(1) + 'px'; el.style.fontStretch = f.axis.toFixed(1) + '%'; };

// fit() is an estimate. Here the letters on the page are measured, in fractions of a pixel: one too many is enough for dots, or for a last letter without color. They get narrower until they're inside.
const tooWide = h => { const line = document.createRange(); line.selectNodeContents(h); return () => line.getBoundingClientRect().width > h.getBoundingClientRect().width - .2; };
function narrow(h, least) { const over = tooWide(h); for (let axis = parseFloat(h.style.fontStretch); over() && (axis -= 1.5) > least;) h.style.fontStretch = axis.toFixed(1) + '%'; return over; }
function fitBar(view = $('.view.binder', app)) {
  const h = view && $('.bar h1', view); if (!h) return;
  h.classList.remove('long'); h.style.fontStretch = h.style.fontSize = h.style.width = ''; const size = parseFloat(getComputedStyle(h).fontSize), own = parseFloat(getComputedStyle(h).fontStretch), room = h.clientWidth;
  if (tooWide(h)()) { h.style.fontStretch = Math.min(own, fit(h.textContent, room * .97, size).axis).toFixed(1) + '%'; narrow(h, 60); }
  if (h.scrollWidth > room + 1 || (phone.matches || app.clientWidth > 859) && parseFloat(h.style.fontStretch) < 72) { h.style.fontStretch = ''; h.classList.add('long'); for (let axis = 78; h.scrollHeight > h.clientHeight + 2 && axis > 52; axis -= 5) Object.assign(h.style, { fontSize: '14px', fontStretch: `${axis}%` }); } // “Scarlet & Violet Base Set special illustration rares” on the smallest phones
  if (phone.matches) { const r = document.createRange(); r.selectNodeContents(h); h.style.setProperty('--name', Math.ceil(r.getBoundingClientRect().width) + 'px'); } // the colors run over the name, however short
  h.fitted = h.clientWidth;
}
// The buttons beside it arrive later or change their words, which takes room from it.
const barWatch = new ResizeObserver(l => requestAnimationFrame(() => { for (const { target: h } of l) if (h.isConnected && h.clientWidth !== h.fitted) fitBar(h.closest('.view')); }));

// ── the picture behind everything ──
// A card's art, shrunk, blurred once in a small canvas and toned so white text stays readable on it. Scaling it up costs nothing.
// It's painted at 60% over the night color right away, so it's opaque and nothing has to be blended while it moves.
const W = 85, NIGHT = [9, 11, 15];
function blurRow(d, tmp, n, step, start, r) {
  const span = r * 2 + 1;
  for (let ch = 0; ch < 3; ch++) {
    let sum = 0;
    const at = i => d[start + clamp(i, 0, n - 1) * step + ch];
    for (let i = -r; i <= r; i++) sum += at(i);
    for (let i = 0; i < n; i++) { tmp[i] = sum / span; sum += at(i + r + 1) - at(i - r); }
    for (let i = 0; i < n; i++) d[start + i * step + ch] = tmp[i];
  }
}
export function soften(img, full) {
  const w = img.naturalWidth, h = img.naturalHeight;
  const [x, y, cw, ch] = full ? [w * .05, h * .04, w * .9, h * .6] : [w * .1, h * .115, w * .8, h * .345];
  const Y = Math.round(W * ch / cw), c = Object.assign(document.createElement('canvas'), { width: W, height: Y }), g = c.getContext('2d', { willReadFrequently: true, alpha: false });
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, x, y, cw, ch, 0, 0, W, Y);
  try {
    const px = g.getImageData(0, 0, W, Y), d = Float32Array.from(px.data), tmp = new Float32Array(Math.max(W, Y));
    for (let pass = 0; pass < 1; pass++) {
      for (let j = 0; j < Y; j++) blurRow(d, tmp, W, 4, j * W * 4, 1);
      for (let i = 0; i < W; i++) blurRow(d, tmp, Y, W * 4, i * 4, 1);
    }
    const luma = i => (d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114) / 255;
    const vivid = i => { const hi = Math.max(d[i], d[i + 1], d[i + 2]); return hi ? 1 - Math.min(d[i], d[i + 1], d[i + 2]) / hi : 0; };
    let mean = 0, sum = .001;
    const hue = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) { const v = vivid(i) ** 2; mean += luma(i) / (W * Y); sum += v; for (let k = 0; k < 3; k++) hue[k] += d[i + k] * v; }
    const gain = clamp(.36 / mean, .5, 1.45), own = hue.map(x => x / sum), tone = Math.max(1, own[0] * .299 + own[1] * .587 + own[2] * .114);
    // White and gray paper takes on the picture's leading color, so bright cards don't end up in gray.
    for (let i = 0; i < d.length; i += 4) {
      const l = Math.max(.004, luma(i)), to = .6 * (1 - Math.exp(-1.2 * (l * gain) ** 1.2 / .6)) / l, v = .5 * (1 - vivid(i)) ** 2;
      for (let k = 0; k < 3; k++) { const x = mix(d[i + k], own[k] / tone * l * 255, v); px.data[i + k] = clamp((l * 255 + (x - l * 255) * 1.45) * to, 0, 255) * .6 + NIGHT[k] * .4; }
    }
    const top = Math.max(...own, 1), lamp = own.map(x => Math.round(255 * clamp(1 - (1 - x / top) * 1.25, .2, 1)));
    c.lamp = `rgb(${lamp.join(' ')})`;
    g.putImageData(px, 0, 0);
  } catch { // Pixels can't be read (another origin): blur by shrinking, and darken.
    const s = document.createElement('canvas'); s.width = 14; s.height = Math.round(14 * Y / W);
    s.getContext('2d').drawImage(c, 0, 0, s.width, s.height);
    g.drawImage(s, 0, 0, W, Y); g.fillStyle = 'rgb(8 10 14/.55)'; g.fillRect(0, 0, W, Y); g.fillStyle = 'rgb(9 11 15/.4)'; g.fillRect(0, 0, W, Y);
  }
  const o = Object.assign(document.createElement('canvas'), { width: W * 2, height: Y * 2, lamp: c.lamp }), big = o.getContext('2d', { alpha: false });
  big.imageSmoothingQuality = 'high'; big.drawImage(c, 0, 0, W * 2, Y * 2); return o;
}
const grain = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 180;
  const g = c.getContext('2d'), px = g.createImageData(180, 180);
  for (let i = 0; i < px.data.length; i += 4) { px.data.fill(Math.random() < .5 ? 0 : 255, i, i + 3); px.data[i + 3] = Math.random() * 26; }
  g.putImageData(px, 0, 0);
  return `url(${c.toDataURL()})`;
})();

// Two sheets of dots for the glitter on foil.
// They go into the one rule that uses them: as a variable on the page, everything in it would be styled again.
(window.requestIdleCallback ?? setTimeout)(async () => { const made = []; for (const n of [1500, 1300]) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 256;
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < n; i++) { const l = 90 + Math.random() * 165; g.fillStyle = `hsl(${Math.random() * 360} 70% ${(l / 2.55).toFixed(0)}%)`; const r = .7 + Math.random() * 1.5; g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, r, 0, 7); g.fill(); }
  made.push(await new Promise(r => c.toBlob(b => r(`url(${URL.createObjectURL(b)})`))));
}
document.body.append(Object.assign(document.createElement('style'), { textContent: `#app .glit,#card .glit{background-image:${made}!important}` })); }, { timeout: 4000 });

// Beams of light, painted once; they turn slowly behind the cards.
export const beams = (() => {
  const n = innerWidth > 900 ? 1536 : 900, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = n;
  if (!g.createConicGradient) return c;
  const cone = g.createConicGradient(0, n / 2, n / 2), fall = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  let a = 0, seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // Each beam swells and fades softly, so it has no edge that could show steps.
  while (a < .95) { const w = .014 + rnd() * .036, most = .2 + rnd() * .8; for (let i = 0; i <= 12; i++) cone.addColorStop(Math.min(1, a + w * i / 12), `rgb(255 255 255/${(most * Math.sin(Math.PI * i / 12) ** 2).toFixed(3)})`); a += w + rnd() * .026; }
  g.fillStyle = cone; g.fillRect(0, 0, n, n);
  fall.addColorStop(0, 'rgb(0 0 0/0)'); fall.addColorStop(.035, 'rgb(0 0 0/.55)'); fall.addColorStop(.09, '#000'); fall.addColorStop(.25, 'rgb(0 0 0/.75)'); fall.addColorStop(.6, 'rgb(0 0 0/.22)'); fall.addColorStop(1, 'rgb(0 0 0/0)');
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = fall; g.fillRect(0, 0, n, n);
  return c;
})();

// A scene behind the page: the softened picture, and in front of it one lamp (beams, a flare and now and then a burst).
function backdrop() {
  const el = make('bd', '<div class="far"><div class="push"></div></div><i class="veil"></i><div class="lamp"><i class="flash"></i><div class="beams"></div><i class="flare"></i></div><i class="grain"></i>');
  const far = $('.far', el), push = $('.push', el), lamp = $('.lamp', el), ray = $('.beams', el), flare = $('.flare', el), flash = $('.flash', el), sheets = new Map();
  el.setAttribute('aria-hidden', 'true'); el.lastChild.style.backgroundImage = grain;
  const own = beams.isConnected || beams.parentNode ? document.createElement('canvas') : beams; ray.append(own); // the first one shows the original
  let bare = own !== beams; const paint = () => { if (!bare) return; bare = false; own.width = own.height = beams.width; own.getContext('2d').drawImage(beams, 0, 0); };
  if (bare) setTimeout(() => (window.requestIdleCallback ?? setTimeout)(paint), 3000);
  const spin = calm.matches ? null : own.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 140000, iterations: Infinity });
  let now = null, zoom = null, still_ = false;
  const drift = s => { if (s.drift) still_ || !s.isConnected ? s.drift.pause() : s.drift.play(); };
  const sheet = c => {
    if (sheets.has(c.id)) return sheets.get(c.id);
    const s = make('sheet'), full = borderless(c);
    s.classList.toggle('whole', full);
    picture(c.img).then(i => { if (!i) return; const p = soften(i, full); s.append(p); s.lamp = p.lamp; if (now === c) tint(s); });
    if (!calm.matches) s.drift = s.animate([{ transform: 'scale(1.05) translate(-1.6cqw,1cqh)' }, { transform: 'scale(1.17) translate(1.8cqw,-1.6cqh)' }], { duration: 34000, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
    // The last two dozen are kept; a long look through a binder would collect hundreds.
    if (sheets.size > 24) for (const [id, old] of sheets) if (!old.isConnected && id !== now?.id) { old.drift?.cancel(); sheets.delete(id); break; }
    sheets.set(c.id, s); drift(s);
    return s;
  };
  const tint = s => { if (s.lamp) el.style.setProperty('--lamp', s.lamp); };
  const only = (...list) => { for (const s of [...push.children]) if (!list.includes(s)) { s.remove(); drift(s); } list.forEach((s, i) => { if (push.children[i] !== s) { push.insertBefore(s, push.children[i] ?? null); drift(s); } }); };
  const still = s => { s.fade?.cancel(); s.fade = null; };
  const is = c => { if (now !== c) { now = c; tint(sheet(c)); } };
  return {
    el,
    // Its slow movements stop, or go on from where they were.
    rest(on) { if (still_ === on) return; still_ = on; if (spin) on ? spin.pause() : spin.play(); for (const s of sheets.values()) drift(s); },
    // b lies over a with the strength t: used while a finger or the scroll position drives it.
    mix(a, b, t) {
      a ??= b; if (!a) return;
      const A = sheet(a), B = b && t > .001 && b !== a ? sheet(b) : null;
      still(A); A.style.opacity = 1;
      if (B) { still(B); B.style.opacity = t; only(A, B); } else only(A);
      is(t > .5 && b ? b : a);
    },
    soon(c) { if (c) sheet(c); },
    // The leading color of a card's picture, as the lamp has it.
    hue: async c => { if (!c) return null; const s = sheet(c); await picture(c.img); await 0; return s.lamp; },
    show(c, ms = 900) {
      paint(); if (!c) return;
      if (now === c && push.lastChild === sheets.get(c.id)) return;
      const s = sheet(c); is(c);
      still(s); s.style.opacity = 1; push.append(s); drift(s);
      if (push.children.length < 2 || calm.matches || !ms) return only(s);
      s.fade = s.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-in-out' });
      s.fade.onfinish = () => { s.fade = null; if (push.lastChild === s) only(s); };
    },
    // Paints a card's backdrop ahead of time, and says whether that's done.
    ready(c) { if (c) sheet(c); },
    has: c => !!sheets.get(c.id)?.lamp,
    push(from, to, ms = 1300) { zoom?.cancel(); zoom = push.animate([{ transform: `scale(${from})` }, { transform: `scale(${to})` }], { duration: calm.matches ? 0 : ms, easing: 'cubic-bezier(.2,.6,.1,1)', fill: 'both' }); },
    shift(x, y) { const at = v => Math.max(-39, Math.min(39, v)).toFixed(1); far.style.transform = `translate3d(${at(x)}px,${at(y)}px,0)`; }, // .far stands out by 40px (app.css)
    // The lamp stands at x, y; `wide` stretches its flare.
    at(x, y, power = 1, wide = 1) { lamp.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; lamp.style.opacity = power.toFixed(3); flare.style.transform = `scaleX(${wide.toFixed(3)})`; },
    burst(force = 1) {
      if (calm.matches) return;
      const o = { duration: 760, easing: 'cubic-bezier(.12,.8,.2,1)' };
      ray.animate([{ transform: 'scale(.15) rotate(-24deg)', opacity: 0 }, { transform: `scale(${1 + .3 * force}) rotate(4deg)`, opacity: 2.4, offset: .4 }, { transform: 'none' }], { ...o, duration: 1100 });
      flash.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(.8)', opacity: .95 * force, offset: .22 }, { transform: 'scale(1.5)', opacity: 0 }], o);
      const line = make('flare', '', 'i'); lamp.append(line);
      line.animate([{ transform: 'scale(.05,1)', opacity: 0 }, { transform: 'scale(1.3,2.2)', opacity: 1, offset: .3 }, { transform: 'scale(1.7,.2)', opacity: 0 }], { ...o, duration: 900 }).finished.finally(() => line.remove());
      const n = Math.round((app.clientWidth < 600 ? 14 : 26) * force), reach = Math.max(app.clientWidth, app.clientHeight) * .5;
      for (let i = 0; i < n; i++) {
        const k = make('spark', '', 'i'), a = (i + Math.random() * .8) * 360 / n, go = reach * (.5 + Math.random() * .7);
        lamp.append(k);
        k.animate([{ transform: `rotate(${a}deg) translateX(60px) scaleX(.2)`, opacity: 0 }, { opacity: 1, offset: .15 }, { transform: `rotate(${a}deg) translateX(${go}px) scaleX(${.5 + Math.random()})`, opacity: 0 }], { duration: 480 + Math.random() * 420, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' }).finished.finally(() => k.remove());
      }
    },
  };
}
const bd = backdrop(), room = backdrop();
// What can't be seen rests: the page behind an opened card, and the first screen once it has been scrolled away.
let covered = false;
function settle() { const quiet = rest.on || covered || !!S.far || !!H?.low || !!H?.covered; bd.rest(quiet); room.rest(rest.on || !dlg.open || !!S.over); app.classList.toggle('still', quiet); app.classList.toggle('covered', covered); }
rest.with(() => settle());

// ── landing page ──
let H = null, keepShut = false, moving = false, back = null;
// On a phone the search and Profile are in the bar at the bottom (places.js), and the search has a window of its own.
const letters = t => [...t].map(x => `<i><b>${x === ' ' ? '&nbsp;' : esc(x)}</b></i>`).join('');

// The shadow under a card of the fan, painted once for its size. As a box-shadow it would be blurred again for every frame a card moves in space.
const shades = {};
function shade(w) {
  const k = .5, h = w * 88 / 63, c = document.createElement('canvas'), g = c.getContext('2d'), away = 4000; if (shades.w === w) return;
  c.width = Math.ceil((w + 144) * k); c.height = Math.ceil((h + 148) * k); g.fillStyle = '#000'; g.shadowOffsetX = away * k;
  for (const [y, blur, grow, dark] of [[4, 10, 0, .35], [26, 60, -8, .6]]) {
    g.shadowColor = `rgb(0 0 0/${dark})`; g.shadowBlur = blur * k; g.shadowOffsetY = y * k; g.beginPath();
    const r = Math.max(0, w * .046 + grow), box = [(72 - grow - away) * k, (48 - grow) * k, (w + grow * 2) * k, (h + grow * 2) * k]; if (g.roundRect) g.roundRect(...box, r * k); else g.rect(...box); g.fill();
  }
  shades.w = w; c.toBlob(b => { if (shades.w !== w) return; if (shades.url) URL.revokeObjectURL(shades.url); shades.url = URL.createObjectURL(b);
    shades.rule ??= document.body.appendChild(document.createElement('style')); shades.rule.textContent = `#app .fc::before{border-image-source:url(${shades.url})!important}`; });
}
let space;
function measure([across, down] = [app.clientWidth, app.clientHeight]) {
  const w = H.w = across, h = H.h = down, big = w >= 860, pad = big ? w * .034 : 20;
  const size = big ? Math.min(h * .235, w * .14) : w >= 560 ? h * .165 : h * .15;
  H.cw = big ? Math.max(90, Math.min(h * .325, w * .185, (h - (h > 700 ? 298 : 248) - size * .54) / 1.65)) : Math.min(h * .31, w * .49);
  if (big) H.view.style.setProperty('--fan-y', Math.min(h * .35, 70 + H.cw * .7).toFixed(1) + 'px'); else H.view.style.removeProperty('--fan-y');
  H.gap = H.cw * (big ? .82 : w >= 560 ? .6 : .36); H.drop = H.cw * .055;
  survey(H.sets.map(s => nameOf(s.b)));
  for (const s of H.sets) {
    const t = nameOf(s.b), f = fit(t, w - pad * 2, size), slack = w - pad * 2 - f.width, track = slack > 0 ? Math.min(slack / t.length, f.size * .16) : 0;
    setFit(s.title, f); s.title.style.removeProperty('--lift');
    s.title.style.setProperty('--w', w * 1.3 + 'px');
    s.title.style.letterSpacing = s.title.style.paddingLeft = track.toFixed(1) + 'px';
    s.fan.style.setProperty('--cw', H.cw.toFixed(1) + 'px');
  }
  // Two links that don't fit side by side at the bottom, with large text or in a narrow window: one goes above the other (places.css).
  const more = $('.more', H.view), tour = $('.first .tourist', H.view); H.view.classList.remove('tight', 'full'); if (tour?.offsetWidth && more.offsetWidth && phone.matches && more.offsetLeft + more.offsetWidth + 12 > tour.offsetLeft) { H.view.classList.add('tight'); H.view.style.setProperty('--tour', `${tour.offsetHeight}px`); }
  if (phone.matches && H.sets.some(s => s.figs.scrollWidth > s.figs.clientWidth + 1)) H.view.classList.add('full'); // and the figures go on two lines
  // Read everything, then write everything.
  const low = H.sets.map(s => s.title.offsetTop + s.title.offsetHeight + 4 - s.figs.offsetTop); // how far a name would lie on the figures under it, when those take more lines than usual
  // Then the cards above move up and get smaller, so the names stay as free as they usually are.
  const up = phone.matches ? Math.max(0, ...low) : 0; for (const s of H.sets) s.fan.style.removeProperty('--fan-y');
  if (up) {
    const fy = h * (parseFloat(getComputedStyle(H.sets[0].fan).top) / h || .35), under = Math.min(...H.sets.map((s, i) => s.title.offsetTop - Math.max(0, low[i]))) + 10, cw = clamp((under - 58) / 1.5, 84, H.cw), y = Math.min(fy, under - cw * .75);
    H.gap *= cw / H.cw; H.drop *= cw / H.cw; H.cw = cw; for (const s of H.sets) { s.fan.style.setProperty('--cw', `${cw.toFixed(1)}px`); s.fan.style.setProperty('--fan-y', `${y.toFixed(1)}px`); }
  }
  const spots = H.sets.map(s => s.letters.map(l => [l.offsetLeft, l.offsetWidth]));
  // The price on the figures is a link: it lies over them with the button that opens the binder, at least as large as a finger.
  const by = H.sets.map(s => { const p = s.figs.querySelector('.by'); return p && [s.figs.offsetLeft + p.offsetLeft, s.figs.offsetTop + p.offsetTop, p.offsetWidth, p.offsetHeight]; });
  H.sets.forEach((s, i) => { const a = $('.to-list', s.tile.parentNode), r = by[i]; if (a && r) { const more = Math.max(6, (44 - r[3]) / 2); a.style.cssText = `left:${r[0] - 8}px;top:${r[1] - more}px;width:${r[2] + 16}px;height:${r[3] + more * 2}px`; } });
  H.sets.forEach((s, i) => { if (low[i] > 0) s.title.style.setProperty('--lift', `${Math.ceil(low[i])}px`); s.spots = spots[i]; s.sheen = []; s.high = parseFloat(s.title.style.fontSize) * 1.42; });
  H.fy = h * (parseFloat(getComputedStyle(H.sets[0].fan).top) / h || .35);
  shade(Math.round(H.cw));
}
// The rainbow in a name, x pixels along. Painting letters again is dear, so one that's white before and after stays as it is.
function sheen(s, x) {
  const T = H.w * 1.3, edge = T * .02 + s.high * .1, from = T * .77 + edge, to = T * 1.24 - edge; // the rainbow repeats every T; between these two it's white
  s.inks.forEach((l, j) => {
    const [left, wide] = s.spots[j]; let g = ((left - x) % T + T) % T; if (g < to - T) g += T;
    const at = (g >= from && g + wide <= to ? -from : x - left).toFixed(0) + 'px';
    if (s.sheen[j] !== at) l.style.backgroundPositionX = s.sheen[j] = at;
  });
}
// How long a frame takes while the page is swiped, on this very device. Steadily over 23 ms, what's noticed least goes: first the grain, the glints and most
// steps of the rainbow, then the beams, the foil and the shadows of the cards behind (app.css, data-light). It holds for this visit. localStorage['binder-light'] = 0, 1 or 2 fixes it.
let light = 0, pace = 16, beats = 0, last = 0; const fixed = kept.get('light', null);
function lighten(n) { light = n; pace = 16; beats = 0; if (n) app.dataset.light = n; else delete app.dataset.light; try { sessionStorage.setItem('binder-light', n); } catch {} }
try { const n = fixed ?? +sessionStorage.getItem('binder-light'); if (n) lighten(n); } catch {}
function tempo(t) {
  const ms = t - last; last = t; if (fixed !== null || light > 1 || ms > 150 || t < (H.born ??= t) + 3500) return;
  pace = mix(pace, ms, .05); if (++beats > 40 && pace > 23) lighten(light + 1);
}
const see = (el, on) => { const v = on ? '' : 'hidden'; if (el.style.visibility !== v) el.style.visibility = v; return on; };
// Everything on the landing page is placed from the scroll position, the pointer and how far a fan is open.
function layout() {
  if (!H?.view.isConnected) return;
  const { w, mx, my } = H, x = H.sx / w, last = H.sets.length - 1, at = clamp(Math.round(x), 0, last), even = light ? !(H.beat = ((H.beat ?? 0) + 1) % 5) : H.even = !H.even;
  H.sets.forEach((s, i) => {
    const p = i - x, far = Math.abs(p), o = s.open;
    if (s.root.style.visibility !== (far < .98 ? 'visible' : 'hidden')) s.root.style.visibility = far < .98 ? 'visible' : 'hidden';
    if (far >= .98) return;
    const mid = (s.letters.length - 1) / 2, deep = s.deep;
    const name = clamp(1 - far * 1.7) * clamp(o * 1.4 - .4), notes = clamp(1 - far * 2.4) * clamp(o * 2 - 1);
    if (see(s.title, name > 0)) s.title.style.opacity = name.toFixed(3);
    // In motion the rainbow moves every other frame; one more frame follows, so it always ends where it belongs.
    if (name > 0) { if (even || !s.sheen.length) sheen(s, (mx * 1.1 - p * 1.6 + .2) * w); else soon(); }
    if (name > 0) s.letters.forEach((l, j) => { l.style.transform = `translate3d(${(p * w * .42 + (j - mid) * (p * w * .045 + (1 - o) * 26) - mx * 26).toFixed(1)}px,${(-my * 12).toFixed(1)}px,0)`; });
    if (see(s.figs, notes > 0)) { s.figs.style.opacity = notes.toFixed(3); s.figs.style.transform = `translate3d(${(p * w * .7).toFixed(1)}px,0,0)`; }
    s.fan.style.transform = `rotateY(${(mx * 24 - p * 20).toFixed(2)}deg) rotateX(${(-my * 15).toFixed(2)}deg)`;
    s.cards.forEach((c, j) => {
      const d = j - (s.cards.length - 1) / 2, a = Math.abs(d), near = 1.3 - a * .16; // the front card crosses the screen fastest
      // Where it stands on the screen, roughly: one that's outside is left alone.
      const X = d * (H.gap * o + 1.5) + p * w * near, Z = -a * (96 * o + 1) - far * 260, lean = (mx * 24 - p * 20) * Math.PI / 180, k = 1150 / (1150 + X * Math.sin(lean) - Z * Math.cos(lean));
      if (!see(c, deep > 0 || Math.abs(X * Math.cos(lean) + Z * Math.sin(lean)) * k < w / 2 + H.cw * .62 * k + 70)) return;
      c.style.transform = `translate3d(${(d * (H.gap * o * (1 + deep) + 1.5) + p * w * near).toFixed(1)}px,${(a * a * H.drop * o + a * a * far * 40 + deep * 120).toFixed(1)}px,${(-a * (96 * o + 1) - far * 260 - deep * (900 + a * 500)).toFixed(1)}px) rotateZ(${(d * (5.6 * o + 1.1 + deep * 22) + p * d * 9).toFixed(2)}deg) rotateY(${(-d * 12 * o - p * 62 + deep * 70 * (d || .5)).toFixed(2)}deg)`;
      const lit = mx * 210 + p * 260 - d * 34 + 6; if (see(s.lits[j], Math.abs(lit) < 56)) s.lits[j].style.transform = `translate3d(${lit.toFixed(1)}%,0,0)`; // further out it isn't over the card
    });
    if (far < .9) { s.hero.style.setProperty('--mx', clamp(.5 + mx * 1.1 - p).toFixed(2)); s.hero.style.setProperty('--my', clamp(.38 + my).toFixed(2)); }
    if (far <= .5) bd.at(w / 2 + p * w * 1.1 + mx * 90, H.fy - H.h * .06 + my * 60, clamp(.5 + o) * (1 - deep * .6), 1 + far * 1.4);
  });
  bd.shift(-mx * 54, -my * 34);
  const a = clamp(Math.floor(x), 0, last);
  if (!H.under) bd.mix(artOf(H.sets[a].b), artOf(H.sets[Math.min(a + 1, last)].b), clamp(x - a));
  if (at !== H.at) {
    const first = H.at < 0; H.at = at;
    H.sets.forEach((s, i) => { s.root.classList.toggle('on', i === at); for (const e of s.tile.parentNode.children) e.tabIndex = i === at ? 0 : -1; });
    $$('[data-go]', H.view).forEach((g, i) => { g.setAttribute('aria-current', i === at); if (i === at) requestAnimationFrame(() => g.isConnected && lead(g, !first)); }); // at the start of a frame, when the page is laid out already
    $('.go.prev', H.view).disabled = !at; $('.go.next', H.view).disabled = at === last;
    clearTimeout(H.soon); if (H.under) return; H.soon = setTimeout(rested, first ? 900 : 260, H, at); if (first) sharpen(H.sets[at]);
  }
}
// A list's five pictures. A card shows once its picture is there.
function fill(s) {
  if (!s || s.filled) return s?.filled; return s.filled = Promise.all($$('img', s.fan).map(i => new Promise(r => { const on = () => { for (const x of [i.closest('.fl'), i.closest('.fc')]) x.classList.add('in'); r(); }; i.onload = on; i.onerror = r; i.src = i.dataset.src; if (i.complete && i.naturalWidth) on(); })));
}
// The one in front first, then its neighbors. The others wait until someone starts to move the row, then the nearest come first: most visitors go on to a binder or the search, and these are five pictures each.
async function fillAll(me, at) {
  await Promise.race([fill(me.sets[at]), limit(2500)]); me.first?.(); if (H !== me) return;
  await Promise.race([Promise.all([fill(me.sets[at + 1]), fill(me.sets[at - 1])]), limit(2500)]); if (H !== me) return; fill(me.sets[at + 2]);
  // Arrow keys move the row too, so they arrive as 'scroll'. Nothing listens outside the view, or every visit to the front page would stay in memory.
  if (me.goal === at) await new Promise(go => { const on = e => { if (/^pointer/.test(e.type) && !e.target.closest?.('.go,.index')) return; for (const k of kinds) me.view.removeEventListener(k, on, true); go(); }, kinds = ['scroll', 'pointerover', 'pointerdown']; for (const k of kinds) me.view.addEventListener(k, on, { capture: true, passive: true }); });
  for (;;) {
    if (H !== me) return; const here = me.goal || 0, next = me.sets.filter(s => !s.filled).sort((a, b) => Math.abs(me.sets.indexOf(a) - here) - Math.abs(me.sets.indexOf(b) - here))[0]; if (!next) return;
    await Promise.race([fill(next), limit(260)]);
  }
}
// A fan gets the large pictures once they've loaded, the front one first: the one someone is at, then its neighbors, so they're sharp already when someone gets there.
const spare = () => !navigator.connection?.saveData && !/2g/.test(navigator.connection?.effectiveType ?? ''), middle = l => l.map((_, j) => j).sort((a, b) => Math.abs(a - (l.length >> 1)) - Math.abs(b - (l.length >> 1)));
const sharpen = s => s.sharp ??= (async () => { await fill(s); await Promise.all(middle(s.list).map(async j => { const i = s.list[j].big && await picture(s.list[j].big); if (i) { await i.decode?.().catch(() => {}); $('img', s.cards[j]).src = i.src; } })); })();
// Someone stays at a list: now it gets its large pictures and its cards, and the lists beside it their backdrops. One thing at a time, never during a swipe.
const idly = f => new Promise(r => (window.requestIdleCallback ?? setTimeout)(() => r(f()), { timeout: 1500 }));
async function rested(me, at) {
  const here = () => H === me && me.at === at, quiet = async () => { while (here() && (me.run || performance.now() - (me.moved ?? 0) < 240)) await limit(120); return here(); };
  if (!await quiet()) return; const now = sharpen(me.sets[at]);
  const s = me.sets[at], front = s.list[s.list.length >> 1];
  if (!light && front?.area && await idly(() => foilOn(s.hero, front, s.hero, picture)) && here() && !calm.matches) glint(me, s);
  await Promise.race([now, limit(3000)]); if (spare()) for (const i of [at + 1, at - 1]) if (me.sets[i] && await quiet()) await Promise.race([sharpen(me.sets[i]), limit(2500)]);
  for (const i of [at + 1, at - 1, at + 2]) if (me.sets[i] && await quiet()) await idly(() => bd.ready(artOf(me.sets[i].b)));
  await limit(250); if (await quiet()) prepare(me.sets[at].b);
}
// The light comes in from the left and stops where it belongs, unless someone moves meanwhile.
function glint(me, s) {
  const to = parseFloat(s.hero.style.getPropertyValue('--mx')) || .5, t0 = performance.now(), { moved, tx, ty } = me;
  const step = () => { const t = Math.min(1, (performance.now() - t0) / 1500), k = 1 - (1 - t) ** 3; if (H !== me || me.moved !== moved || me.tx !== tx || me.ty !== ty || !s.hero.isConnected) return; s.hero.style.setProperty('--mx', (-.25 + (to + .25) * k).toFixed(3)); if (t < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function soon() { if (H) H.moved = performance.now(); if (H && !H.raf) H.raf = requestAnimationFrame(t => { if (!H) return; H.raf = 0; tempo(t); layout(); }); }
function go(i, jump) {
  if (!H) return;
  i = clamp(i, 0, H.sets.length - 1);
  H.run?.stop(); H.goal = i; if (!H.sets[i].sharp && spare()) for (const j of middle(H.sets[i].list)) if (H.sets[i].list[j].big) picture(H.sets[i].list[j].big);
  const reel = H.reel, to = i * H.w;
  if (jump || calm.matches) { H.run = null; reel.style.scrollSnapType = ''; reel.scrollLeft = to; H.sx = reel.scrollLeft; return layout(); }
  reel.style.scrollSnapType = 'none';
  const run = H.run = spring(reel.scrollLeft, to, x => { reel.scrollLeft = x; }, { k: 62, d: 14.5 });
  run.then(() => { if (H?.run === run) { reel.style.scrollSnapType = ''; H.run = null; } });
}
const swing = (s, to, o) => spring(s.open, to, v => { s.open = v; soon(); }, o);

// ── cards in flight ── Each flies from one place to another and turns over once: `a` on its face, `b` on its back.
function flight(layer, a, b, from, to, { delay = 0, ms = 560, lift = 60, turn = 180, z = 1 }) {
  const f = make('flyer', `<img crossorigin="anonymous" src="${esc(a)}" alt=""><img crossorigin="anonymous" src="${esc(b)}" alt="">`), base = layer.getBoundingClientRect();
  Object.assign(f.style, { left: to.left - base.left + 'px', top: to.top - base.top + 'px', width: to.width + 'px', height: to.height + 'px', zIndex: z });
  layer.append(f);
  const [front, rear] = f.children, half = { duration: ms, delay, fill: 'both', easing: 'linear' }, swap = 0.255; // turned by a quarter
  if (!turn) rear.remove(); else { front.animate([{ opacity: 1 }, { opacity: 1, offset: swap }, { opacity: 0, offset: swap }, { opacity: 0 }], half); rear.animate([{ opacity: 0 }, { opacity: 0, offset: swap }, { opacity: 1, offset: swap }, { opacity: 1 }], half); }
  const dx = from.left + from.width / 2 - to.left - to.width / 2, dy = from.top + from.height / 2 - to.top - to.height / 2, s = from.width / to.width, frames = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16, e = 1 - (1 - t) ** 3 * (1 + 1.1 * t * (1 - t)), u = 1 - e, hop = Math.sin(Math.PI * Math.min(1, e));
    frames.push({ transform: `translate(${(dx * u).toFixed(1)}px,${(dy * u - hop * lift).toFixed(1)}px) perspective(1000px) rotateZ(${((from.lean ?? 0) * u + (to.lean ?? 0) * e + hop * dx * .012).toFixed(2)}deg) rotateY(${(turn * (e * e * (3 - 2 * e))).toFixed(1)}deg) scale(${mix(s, 1, e).toFixed(4)})` });
  }
  return { el: f, done: f.animate(frames, { duration: ms, delay, fill: 'both', easing: 'linear' }).finished };
}

// Loads a binder's cards and the pictures of its first page, so it opens at once.
const prepared = new Set();
async function prepare(b) {
  if (!b || prepared.has(b.key)) return; prepared.add(b.key);
  try { if (!b.cards) await load(b); for (const c of b.cards.slice(0, S.cols * S.rows)) if (c.img) picture(c.img); } catch { prepared.delete(b.key); }
}
let resting;
for (const ev of ['pointerover', 'pointerdown']) app.addEventListener(ev, e => {
  const key = e.target.closest?.('.tile')?.dataset.open; clearTimeout(resting);
  if (key && !S.busy) resting = setTimeout(() => prepare(binderOf(key)), ev === 'pointerdown' ? 0 : 90);
}, { passive: true });

// ── the binder in space ──
// The sheets lean with the pointer, and the lamp behind them moves the other way.
let P = null;
const lampX = s => sides() === 2 && !s ? .7 : .5; // beside the title page it stands behind the cards
function pose() {
  if (!P) return;
  const { book, x, y, sway, give = 0 } = P;
  book.style.transform = x || y || sway || give ? `perspective(1700px) translateX(${give.toFixed(1)}px) translateZ(${(-Math.abs(sway) * 70).toFixed(1)}px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9 + sway * 13).toFixed(2)}deg)` : '';
  for (const g of P.gloss) g.style.transform = `translate3d(${(x * 90 + sway * 60).toFixed(1)}%,0,0)`;
  if (P.sweep == null) bd.at(P.w * (lampX(S.spread) - x * .4), P.h * (.445 - y * .06), .75, 1); else bd.at(P.w * P.sweep, P.h * .445, .75 + Math.abs(sway) * .25, 1 + Math.abs(sway));
  for (const n of $$('.plate h2', book)) n.style.setProperty('--s', (.5 + x + sway * 1.6).toFixed(3));
  bd.shift(-x * 40, -y * 26);
}
// There's no page further on: the whole binder gives way a little and swings back.
function nudge(dir) {
  const me = P; if (!me || calm.matches) return; const t0 = performance.now();
  const step = now => { if (P !== me || turning) return; const t = Math.min(1, (now - t0) / 460), s = Math.sin(t * Math.PI * 1.5) * (1 - t) ** 1.2; me.give = -dir * 30 * s; me.sway = -dir * .22 * s; if (t === 1) me.give = me.sway = 0; pose(); if (t < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
// Pulled past the end by hand; null lets go.
function pull(dx) {
  const me = P; if (!me || calm.matches) return;
  if (dx === null) { const from = me.give, sw = me.sway; spring(1, 0, v => { if (P !== me || turning) return; me.give = from * v; me.sway = sw * v; pose(); }, { k: 210, d: 17 }); return; }
  me.give = Math.sign(dx) * 90 * (1 - Math.exp(-Math.abs(dx) / 260)); me.sway = Math.sign(dx) * .5 * (1 - Math.exp(-Math.abs(dx) / 420)); pose();
}
// A card under the pointer rises out of its pocket, leans and shines. It's a copy, so it can stand above everything else.
const held = new Map();
function hold(pocket) {
  if (held.has(pocket)) { held.get(pocket).to = 1; return; }
  const c = S.b.cards.find(x => x.id === pocket.dataset.card), img = $('img', pocket); if (!img?.naturalWidth) return; const h = { to: 1, up: 0, x: .5, y: .5, tx: .5, ty: .5 };
  const lean = +pocket.dataset.lean, el = h.el = make('held' + (owned(c) ? ' have' : ''), `<div class="face"><img crossorigin="anonymous" src="${esc(c.img)}" alt="">${shine}<i class="tick"></i></div>`);
  let x = 0, y = 0;
  for (let n = pocket; n && n !== P.book; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
  // The three on a first page are fanned out by a transform, which the offsets don't know of. low: how much of the card is tucked under the figures.
  let low = 0; if (pocket.dataset.lean) { const m = new DOMMatrix(getComputedStyle(pocket).transform), tray = pocket.offsetParent; low = pocket.offsetTop + m.f + pocket.offsetHeight - tray.offsetHeight; x += m.e; y += m.f; }
  const [fw, fh] = inPocket(), w = pocket.dataset.lean ? pocket.offsetWidth : Math.min(pocket.offsetWidth * fw, pocket.offsetHeight * fh * 63 / 88), h1 = w * 88 / 63;
  Object.assign(el.style, { left: x + (pocket.offsetWidth - w) / 2 + 'px', top: y + (pocket.offsetHeight - h1) / 2 + 'px', width: w + 'px', height: h1 + 'px' });
  Object.assign(el.dataset, { foil: c.foil, frame: frameOf(c) }); el.style.setProperty('--foil-clip', c.clip);
  P.book.append(el); pocket.classList.add('lifted'); held.set(pocket, h); foilOn(el.firstChild, c, el, picture);
  h.drop = () => { el.remove(); pocket.classList.remove('lifted'); held.delete(pocket); };
  let v = 0; const since = sixtieths();
  const face = el.firstChild, step = now => {
    if (held.get(pocket) !== h || !el.isConnected) return;
    const n = now ? since(now) : 1, s = n / 60, m = Math.max(1, Math.ceil(s / .006)); for (let i = 0; i < m; i++) { v += (555 * (h.to - h.up) - 19.7 * v) * s / m; h.up += v * s / m; } h.x = mix(h.x, h.tx, portion(.2, n)); h.y = mix(h.y, h.ty, portion(.2, n));
    if (!h.to && h.up < .015) return h.drop();
    face.style.transform = `${pocket.dataset.lean ? `rotate(${(lean * (1 - .3 * clamp(h.up))).toFixed(2)}deg) translateY(${(-h.up * 15).toFixed(2)}%) ` : ''}translateZ(${(h.up * 150).toFixed(1)}px) rotateX(${((.5 - h.y) * 34 * h.up).toFixed(2)}deg) rotateY(${((h.x - .5) * 38 * h.up).toFixed(2)}deg)`;
    el.style.setProperty('--mx', h.x.toFixed(3)); el.style.setProperty('--my', h.y.toFixed(3)); el.style.setProperty('--up', clamp(h.up).toFixed(3)); if (pocket.dataset.lean) el.style.clipPath = `inset(-60% -60% ${mix(low, -.6 * h1, clamp(h.up)).toFixed(1)}px)`;
    requestAnimationFrame(step);
  };
  step();
}
const letGo = () => { for (const h of [...held.values()]) h.drop(); };
function float(view, book) {
  P = { book, x: 0, y: 0, tx: 0, ty: 0, sway: 0, sweep: null, w: app.clientWidth, h: app.clientHeight, gloss: $$('.gloss i', book) };
  const me = P; pose();
  if (calm.matches) return;
  let on = false, since;
  const step = now => {
    if (P !== me || !book.isConnected) return;
    const k = portion(.09, since(now)); me.x = mix(me.x, me.tx, k); me.y = mix(me.y, me.ty, k); pose();
    on = Math.abs(me.x - me.tx) + Math.abs(me.y - me.ty) > .002;
    if (on) requestAnimationFrame(step);
  };
  const aim = (x, y) => { me.tx = x; me.ty = y; if (!on) { on = true; since = sixtieths(); requestAnimationFrame(step); } };
  view.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || S.busy || turning || dlg.open) return;
    aim(e.clientX / me.w - .5, (e.clientY - app.offsetTop) / me.h - .5);
    const p = S.marking ? null : e.target.closest?.('.pocket[data-card]:not(.paper),.fanned');
    for (const [q, h] of held) if (q !== p) h.to = 0;
    if (!p || e.buttons) return;
    hold(p);
    const r = p.getBoundingClientRect(), h = held.get(p);
    if (h) { h.tx = clamp((e.clientX - r.left) / r.width); h.ty = clamp((e.clientY - r.top) / r.height); }
  });
  view.addEventListener('pointerleave', () => { aim(0, 0); for (const h of held.values()) h.to = 0; });
}

// ── the page turn without 3D ──
// The same movement as in 3D (glass.js), with the page as one stiff sheet: it turns around the rings and slides along them (rings.js), one page on its front and one on its back.
function sheet({ book, from, to, dir, ready, along }) {
  book.style.transform = ''; // measured flat
  const two = from.children.length === 2, right = dir > 0 ? from.lastElementChild : to.lastElementChild, left = !two ? null : dir > 0 ? to.firstElementChild : from.firstElementChild;
  const base = book.getBoundingClientRect(), r = right.getBoundingClientRect(), hinge = two ? (from.firstElementChild.getBoundingClientRect().right + r.left) / 2 : r.left;
  const board = make('board'), leaf = make('leaf'), moving = [right, left].filter(Boolean); board.inert = true;
  Object.assign(leaf.style, { left: r.left - base.left + 'px', top: r.top - base.top + 'px', width: r.width + 'px', height: r.height + 'px', transformOrigin: `${hinge - r.left}px 50%` });
  // A page looks different on the left and on the right (app.css), so its copy keeps an empty neighbor.
  const side = (page, rear) => {
    const f = make(rear ? 'leaf-side rear' : 'leaf-side'), copy = page.cloneNode(true), gap = make('', '', 'i');
    f.append(...(rear ? [copy, gap] : [gap, copy]), make('shade'), make('sheen')); return f;
  };
  leaf.append(side(right, false), left ? side(left, true) : make(`leaf-side rear blank${right.matches('.solo') ? ' solid' : ''}`)); if (right.matches('.solo')) leaf.style.setProperty('--paper', right.style.getPropertyValue('--paper') || '#7c86a0');
  const long = r.right - hinge, s = shape(r.width, r.height, two), slid = a => slide(s, a, [s.R * Math.cos(a), s.R * Math.sin(a)], true);
  // An empty pocket is a window onto the page below (through.js). Before the leaf is part of the page, so measuring costs nothing.
  const see = [[right, dir > 0 ? to : from, true], [left, dir > 0 ? from : to, false]].map(([page, on, r2], i) => page && through({ front: leaf.children[i], page, below: r2 ? on.lastElementChild : on.firstElementChild, right: r2, hinge, mid: r.top + r.height / 2, place: cardPlace, slid }));
  board.append(leaf); book.append(board); for (const p of moving) p.style.visibility = 'hidden';
  const sheens = $$('.sheen', leaf), [shadeR, shadeL] = [0, 1].map(i => $('.shade', leaf.children[i])), low = under({ from, to, dir, gap: two ? hinge - from.firstElementChild.getBoundingClientRect().right : 0, whole: true });
  return {
    ready,
    set(t) {
      const x = clamp(t), u = dir > 0 ? x : 1 - x;
      const a = u * Math.PI, [sx, sy, sz] = slid(a);
      leaf.style.transform = `perspective(1700px) translate3d(${sx.toFixed(2)}px,${(-sy).toFixed(2)}px,${sz.toFixed(2)}px) rotateY(${(-180 * u).toFixed(2)}deg)`; low.set(covers(a, a, long, 0, 1700, sx, sz)); see[0](u); see[1]?.(1 - u);
      cutRings(book, a); shadeR.style.opacity = lying(u).toFixed(3); if (shadeL) shadeL.style.opacity = lying(1 - u).toFixed(3);
      for (const s of sheens) s.style.opacity = (Math.sin(u * Math.PI) * .5).toFixed(3);
      along(x, false);
    },
    end(done) { low.end(); cutRings(book, null); board.remove(); for (const p of moving) p.style.visibility = ''; along(done ? 1 : 0, true); },
  };
}

// ── the opened card ──
const nameNow = () => $('.nm', dlg).dataset.name;
function fitPane() {
  const n = $('.nm', dlg), box = $('.pane', dlg); if (!n || !box || !S.card) return;
  if (slim.matches) { fitHead(); return fitShort(n); }
  const text = n.textContent.trim() && nameNow().replace(/[★◇]/g, 'M'), w = n.clientWidth || box.clientWidth, big = clamp(w * .23, 58, 116);
  let f = fit(text, w * .97, big), one = true;
  if (f.axis < 62 || f.size < big * .9) { // too long for one line
    one = false;
    const half = text.split(' ').reduce((a, x) => { a[a[0].length + x.length < text.length * .58 ? 0 : 1] += ' ' + x; return a; }, ['', '']).sort((p, q) => q.length - p.length)[0].trim();
    f = fit(half, w * .95, big * .66);
  }
  setFit(n, f); n.style.whiteSpace = one ? 'nowrap' : ''; fitLetters(n);
}
function fitLetters(n) { const over = narrow(n, 58); for (let size = parseFloat(n.style.fontSize); over() && (size -= 1) > 14;) n.style.fontSize = size.toFixed(1) + 'px'; }
// The name at the top of the sheet: two lines beside the price, in smaller letters if it's too long for that.
function fitHead() {
  const s = $('.more h3 span', dlg); if (!s) return;
  for (const size of ['', 'long', 'longer']) { s.className = size; if (s.scrollHeight <= s.clientHeight + 2 && s.scrollWidth <= s.clientWidth + 1) break; }
}
// On a phone the name stands beside the price: one line as long as its letters don't get too narrow, else two smaller ones.
function fitShort(n) {
  const text = nameNow().replace(/[★◇]/g, 'M'), w = n.clientWidth; if (!w) return; let f = fit(text, w * .98, 44), one = f.axis >= 58 && f.size > 40;
  if (!one) { const words = text.split(' '); let best = null; for (let i = 1; i < words.length; i++) { const l = [words.slice(0, i).join(' '), words.slice(i).join(' ')], t = ems(l[0])[2] > ems(l[1])[2] ? l[0] : l[1], g = fit(t, w * .96, 26); if (!best || g.size > best.size || g.size === best.size && g.axis > best.axis) best = g; } f = best ?? fit(text, w * .98, 34); one = !best; }
  setFit(n, one && f.axis > 112 ? { ...f, axis: 112 } : f); n.style.whiteSpace = one ? 'nowrap' : ''; fitLetters(n);
  // The card gets what text and buttons leave it. With very large text, or in a very low window, that's too little: then everything scrolls.
  const reach = $('.reach', dlg), pane = $('.pane', dlg); if (!reach) return; const tall = reach.offsetHeight; dlg.style.setProperty('--reach', tall + 'px'); dlg.classList.toggle('low', dlg.clientHeight - tall - pane.offsetHeight < 226);
}
// Puts the lasting backdrop into a freshly drawn dialog. Also runs when motion is off and open() is never called.
function dress(c, ms = 0, late = false) {
  const r = $('.room', dlg);
  if (r && room.el.parentNode !== r) r.append(room.el); room.rest(rest.on);
  room.show(c.img ? c : artOf(S.b), ms); fitPane();
  const big = $('.big:not(.ghost)', dlg), face = $('.face', big);
  big.dataset.frame = frameOf(c);
  if (!$('.glit', face)) face.append(make('glit', '', 'i'));
  live(big); if (late) face.classList.add('wait'); const lit = foilOn(face, c, big, picture);
  if (late) lit.then(on => { face.classList.remove('wait'); for (const [el, pseudoElement] of on ? [[$('.fxc', face)]] : [...$$('.foil,.glare,.glit', face).map(x => [x]), [face, '::after']]) el?.animate([{ opacity: 0 }, {}], { duration: calm.matches ? 0 : 480, easing: 'ease-in-out', pseudoElement }); });
}
// Room, lamp and lettering answer the lean of the card, whenever it changes (tilt() in engine.js). Where the card stands is measured only when that can have changed.
let place = null, placed = 0, follow = null;
dlg.addEventListener('scroll', () => { place = null; }, { passive: true }); addEventListener('resize', () => { place = null; follow?.(); });
function live(big) {
  if (big.live) return; big.live = true;
  const pane = $('.pane', dlg), step = () => {
    if (!big.isConnected || !dlg.open || big.matches('.ghost')) return;
    if (!place || !big.slides && (S.busy || performance.now() - placed > 500)) { const r = big.getBoundingClientRect(); place = { left: r.left, top: r.top, width: r.width, height: r.height, wide: innerWidth, end: pane.offsetLeft > r.width * .8 ? pane.getBoundingClientRect().left : null }; placed = performance.now(); }
    const r = place, name = $('.nm', dlg), x = +(big.style.getPropertyValue('--mx') || .5), y = +(big.style.getPropertyValue('--my') || .4);
    // Beside the text the flare stays short, so no line runs through a word.
    const cx = r.left + r.width * (.5 + (.5 - x) * .5), free = r.end == null ? r.wide : r.end - cx;
    room.at(cx, r.top + r.height * (.42 + (.4 - y) * .4), 1, Math.min(1, free / (r.wide * .8)));
    room.shift((.5 - x) * 70, (.5 - y) * 44);
    name?.style.setProperty('--s', x.toFixed(3));
  };
  follow = step; step();
}
// Everything else on the page flies apart from where the card was; on the way back it falls into place again.
function scatter(rect, skip, back) {
  const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2, list = $$('.spread .pocket, .plate > *', app).filter(p => p !== skip && p.offsetParent);
  return list.map((p, i) => {
    const r = p.getBoundingClientRect(), dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy, len = Math.hypot(dx, dy) || 1, go = 150 + 60000 / (len + 90);
    const gone = { transform: `translate(${(dx / len * go).toFixed(1)}px,${(dy / len * go).toFixed(1)}px) perspective(800px) translateZ(240px) rotate3d(${(-dy / len).toFixed(2)},${(dx / len).toFixed(2)},.2,${back ? 40 : 64}deg)`, opacity: 0 }, rest = { transform: 'none', opacity: 1 };
    return play(p, back ? [gone, rest] : [rest, gone], back ? { duration: 440, delay: Math.min(160, len * .16), easing: out } : { duration: 430, delay: Math.min(110, len * .14), easing: 'cubic-bezier(.3,.1,.6,1)' });
  });
}
// Animations that ended in the natural state can go, so nothing is left behind.
const tidy = list => Promise.allSettled(list.map(a => a.finished)).then(() => list.forEach(a => a.cancel()));
const rise = (pane, delay, gap = 34) => [...pane.children].flatMap(x => x.matches('.shops') ? [...x.children] : [x]).map((r, i) => i
  ? play(r, [{ transform: 'translate(70px,14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 560, delay: delay + i * gap, easing: out })
  : play(r, [{ transform: 'translateX(-40px)', clipPath: 'inset(-10% 100% -20% -5%)' }, { transform: 'none', clipPath: 'inset(-10% -5% -20% -5%)' }], { duration: 620, delay, easing: out }));
function sweep(big, ms = 900) {
  const face = $('.face', big); if (!face || calm.matches) return;
  const s = make('sweep', '', 'i'); face.append(s);
  s.animate([{ transform: 'translateX(-130%) skewX(-18deg)' }, { transform: 'translateX(230%) skewX(-18deg)' }], { duration: ms, easing: 'cubic-bezier(.35,.1,.3,1)' }).finished.finally(() => s.remove());
}
// The flight of the opened card: out of the page towards the viewer, once around itself, and down into its place.
function glide(big, rect, { back = false, k = 105, d = 16.5, turns = 0, hit } = {}) {
  const r = big.getBoundingClientRect(), s = rect.width / r.width, x = rect.left + rect.width / 2 - r.left - r.width / 2, y = rect.top + rect.height / 2 - r.top - r.height / 2, side = x > 0 ? -1 : 1;
  big.style.zIndex = 4;
  const rear = turns ? make('foilback', '', 'i') : null; if (rear) { big.append(rear); big.classList.add('spin'); }
  return spring(back ? 1 : 0, back ? 0 : 1, t => {
    const u = 1 - t, arc = Math.sin(clamp(t) * Math.PI);
    if (hit && t > .7) { hit(); hit = null; }
    big.style.transform = `translate(${x * u}px,${y * u - arc * 40}px) perspective(1200px) rotateY(${side * (arc * 26 + u * 360 * turns)}deg) rotateX(${arc * 14}deg) rotateZ(${side * arc * -5}deg) scale(${mix(s, 1, t) * (1 + arc * .16)})`;
  }, { k, d, eps: .004 }).then(() => { rear?.remove(); big.classList.remove('spin'); if (!back) big.style.transform = big.style.zIndex = ''; });
}

const cardPlace = p => { const r = p.getBoundingClientRect(), [fw, fh] = inPocket(), width = Math.min(r.width * fw, r.height * fh * 63 / 88), height = width * 88 / 63; return { left: r.left + (r.width - width) / 2, top: r.top + (r.height - height) / 2, width, height }; };
// The three on a first page: turned, so their place on the screen is measured without that.
const fanPlace = p => { const r = p.getBoundingClientRect(), width = p.offsetWidth, height = p.offsetHeight; return { left: r.left + (r.width - width) / 2, top: r.top + (r.height - height) / 2, width, height, lean: +p.dataset.lean }; };
const standing = () => { const l = $$('.spread .pocket[data-card] img', app).filter(i => i.offsetParent); return l.length ? l.map(i => ({ src: i.src, r: i.getBoundingClientRect() })) : $$('.spread .solo .fanned', app).filter(p => p.offsetParent && p.offsetWidth).map(p => ({ src: $('img', p).src, r: fanPlace(p) })); };
// The best of the three on a first page that's alone has its foil there, too (in 3D, glass.js, all of them have it). The light wanders.
async function glow() {
  const all = $$('.spread .solo .fanned', app), p = all[all.length >> 1], c = p?.offsetWidth && !Glass.none && S.b?.cards?.find(x => x.id === p.dataset.card); if (!c || p.glows) return;
  p.glows = true; const ok = await foilOn(p, c, p, picture); let x = .5, y = .4, was = 0;
  const tick = t => {
    if (!ok || calm.matches || rest.on || covered || turning || dlg.open || !p.isConnected) { p.glows = false; return; } // glow() goes on from here
    if (t - was > 30) { const k = 1 - .9 ** (Math.min(100, t - was) / 16.7), tx = .5 + Math.sin(t / 1900) * .42, ty = .45 + Math.cos(t / 2700) * .3; was = t; x = mix(x, tx, k); y = mix(y, ty, k); p.style.setProperty('--mx', x.toFixed(3)); p.style.setProperty('--my', y.toFixed(3)); }
    requestAnimationFrame(tick);
  }; requestAnimationFrame(tick);
}
rest.with(on => { if (!on) glow(); });
// The cards of the first page are dealt from `from`, each with its own face from the start and as soon as its picture is there.
// spares: the cards that stood there before, as [{ card, src, x, y, w, lean }]. One that's on this page flies to its own pocket; the others go behind the book.
async function dealOut(view, book, from, spares) {
  const found = S.mode === 'list' ? [] : $$('.spread .pocket[data-card]', book).filter(p => $('img', p)), fan = S.mode === 'list' || found.length ? [] : $$('.spread .solo .fanned', book).filter(p => p.offsetWidth), pockets = found.length ? found : fan, spots = pockets.map(fan.length ? fanPlace : cardPlace);
  if (!pockets.length) { if ($('.spread .solo', book) && S.mode !== 'list') spares.forEach((s, i) => tuck(view, book, s, s.w, i)); return []; }
  const layer = make('deal'), own = new Map(), rect = s => ({ left: s.x - s.w / 2, top: s.y - s.w * 44 / 63, width: s.w, height: s.w * 88 / 63, lean: s.lean }), srcOf = p => S.b.cards.find(c => c.id === p.dataset.card)?.img;
  view.append(layer);
  // They slide in behind the figures, as far as they lie there: the edge comes up while they land.
  if (fan.length) { const a = layer.getBoundingClientRect(), b = fan[0].parentElement.getBoundingClientRect(); layer.animate([{ clipPath: 'inset(0)' }, { clipPath: `inset(0 0 ${(a.bottom - b.bottom).toFixed(1)}px)` }], { duration: 600, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'both' }); }
  for (const s of spares) { const p = pockets.find(q => !own.has(q) && srcOf(q) === s.card); if (p) own.set(p, s); }
  spares.filter(s => ![...own.values()].includes(s)).forEach((s, i) => tuck(view, book, s, spots[0].width, i));
  return pockets.map(async (p, k) => {
    p.classList.add('due');
    const s = own.get(p), img = $('img', p), at = s ? rect(s) : { ...rect(from), left: rect(from).left + (k % 3 - 1) * 3, top: rect(from).top + k, lean: (k % 5 - 2) * 2 }, t0 = performance.now();
    await Promise.race([picture(img.src), limit(2200)]);
    const f = flight(layer, img.src, img.src, at, spots[k], { delay: s ? 0 : Math.max(0, k * (pockets.length > 9 ? 20 : 34) - (performance.now() - t0)), ms: 560, lift: 60, turn: s ? 0 : spots[k].left > at.left ? 180 : -180, z: s ? 60 : 40 - k });
    await f.done; p.classList.remove('due'); f.el.remove(); if (!layer.children.length) layer.remove();
    const tick = p.classList.contains('have') && $('.tick', p); if (tick) tidy([play(tick, [{ transform: 'scale(0)' }, { transform: 'scale(1.25)', offset: .6 }, { transform: 'none' }], { duration: 320 })]);
  });
}
// A card that isn't on the open page: up, around the outer edge of the book, and in behind its last page.
function tuck(view, book, s, w, i) {
  const base = view.getBoundingClientRect(), r = book.getBoundingClientRect(), el = make('flyer', `<img crossorigin="anonymous" src="${esc(s.src)}" alt="">`), h = s.w * 88 / 63;
  Object.assign(el.style, { left: s.x - s.w / 2 - base.left + 'px', top: s.y - h / 2 - base.top + 'px', width: s.w + 'px', height: h + 'px' }); view.append(el);
  const k = w / s.w, edge = Math.min(r.right + w * .42, base.right - w * .3), row = r.top + r.height * (.3 + .2 * (i % 3)), go = (x, y, scale, lean, side) => `translate(${(x - s.x).toFixed(1)}px,${(y - s.y).toFixed(1)}px) perspective(1100px) rotateZ(${lean}deg) rotateY(${side}deg) scale(${scale.toFixed(3)})`;
  el.animate([
    { transform: go(s.x, s.y, 1, s.lean ?? 0, 0), zIndex: 70, opacity: 1, easing: 'cubic-bezier(.3,.1,.4,1)' },
    { transform: go(edge, row - r.height * .08, k * 1.3, 9, -38), zIndex: 70, opacity: 1, offset: .52, easing: 'cubic-bezier(.4,0,.5,1)' },
    { transform: go(edge, row - r.height * .08, k * 1.3, 9, -38), zIndex: -1, opacity: 1, offset: .521, easing: 'cubic-bezier(.3,0,.3,1)' },
    { transform: go(r.right - w * 1.1, row, k * .96, 1, 0), zIndex: -1, opacity: .85, offset: .9 },
    { transform: go(r.right - w * 1.25, row, k * .94, 0, 0), zIndex: -1, opacity: 0 },
  ], { duration: 820, delay: i * 45, fill: 'both' }).finished.finally(() => el.remove());
}
// From a tile: its card stood for the binder until now.
async function enterFrom(b, tile, show) {
  const img = tile?.querySelector('img'), r = img?.getBoundingClientRect(), src = img?.src, view = show(), book = $('.book', view);
  bd.push(1.4, 1.28, 900);
  const list = src ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width } : null, cards = list ? await dealOut(view, book, list, [{ ...list, card: address(b.src), src }]) : [];
  tidy($$('.bar, .filters, .foot, .side, .list, .plate', view).map(x => play(x, [{ opacity: 0 }, { opacity: 1 }], { duration: 480, delay: 100, easing: 'linear' })));
  if (cards.length) bd.burst(.6);
  await Promise.race([Promise.all(cards), limit(1500)]); // late pictures don't hold anyone up
}
// Back to where the tile was.
async function exitTo(b, show) {
  const from = standing();
  const view = show();
  const tile = $$('.browse [data-open]', view).find(t => t.dataset.open === b.key), img = tile?.querySelector('img'), layer = make('deal');
  bd.push(1.28, 1, 900);
  tidy([play(view, [{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'linear' })]);
  const to = img?.getBoundingClientRect();
  if (!to?.width || !from.length) return;
  // The page fades in, but the card everything flies to stands there at once.
  const still = make('flyer', `<img crossorigin="anonymous" src="${esc(img.src)}" alt="">`); layer.append(still); app.append(layer); Object.assign(layer.style, { top: app.scrollTop + 'px', bottom: 'auto', height: app.clientHeight + 'px' });
  const at = layer.getBoundingClientRect(); Object.assign(still.style, { left: to.left - at.left + 'px', top: to.top - at.top + 'px', width: to.width + 'px', height: to.height + 'px', zIndex: 0 });
  await Promise.all(from.map((c, k) => flight(layer, c.src, img.src, c.r, to, { delay: (from.length - 1 - k) * 12, ms: 400, lift: 24, turn: c.r.left > to.left ? -180 : 180, z: 40 - k }).done));
  layer.remove();
}

// Down to where one was before; the tiles are drawn as far as that takes.
function comeBack(view) {
  const box = $('.browse', view);
  for (let i = 0; i < 80; i++) { app.scrollTop = back.top; if (app.scrollTop >= back.top - 2 || !box.more()) break; }
}

// ── what the engine calls ──
export const look = {
  thumb: b => address(b.src),
  // Without 3D, large pockets need the large picture.
  flat: () => Glass.none && (S.cell ?? 0) * Math.min(devicePixelRatio || 1, 2) > 290,
  // Where the front page stands: how far down, and which list is in front.
  nudge, pull,
  // What the first screen needs, so it can open complete: the five cards in front, or the first page of a binder.
  firstPictures(b) { const one = !b && cardFirst(); if (one) return one; const list = b ? (sides() === 1 && b.cards && !history.state?.first ? b.logo ? [] : trio(b) : b.cards?.slice(0, S.cols * S.rows)) ?? [] : fanOf(front()[clamp(history.state?.place?.at || 0, 0, front().length - 1)]); return Promise.all(list.filter(c => c.img).map(c => picture(c.img))); },
  keepPlace: () => H ? back = { browse: app.scrollTop > H.h * .3, top: Math.round(app.scrollTop), at: clamp(H.goal || Math.max(H.at, 0) || 0, 0, H.sets.length - 1) } : back,
  setPlace(p) { back = p ?? null; },
  forget() { if (back) back.q = undefined; },
  // A page is complete: the lamp bursts once. A binder is: a few times.
  flash(force = 1) { if (!calm.matches) bd.burst(force); },
  party() { if (calm.matches) return; const at = dlg.open ? room : bd; [0, 260, 620].forEach((ms, i) => setTimeout(() => at.burst(1.6 - i * .3), ms)); if (dlg.open) sweep($('.big:not(.ghost)', dlg), 900); },

  home() {
    // Measured while the page is still empty, so it costs nothing. With a mouse the scroll bar may still take some of the width.
    space = matchMedia('(hover:hover)').matches ? undefined : [app.clientWidth, app.clientHeight]; fillPins(); survey(front().map(nameOf));
    const list = front(); for (const b of list) if (pinned(b) && b.filter.line) b.fan = null; // a family's own five cards
    return `<section class="first"><div class="stage" aria-hidden="true">${list.map((b, i) => `<div class="scene">
        <div class="huge">${letters(nameOf(b))}</div>
        <div class="deep"><div class="sway"><div class="fan">${fanOf(b).map((c, j, all) => `<div class="fc" style="--j:${j};z-index:${9 - Math.abs(j - (all.length >> 1))}"><div class="fl" style="--foil-clip:${c.clip}"${j === all.length >> 1 ? ` data-foil="${c.foil}" data-frame="${frameOf(c)}"` : ''}><img crossorigin="anonymous" data-src="${esc(c.img)}" alt="">${j === all.length >> 1 ? shine : ''}<i class="lit"></i><i class="run"></i></div></div>`).join('')}</div></div></div>
        <div class="figs">${figures(b)}</div>
      </div>`).join('')}</div>
      <header class="top"><div class="sign-on"><h1><img class="crest" src="web/icons/icon.svg?2" alt="" width="24" height="24">${siteName()}</h1>${again() || (have.any() ? '' : '<p class="what">Flip through every Pokémon card<span> and mark the ones you have</span></p>')}</div>${wayIn()}</header>
      <div class="reel">${list.map(b => `<div class="slide"><button data-open="${esc(b.key)}" aria-label="${esc(`Open ${nameOf(b)}: ${brief(b)}`)}"></button>${placeOf(b) ? `<a class="to-list" href="${esc(placeOf(b)[1])}" aria-label="${esc(`${nameOf(b)} is ${nth(placeOf(b)[0])} by price`)}"></a>` : ''}</div>`).join('')}</div>
      <button class="go prev" data-by="-1" aria-label="Previous binder">${arrow(-1)}</button><button class="go next" data-by="1" aria-label="Next binder">${arrow(1)}</button>
      <nav class="index" aria-label="Popular binders" style="--n:${list.length}">${list.map((b, i) => `<button data-go="${i}">${pinned(b) ? `${pinIcon}<span class="sr">Pinned: </span>` : ''}${esc(nameOf(b))}</button>`).join('')}</nav>
      <button class="more" data-more><span class="full">Every Pokémon, set, trainer and artist</span><span class="brief">All binders</span> ${down}</button>${offerTour(have.any())}${dailyButton()}</section>${browseHTML()}`;
  },

  homeReady(view) {
    app.prepend(bd.el);
    const reel = $('.reel', view), tiles = $$('[data-open]', view);
    const list = front(), me = H = { view, reel, mx: 0, my: 0, tx: 0, ty: 0, sx: 0, at: -1, raf: 0, sets: $$('.scene', view).map((root, i) => ({ root, b: list[i], list: fanOf(list[i]), title: $('.huge', root), letters: $$('.huge i', root), inks: $$('.huge b', root), fan: $('.fan', root), cards: $$('.fc', root), lits: $$('.lit', root), figs: $('.figs', root), hero: $$('.fl', root)[$$('.fl', root).length >> 1], tile: tiles[i], open: 1, deep: 0 })) };
    const mine = list.indexOf(S.b), start = clamp(back?.browse || mine < 0 ? back?.at || 0 : mine, 0, list.length - 1), s = H.sets[start], below = back?.browse;
    measure(space); // before anything else asks where something is
    browseReady(view, below ? null : new Promise(r => { me.first = r; }));
    if (!below && (keepShut || !calm.matches)) s.open = 0;
    const fly = () => { // the cards come flying out of the depth
      bd.push(1.7, 1, 1500); s.deep = 1; layout();
      swing(s, 1, { k: 60, d: 12 }); spring(1, 0, v => { s.deep = v; soon(); }, { k: 62, d: 13.5 });
      setTimeout(() => H === me && bd.burst(.7), 330);
    };
    // The card of the day may lie over all this (stepdoor.js): it rests then, and asks for no pictures before it's seen.
    me.under = cover(view, { rest(on) { if (H === me) { me.covered = on; settle(); } }, lift() { if (H !== me || !me.under) return; me.under = false; me.at = -1; go(start, true); fillAll(me, start); if (!calm.matches && !below) fly(); } });
    go(start, true);
    if (!keepShut && !below && !calm.matches && !me.under) fly();

    // Pinned ones can change places in the row at the bottom. What's in front stays in front.
    const row = $('.index', view), own = list.filter(pinned).length; if (own > 1) lazy(() => import('./pinrow.js')).then(m => { if (H === me) me.pins = m.start(row, own, order => {
      const s = me.sets[me.goal], names = $$('[data-go]', row), kept = orderPins(order.slice(0, own).map(i => me.sets[i].b.key)); me.sets = order.map(i => me.sets[i]); $('.stage', view).append(...me.sets.map(x => x.root)); reel.append(...me.sets.map(x => x.tile.parentNode)); row.append(...order.map(i => names[i]));
      $$('[data-go]', row).forEach((g, i) => { g.dataset.go = i; }); me.at = -1; go(me.sets.indexOf(s), true); if (!kept) say('This browser isn’t saving your pins. They’ll be gone when you close this page.');
    }); }).catch(console.warn);
    reel.addEventListener('scroll', () => { me.sx = reel.scrollLeft; if (!me.run && me.w) me.goal = Math.round(me.sx / me.w); soon(); }, { passive: true });
    for (const ev of ['pointerdown', 'touchstart']) reel.addEventListener(ev, () => { if (me.run) { me.run.stop(); me.run = null; reel.style.scrollSnapType = ''; } }, { passive: true });
    // Scrolling down leads to everything else; the scene behind stays where it is and dims.
    const sunk = () => { const y = app.scrollTop / Math.max(1, me.h); bd.el.style.setProperty('--sunk', clamp(y * 1.25).toFixed(3)); view.classList.toggle('below', y > 1.02); view.classList.toggle('moved', app.scrollTop > 4); if (!me.low !== !(y > .97)) { me.low = y > .97; settle(); } view.classList.toggle('deep', y > 2.2); };
    me.off = () => { app.removeEventListener('scroll', sunk); me.pins?.(); }; app.addEventListener('scroll', sunk, { passive: true }); sunk();
    view.addEventListener('click', e => { const g = e.target.closest('[data-go]'), by = e.target.closest('[data-by]'); if (g) go(+g.dataset.go); else if (by) go(me.goal + +by.dataset.by); else if (e.target.closest('[data-in]')) signIn(e.target.closest('[data-in]')); else if (e.target.closest('[data-more]')) $('.browse', view).scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); else if (e.target.closest('[data-up]')) { app.scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); $('.more', view).focus({ preventScroll: true }); } });
    if (!calm.matches) {
      let on = false, since;
      const step = now => {
        if (H !== me || !view.isConnected) return;
        const k = portion(.075, since(now)); me.mx = mix(me.mx, me.tx, k); me.my = mix(me.my, me.ty, k);
        layout();
        on = Math.abs(me.mx - me.tx) + Math.abs(me.my - me.ty) > .002;
        if (on) requestAnimationFrame(step);
      };
      const aim = (x, y) => { me.tx = x; me.ty = y; if (!on) { on = true; since = sixtieths(); requestAnimationFrame(step); } };
      view.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aim(e.clientX / me.w - .5, (e.clientY - app.offsetTop) / me.h - .5); });
      view.addEventListener('pointerleave', () => aim(0, 0));
    }
    me.watch = new ResizeObserver(() => { if (H !== me || !view.isConnected || (me.w === app.clientWidth && me.h === app.clientHeight)) return; const i = me.goal; measure(); go(i, true); });
    me.watch.observe(app); setTimeout(() => H === me && Glass.trim(), 1500);
    // The 3D pages are got ready in a quiet moment, not in the middle of a swipe.
    const ahead = () => { if (H !== me) return; if (me.under || me.raf || me.run || performance.now() - (me.moved ?? 0) < 900) setTimeout(ahead, 400); else (window.requestIdleCallback ?? setTimeout)(() => Glass.prepare(), { timeout: 3000 }); }; setTimeout(ahead, 1200);
    if (!me.under) fillAll(me, start);
    if (below) comeBack(view);
    if (document.activeElement === document.body) (back && S.b && $$('.browse [data-open]', view).find(x => x.dataset.open === S.b.key) || app).focus({ preventScroll: true });
  },

  binder: b => `<header class="bar"><button class="back" data-home aria-label="${siteName()}, all binders">${arrow(-1)}<span class="brand"><img class="crest" src="web/icons/icon.svg?2" alt="" width="24" height="24">${siteName()}</span></button><h1 tabindex="-1">${esc(titleOf(b))}</h1><button type="button" class="to-summary" data-summary aria-label="Summary of ${esc(titleOf(b))}"></button>${only(b) ? `<p class="only">${esc(only(b))}</p>` : ''}<p class="got" data-got></p><div class="tools">${pinSwitch()}${viewSwitch(b)}${sizeSwitch()}</div></header>
    ${Object.keys(b.choices ?? {}).length ? `<div class="filters">${filterRow(b)}</div>` : ''}
    <button class="side prev" data-turn="-1" aria-label="Previous page">${arrow(-1)}</button><div class="book"></div><button class="side next" data-turn="1" aria-label="Next page">${arrow(1)}</button>
    <footer class="foot"><button type="button" class="dock-it${only(b) || b.filter.by || b.filter.frame ? ' some' : ''}" data-options aria-haspopup="dialog" aria-expanded="false" aria-label="Options">${dockIcon('M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5')}</button><span class="at"><span data-pages></span><span data-worth></span></span><div class="thread" role="slider" tabindex="0" aria-label="Page"><i></i></div><div class="views dock-views" role="group" aria-label="Show as"><button data-mode="pages">Pages</button><button data-mode="list">List</button></div><button type="button" class="dock-it" data-marking aria-pressed="false" aria-label="Mark cards I have">${dockIcon('M3 12.500l4.200 4.200L15 8M12.500 16.200l.6.6L21 8')}</button><a class="dock-it" data-add href="collection${b.nums ? `?${esc(b.key)}` : ''}#numbers" aria-label="${b.nums ? `Add cards of ${esc(titleOf(b))}` : 'Add cards'}">${dockIcon('M12 5v14M5 12h14')}</a>${legendRow(b)}${farButton(b)}</footer>`,

  binderReady(view, b) {
    app.prepend(bd.el);
    const light = lightOf(b, S.spread); if (light) bd.show(light, 700);
    const book = $('.book', view); held.clear();
    book.append(make('gloss', '<b><i></i></b>'.repeat(sides()), 'i')); lay(book);
    float(view, book);
    fitBar(view); barWatch.disconnect(); { const h = $('.bar h1', view); if (h) barWatch.observe(h); }
    Glass.room(); if (!moving) Glass.show();
  },

  titlePage(b) {
    const w = worth(b), x = b.now ?? b, all = b.whole ?? b.cards, what = b.dex ? 'Pokémon' : S.prints && !b.slots ? 'versions' : 'cards';
    if (!b.cards.length && b.whole?.length) return `<div class="plate">${plateName(b)}<p class="about">${esc(onlyThose(b))}</p><p>${b.filter.own === 'no' ? `Nothing is missing: you have all ${count(all.length)} ${what} here.` : `You don’t have any of the ${count(all.length)} ${what} here yet.`}</p>${pinTop(b)}</div>`;
    const buying = `<span class="do"><button type="button" class="enter buy" data-buy-rest aria-haspopup="dialog" hidden>${CART}<span></span></button></span>`, strip = taped(b), wall = strip || b.ids || b.nums /* a set's page is full */ ? '' : amongAll(b).map(([to, t]) => `<a class="enter all${to.startsWith('face/') ? ' face' : ''}" href="${esc(to)}">${esc(t)}</a>`).join(''); return `<div class="plate${strip ? ' hung' : ''}">${plateName(b)}${onlyThose(b) ? `<p class="about">${esc(onlyThose(b))}</p>` : b.about ? `<p class="about">${esc(b.about)}</p>` : b.soon ? `<p class="about">Comes out ${esc(new Date(`${b.soon}T12:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }))}. These are the cards known so far.</p>` : ''}${b.logo ? `<img class="logo" crossorigin="anonymous" src="${esc(b.logo)}" alt="">` : ''}${fanned(b)}
      <dl>${b.dex || b.slots ? `<div><dt>${b.dex ? 'Pokémon' : 'Cards'}</dt><dd>${count(all.length)}</dd></div>` : `<div><dt>Different cards</dt><dd>${count(x.count)}</dd></div><div><dt>All versions</dt><dd>${count(x.printings)}</dd></div>`}<div><dt>${/–/.test(years(b)) ? 'Years' : 'Year'}${b.face && !b.filter.line && !b.ids ? `<a class="every" href="face/${esc(b.slug)}">Flipbook</a>` : ''}</dt><dd>${years(b)}</dd></div><div class="sum"><dt>${S.prints || b.dex || b.slots ? 'Total value' : 'One of each<span class="part of-what"> card</span>'}${w.part ? ` <span class="part">${w.part}</span>` : ''}</dt><dd>${total(w.total)}</dd></div></dl>
      ${/^(mine|wish)=/.test(b.key) ? sparesOf(b) ? `<p>Not in the total: ${sparesOf(b).replace('plus ', '')}</p>` : b.key === 'wish=all' ? `<p class="mine">${buying}</p>` : '' : `<p class="mine${wall ? ' two' : ''}${all.length > 999 ? ' long' : ''}"><span><b data-had aria-hidden="true"></b><span class="sr" data-count="${what}"></span></span>${b.slots ? buying : b.ids ? '' : `<span class="do"><button type="button" class="enter" data-wish-all hidden>${HEART}<span></span></button>${buying.slice(17)}`}${wall}</p>`}${strip}${pinTop(b)}</div>`;
  },
  endPage: b => `<div class="plate last"><p>That was the last page of ${esc(titleOf(b))}.</p></div>`,

  // In 3D the pages bend. Without it, or while it isn’t there yet, they turn the same way as stiff sheets.
  turn(o) {
    for (const x of $$('.deal', app)) x.remove(); for (const x of $$('.due', app)) x.classList.remove('due'); // cards still on their way
    const next = cardsOn(o.binder, o.next).filter(c => c.img).map(c => picture(faceOf(c))), ready = Promise.all(Glass.on ? next : next.map(p => p.then(i => i?.decode()).catch(() => {})));
    letGo(); const a = lightOf(o.binder, S.spread), b = lightOf(o.binder, o.next);
    const solo = !!$('.solo', o.from) || !!$('.solo', o.to); if (solo) Glass.hide();
    return (Glass.on ? Glass.turn : sheet)({ ...o, ready, along(t, over) { bd.mix(a, b, t); if (P) { P.sway = over ? 0 : -o.dir * Math.sin(t * Math.PI) * .32; P.sweep = over ? null : mix(lampX(S.spread), lampX(o.next), t); pose(); } } });
  },
  turnSpring: { k: 58, d: 13.8 },
  // After a binder has opened or a card has been put back.
  leaned: () => follow?.(),
  settled() { if (covered || !dlg.open) { covered = false; settle(); } if (S.view === 'binder') { Glass.show(); glow(); } },
  // All pages at once (allpages.js): the plain page lies under the 3D one, so it can get smaller at once.
  far() { letGo(); Glass.hide(); settle(); },
  // A turn has ended. If it began before the 3D pages were there, they take over now.
  lying() { if (S.view === 'binder' && S.mode === 'pages' && !Glass.on) Glass.show(); },

  async enter({ b, tile, show }) {
    const i = front().indexOf(b), s = tile?.closest('.slide') || !tile ? H?.sets[i] : null;
    moving = true;
    if (!s) return enterFrom(b, tile, show).finally(() => { moving = false; });
    if (H.at !== i) go(i, true);
    bd.push(1, 1.28, 1500);
    // The five fanned cards are still where they were; the first page's cards come out from the middle of them.
    const spares = s.cards.map((c, j) => { const q = $('.fl', c).getBoundingClientRect(); return { card: s.list[j].img, src: $('img', c).src, x: q.left + q.width / 2, y: q.top + q.height / 2, w: H.cw, lean: (j - (s.cards.length - 1) / 2) * 5.6 }; }), hero = spares[spares.length >> 1] ?? spares[0];
    const view = show(), book = $('.book', view), cards = await dealOut(view, book, hero, [hero, ...spares.filter(x => x !== hero)]);
    const up = (el, px, ms, delay) => play(el, [{ transform: `translateY(${px}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: ms, delay, easing: out });
    tidy([play(book, [{ transform: 'perspective(1500px) translateY(120px) rotateX(48deg) scale(.82)', opacity: 0 }, { opacity: 1, offset: .5 }, { transform: 'perspective(1500px) translateY(0) rotateX(0) scale(1)', opacity: 1 }], { duration: 720, easing: out }), ...$$('.plate > h2, .plate > .trio, .plate dl > div, .plate > p, .plate > a', book).map((x, k) => up(x, 40, 560, 240 + k * 55)), ...$$('.bar, .filters, .foot, .side, .list', view).map(x => up(x, 0, 500, 350))]);
    // The lamp flares up behind the pile and then moves in behind the sheets.
    const c = { x: hero.x, y: hero.y - app.offsetTop };
    bd.at(c.x, c.y, 1, 1); bd.burst(.8);
    spring(1, 0, v => P && !turning && bd.at(mix(P.w * lampX(0), c.x, v), mix(P.h * .445, c.y, v), .75 + v * .25, 1), { k: 30, d: 11 });
    await Promise.race([Promise.all(cards), limit(1500)]); moving = false;
  },

  async exit({ b, show }) {
    Glass.hide();
    if (back?.browse || !front().includes(b)) return exitTo(b, show);
    const from = standing();
    keepShut = true;
    const view = show(); keepShut = false;
    const s = H.sets[front().indexOf(b)], layer = make('deal'), pile = $('.fl', s.cards[s.cards.length >> 1]).getBoundingClientRect(), n = from.length;
    view.append(layer);
    bd.push(1.28, 1, 1400);
    tidy($$('.top, .index, .go', view).map(x => play(x, [{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 200, easing: 'linear' })));
    await Promise.all(from.map((c, k) => flight(layer, c.src, s.list[(k + 2) % s.list.length].img, c.r, pile, { delay: (n - 1 - k) * 16, ms: 430, lift: 30, turn: c.r.left > pile.left ? -180 : 180, z: 40 - k }).done));
    layer.remove(); bd.burst(.6);
    await Promise.race([swing(s, 1, { k: 95, d: 13 }), limit(420)]);
  },

  under() { settle(); }, // something lies over the opened card, or doesn't any more
  scenery(c) { queueMicrotask(() => S.card === c.id && dress(c)); return ''; },
  repane(c) { const thin = !!$('.more', dlg), p = $(thin ? '.more .rest' : '.pane', dlg), top = p.scrollTop, bars = $('.bars', p)?.offsetHeight, kept = ['.have-it', '.wish-it', '.past', '.yours', '.foil-name'].map(q => $(q, p)); p.innerHTML = thin ? look.rest(c) : look.pane(c); for (const k of kept) if (k) $(`.${k.className.split(' ')[0]}`, p)?.replaceWith(k); if (bars && !$('.bars', p)) $('.price', p)?.insertAdjacentHTML('afterend', `<div class="bars" style="height:${bars}px"></div>`); /* no listings after all: what's below stays where it is */ p.scrollTop = top; fitPane(); },
  pane: c => slim.matches ? look.short(c) : `<h2 id="card-name" class="nm" data-name="${esc(c.name)}">${signs(c.name)}</h2>
    ${part.set(c)}
    ${part.version(c)}<div class="foil-name${c.foil ? ' due' : ''}"></div>${part.like(c)}
    <p class="price"><strong>${c.price == null ? 'No price' : usd(c.price)}</strong><span>${esc(c.said || (c.price == null ? 'no recent sales' : `market price, ${index.day}`))}</span></p>
    ${part.bars(c)}${part.odd(c)}
    <div class="does">${part.have()}${part.wish()}${part.send()}${joinedButton(c)}</div>
    ${part.others(c)}${part.all(c)}<div class="yours"></div>${part.onward(c)}
    <div class="past"></div>
    ${part.flavor(c)}
    <ul class="shops">${shops(c).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="${rel(s)}"><b>${s.name}</b><span>${s.note}</span><em>${s.price}</em><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12L12 4M5.5 4H12v6.5"/></svg></a></li>`).join('')}</ul>${underShops(c)}
    ${part.tags(c)}
    ${part.artist(c)}`,
  // On a phone: what everybody looks for beside and under the name, the buttons at the thumb, and the rest in a sheet that's pulled up. Every fact once.
  short: c => { const [set, no] = [c.set, c.nr ?? c.no].map(x => esc(x ?? '')), others = part.others(c); return `<div class="head"><h2 id="card-name" class="nm" data-name="${esc(c.name)}">${signs(c.name)}</h2><p class="price">${c.odd ? '<button type="button" class="odd-one" data-more aria-label="About this price">!</button>' : ''}<strong${c.price == null ? ' class="none"' : ''}>${c.price == null ? 'No price' : usd(c.price)}</strong></p></div>
    <div class="from"><p class="set">${[`<b>${part.sign(c)}${set}</b>`, no && `<span>${no}</span>`].filter(Boolean).join(' · ')}</p>${part.nth()}</div>${others || part.version(c)}${part.all(c)}`; },
  reach: c => `<div class="reach"><button type="button" class="pull" data-more aria-expanded="false"><i aria-hidden="true"></i>Prices, shops and more</button><div class="does">${part.tick()}${part.wish()}${part.send()}</div></div><i class="shade" data-more></i>
    <section class="more" aria-label="Prices, shops and more" inert><i class="grab" aria-hidden="true"></i><header><button type="button" class="shut" data-more aria-label="Close">${cross}</button><h3>${look.head(c)}</h3><button type="button" data-step="-1" aria-label="Previous card">${arrow(-1)}</button><button type="button" data-step="1" aria-label="Next card">${arrow(1)}</button></header><div class="rest">${look.rest(c)}</div></section>`,
  head: c => `<span>${signs(c.name)}</span><b>${c.price == null ? '' : usd(c.price)}</b>`,
  rest: c => { const late = !c.facts && c.gid && c.price, list = [['Typical listing', c.mid], ...(S.cond === 'any' ? [['Lowest listing', c.low]] : [])].filter(x => x[1] || late), said = c.said || (c.price == null ? 'no recent sales' : `market price, ${index.day}`), cash = usd(c.price); return `<p class="about-price">${esc(said[0].toUpperCase() + said.slice(1))}${list.map(([n, v]) => `<span>${n} <b>${v ? usd(v) : '&nbsp;'}</b></span>`).join('')}</p>${part.odd(c)}
    <div class="yours"></div>${part.many()}<div class="past"></div>${part.onward(c)}
    <ul class="shops">${shops(c).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="${rel(s)}"><b>${s.name}</b><span>${s.note}</span><em>${s.price === cash ? '' : s.price}</em><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12L12 4M5.500 4H12v6.500"/></svg></a></li>`).join('')}</ul>${paidNote(c)}
    ${part.flavor(c)}${joinedButton(c)}${part.others(c) ? part.version(c) : ''}<div class="foil-name${c.foil ? ' due' : ''}"></div>${part.like(c)}${part.tags(c)}${part.artist(c)}${c.date ? `<p class="artist">Released ${esc(c.date)}</p>` : ''}${underShops(c, false)}`; },

  // The phone's row of cards (flank.js): one passes the middle, one has arrived there, one could be next.
  passing(c) { if (room.has(c)) room.show(c, 420); fitPane(); },
  arrived(c) { dress(c, 420, true); },
  ahead(c) { if (c.img && gotten(c.img)) (window.requestIdleCallback ?? setTimeout)(() => { if (!S.busy && dlg.open) room.ready(c); }, { timeout: 1500 }); },

  async open({ c, big, pane, rect }) {
    Glass.hide();
    const p = home(c.id), h = p && held.get(p), from = h ? $('.face', h.el).getBoundingClientRect() : rect;
    letGo(); dress(c);
    const view = $('.view', app), gone = scatter(rect, p, false);
    gone.push(play(view, [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.1)', opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.4,0,.6,1)' }));
    tidy([play($('.room', dlg), [{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' }), ...$$('.close, .prev, .next, .reach', dlg).map(x => play(x, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 300 })), ...rise(pane, 190)]);
    room.push(1.9, 1, 1100);
    await glide(big, from, { turns: 1, hit: () => { room.burst(); sweep(big); } });
    gone.forEach(a => a.cancel()); // hidden behind the opened card, the page goes back to its place, ready for the way home
    covered = dlg.open; settle();
  },

  async close({ c, big, pane, rect }) {
    covered = false; settle();
    big.getAnimations().forEach(a => a.cancel());
    const back = [play($('.view', app), [{ transform: 'scale(1.1)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 440, easing: out })];
    if (rect) back.push(...scatter(rect, home(c.id), true));
    tidy(back);
    room.push(1, 1.5, 500);
    play($('.room', dlg), [{ opacity: 1 }, { opacity: 0 }], { duration: 340, easing: 'ease-in-out' });
    for (const x of [pane, ...$$('.close, .prev, .next, .reach', dlg)]) play(x, x === pane && !slim.matches ? [{ transform: 'none', opacity: 1 }, { transform: 'translateX(60px)', opacity: 0 }] : [{ opacity: 1 }, { opacity: 0 }], { duration: 170, easing: 'linear' }); // on a phone a button in it is fixed to the screen, and anything that moves would take it along
    for (const x of $$('.flank', dlg)) play(x, [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: `${x.dataset.step * 50}px 0` }], { duration: 200, easing: 'ease-in' });
    if (rect) await glide(big, rect, { back: true, k: 170, d: 24 });
    else await play(big, [{ transform: 'none', opacity: 1 }, { transform: 'perspective(1200px) translateY(60px) translateZ(-500px) rotateX(-30deg)', opacity: 0 }], { duration: 320, easing: soft }).finished;
  },

  async step({ big, dir, swap, same }) {
    // Another version of the card on a phone: it turns over once, and everything around it stays where it is.
    if (same && slim.matches) {
      await big.animate([{ transform: 'none' }, { transform: 'rotateY(90deg)' }], { duration: 190, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' }).finished; const o = swap(); dress(o.c, 520);
      tidy([play(o.big, [{ transform: 'rotateY(-80deg)' }, { transform: 'rotateY(6deg)', offset: .65 }, { transform: 'none' }], { duration: 430, easing: 'cubic-bezier(.2,.75,.25,1)' })]); sweep(o.big, 800); await wait(240); return;
    }
    const r = big.getBoundingClientRect(), box = dlg.getBoundingClientRect(), o = swap(), w = r.width;
    // The old card stays for a moment and falls back into the depth, past the new one.
    big.getAnimations().forEach(a => a.cancel());
    big.classList.add('ghost');
    Object.assign(big.style, { left: r.left - box.left + 'px', top: r.top - box.top + 'px', width: w + 'px', height: r.height + 'px' });
    dlg.append(big);
    dress(o.c, 520);
    big.animate([{ transform: 'perspective(1200px)', opacity: 1 }, { transform: `perspective(1200px) translate3d(${-dir * w * 1.5}px,0,-900px) rotateY(${dir * 74}deg)`, opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.35,.1,.5,1)', fill: 'both' }).finished.finally(() => big.remove());
    tidy([play(o.big, [{ transform: `perspective(1200px) translate3d(${dir * w * .8}px,0,420px) rotateY(${-dir * 80}deg)`, opacity: 0 }, { opacity: 1, offset: .3 }, { transform: `perspective(1200px) translate3d(${-dir * w * .03}px,0,0) rotateY(${dir * 7}deg)`, offset: .7 }, { transform: 'perspective(1200px)', opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.2,.75,.25,1)' }), ...rise(o.pane, 60, 24)]);
    setTimeout(() => { if (o.big.isConnected) { room.burst(.55); sweep(o.big, 800); } }, 240);
    await wait(360);
  },

  got(d, on) {
    if (!on || calm.matches) return;
    sweep($('.big:not(.ghost)', d), 750); room.burst(.8);
    const i = $('.have-it i', d); if (i) tidy([play(i, [{ transform: 'scale(.7)' }, { transform: 'scale(1.22)', offset: .45 }, { transform: 'none' }], { duration: 420 })]);
  },

  refresh() {
    // Cards added above the bar or in another tab count in the pinned binders in front, too.
    if (S.view === 'home' && H) for (const s of H.sets) if (pinned(s.b) && s.b.every) { choose(s.b); const f = figures(s.b); if (f !== s.said) { s.said = s.figs.innerHTML = f; if (!placeOf(s.b)) $('.to-list', s.tile.parentNode)?.remove(); s.tile.setAttribute('aria-label', `Open ${nameOf(s.b)}: ${brief(s.b)}`); } }
    if (S.view !== 'binder' || !S.b) return;
    const b = S.b;
    $('.view', app)?.classList.toggle('titled', !S.spread && S.mode === 'pages'); // the first page carries the name itself
    { const solo = $('.spread .solo', app); if (solo && !b.lamp) bd.hue(artOf(b)).then(x => { if (x) { b.lamp = x; if (solo.isConnected) solo.style.setProperty('--paper', x); } }); }
    if (turning) return; if (!moving) glow();
    pose();
    const light = lightOf(b, S.spread); if (light) bd.show(light, 700);
    // The open pages first; the ones around them are fetched ahead once those are there.
    const at = S.spread, get = s => Promise.all(cardsOn(b, s).filter(c => c.img).map(c => picture(c.img)));
    Promise.race([get(at), new Promise(r => setTimeout(r, 4000))]).then(() => { if (S.b !== b || S.view !== 'binder' || S.spread !== at) return; for (const s of [at + 1, at - 1, at + 2]) get(s); Glass.warm();
      // Their backdrops too, while nothing moves, so no turn has to paint one.
      for (const s of [at + 1, at - 1]) (window.requestIdleCallback ?? setTimeout)(() => { if (S.b === b && S.spread === at && !turning && s >= 0) bd.soon(lightOf(b, s)); }, { timeout: 2500 }); });
  },

  resized(book) {
    if (calm.matches || !book || S.mode === 'list') return; bd.burst(.5); Glass.hide(); setTimeout(() => Glass.show(), 950);
    const n = S.cols, per = n * S.rows;
    tidy($$('.pocket', book).map((p, i) => play(p, [{ transform: 'perspective(700px) rotateY(-88deg)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'perspective(700px) rotateY(9deg)', offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 480, delay: (i % n) * Math.min(45, 135 / n) + Math.floor((i % per) / n) * Math.min(28, 84 / S.rows) })));
  },

  key(e) {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (by && H && app.scrollTop < H.h * .5) { e.preventDefault(); go(H.goal + by); }
    if (e.key === 'Enter' && H && e.target === document.body) H.sets[H.at].tile.click();
  },

  leave() { Glass.hide(); P = null; held.clear(); covered = false; if (!H) { settle(); return; } H.watch?.disconnect(); cancelAnimationFrame(H.raf); H.run?.stop(); H.off?.(); H = null; settle(); },
};

// The names are measured again with the real face once it has arrived.
(document.fonts?.load('650 100px Anybody') ?? Promise.resolve()).catch(() => {}).then(() => {
  widths.clear();
  if (H) { measure(); layout(); for (const e of $$('.index [aria-current=true], .tabs [aria-selected=true], .chips [aria-pressed=true]', app)) lead(e, false); }
  if (!app.firstChild) return;
  if (S.view === 'binder') for (const h of $$('.plate h2', app)) h.outerHTML = plateName(S.b);
  if (S.view === 'binder') fitBar();
  if (dlg.open) fitPane();
}).catch(() => {});
addEventListener('resize', () => {
  if (dlg.open) fitPane();
  fitBar();
  if (P) { P.w = app.clientWidth; P.h = app.clientHeight; pose(); }
});

Glass.lean = () => P;
