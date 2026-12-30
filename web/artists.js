// Card artists (artists.html). The list from A to Z is in the page already (build/artists.js) and says how many cards each has drawn in which year; this makes the map out of it: every artist a part of one picture, as large as their number of cards, in all years or in one.
// The address says what's open: artists#atsuko-nishida is one of them up close, marked on the map, artists#2012 a year, artists#a-z the list. One that was pressed has an entry of its own in the history ({ open: 1 }), so Back closes it.
import { $, $$, calm, count, esc, play } from './app/base.js';
import { aim, cover, enlarge, isCoarse, put, slowLine, watch } from './crop.js';
import { byKeys } from './one.js';

const some = (n, one) => `${count(n)} ${n === 1 ? one : one + 's'}`, OUT = 'cubic-bezier(.16,.9,.24,1)', map = $('#tiles'), room = $('#map'), range = $('#year'), every = $('#every'), says = $('#says'), LAST = +room.dataset.last, START = 1999;
const all = $$('#a-z li>a').map(a => { const by = new Map(), y = a.dataset.y.split(' ').map(Number), p = (a.dataset.p ?? '').split(','), [card, set] = (a.dataset.t ?? '').split('|'); for (let i = 0; i < y.length; i += 2) by.set(y[i] + START, y[i + 1]); return { a, slug: a.getAttribute('href').split('/').pop(), name: $('b', a).textContent, n: +a.dataset.n, span: a.dataset.s, by, src: p[0], win: p.slice(1).map(Number), tones: a.dataset.c, card, set }; }).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)), named = new Map(all.map(a => [a.slug, a]));
const colors = (el, a) => { if (a.tones) { el.style.setProperty('--a', '#' + a.tones.slice(0, 3)); el.style.setProperty('--b', '#' + a.tones.slice(3)); } };

// ── the map ── Rectangles that fill w × h, as close to 1.45 : 1 as they get. l: [{ n }], the largest first.
export function fill(l, W, H) {
  const sum = l.reduce((a, x) => a + x.n, 0), k = W * H / sum, out = []; let x = 0, y = 0, w = W, h = H, i = 0;
  while (i < l.length) {
    const flat = w < h * 1.25, side = flat ? w : h, bad = (row, area) => { const d = area / side; return Math.max(...row.map(v => { const e = v / d, z = flat ? e / d : d / e; return Math.max(z / 1.45, 1.45 / z); })); }; let row = [], area = 0, worst = Infinity;
    for (let j = i; j < l.length; j++) { const v = l[j].n * k, r = [...row, v], z = bad(r, area + v); if (z > worst) break; row = r; area += v; worst = z; }
    const d = area / side; let o = 0; for (const v of row) { const e = v / d; out.push(flat ? [x + o, y, e, d] : [x, y + o, d, e]); o += e; } if (flat) { y += d; h -= d; } else { x += d; w -= d; } i += row.length;
  }
  return out;
}
// How large a name can be on a tile so that all of it is there, or 0. Worked out from how wide its words are, without asking the page 400 times.
// Where it's tight, in the narrow letters of the same face.
const pen = document.createElement('canvas').getContext('2d'), broad = t => pen.measureText(t).width / 100;
function label(a, w, h) {
  a.words ??= ['', 'condensed '].map(k => { pen.font = k + '680 100px Anybody, "Arial Black", sans-serif'; return [a.name.split(' ').map(broad), broad(' ')]; });
  for (const [k, sizes] of [[0, [26, 23, 20, 18, 16, 14.5, 13]], [1, [14.5, 13, 12]]]) for (const s of sizes) {
    if (s > 13 && s > Math.sqrt(w * h) / 11) continue; const [words, gap] = a.words[k], room = (w - (k ? 15 : 21)) / s; let lines = 1, x = -gap;
    for (const v of words) { if (x + gap + v > room && x > 0) { lines++; x = v; } else x += gap + v; if (v > room) lines = 99; }
    if ((lines * 1.1 + 1.15) * s + 13 <= h) return [s, k];
  }
}
let year = 0, was = new Map(), now = new Map(), one = null;
for (const a of all) { const b = document.createElement('button'); b.type = 'button'; b.className = 'tile'; b.innerHTML = '<i></i>'; b.tabIndex = -1; b.of = a; a.el = b; colors(b, a); } map.append(...all.map(a => a.el)); all[0].el.tabIndex = 0;
const inYear = a => year ? a.by.get(year) ?? 0 : a.n, SMALL = 22; // narrower than that a tile only has its colors
function lay(quick) {
  const W = map.clientWidth, H = map.clientHeight; if (!W) return; const l = all.map(a => ({ a, n: inYear(a) })).filter(x => x.n).sort((x, z) => z.n - x.n), r = fill(l, W, H); now = new Map(l.map(({ a }, i) => [a, r[i]]));
  for (const { a, n } of l) {
    const [x, y, w, h] = now.get(a), b = a.el, i = b.firstChild; b.hidden = false; b.classList.toggle('dot', w < SMALL); b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.width = w + 'px'; b.style.height = h + 'px'; b.setAttribute('aria-label', `${a.name}, ${some(n, 'card')}${year ? ` in ${year}` : ''}`); a.at = a.src && cover(a.win, w / h); if (i.put) aim(i, a.at);
    // Its name, where there's room for it.
    let t = b.children[1]; const s = w > 40 && h > 34 && label(a, w, h); if (s) { if (!t) b.append(t = document.createElement('span')); t.style.fontSize = s[0] + 'px'; t.classList.toggle('slim', !!s[1]); t.innerHTML = `<b>${esc(a.name)}</b>${count(n)}`; t.classList.toggle('low', h < 40 + s[0] * 2.4); } else t?.remove();
  }
  for (const a of all) if (!now.has(a)) a.el.hidden = true;
  // Large ones move to where they are now; what's hardly larger than a dot just is there.
  if (!quick && !calm.matches) for (const [a, [x, y, w, h]] of now) { if (w * h < 420) continue; const o = was.get(a); play(a.el, o ? [{ transformOrigin: '0 0', transform: `translate(${o[0] - x}px,${o[1] - y}px) scale(${o[2] / w},${o[3] / h})` }, { transformOrigin: '0 0', transform: 'none' }] : [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 420, fill: 'none', easing: OUT }); }
  was = now; says.innerHTML = year ? `${year}<span> · ${some(l.length, 'artist')}</span>` : `${START}–${LAST}`; range.setAttribute('aria-valuetext', year ? `${year}, ${some(l.length, 'artist')}` : 'All years'); clearTimeout(settled); settled = setTimeout(fetchAll, quick ? 0 : 460);
}
// ── its pictures ── The largest first, six at a time: small ones, and the large file only where the small one is too coarse. On a slow line those that matter most.
let settled, busy = 0, queue = [];
function fetchAll() { const slow = slowLine(), l = [...now].filter(([a, [, , w]]) => a.src && w >= (slow ? SMALL * 2 : SMALL)).sort((x, y) => y[1][2] * y[1][3] - x[1][2] * x[1][3]).map(x => x[0]); queue = l.filter(a => !a.el.firstChild.put).map(a => [a, false]); if (!slow) queue.push(...l.slice(0, 24).filter(a => !a.sharp).map(a => [a, true])); next(); }
function next() {
  while (busy < 6 && queue.length) { const [a, large] = queue.shift(), i = a.el.firstChild; if (!now.has(a) || (large ? a.sharp || !i.put || a.src.includes('://') || !isCoarse(i) : i.put)) continue; busy++; if (large) a.sharp = true; (large ? enlarge(i) : put(i, { src: a.src, at: a.at })).then(() => { busy--; next(); }); }
}
const pick = (y, quick) => { y = y >= START && y <= LAST ? y : 0; if (y === year) return; year = y; if (y) range.value = y; every.setAttribute('aria-pressed', !y); lay(quick); };
range.addEventListener('input', () => { pick(+range.value); shut(); }); range.addEventListener('change', keep); every.addEventListener('click', () => { pick(0); shut(); keep(); });
// The year is part of the address, without an entry of its own.
function keep() { if (!history.state?.open) history.replaceState({ ...history.state, here: 1, year }, '', year ? `#${year}` : location.pathname + location.search); }

// ── whose tile is under the mouse ──
{
  const tip = Object.assign(document.createElement('div'), { id: 'tip', hidden: true }); tip.setAttribute('aria-hidden', 'true'); document.body.append(tip);
  map.addEventListener('pointermove', e => { const b = e.pointerType === 'mouse' && e.target.closest('.tile'); if (!b || b.children[1]) { tip.hidden = true; return; } if (tip.of !== b || tip.hidden) { tip.of = b; tip.innerHTML = `${esc(b.of.name)}<small>${count(inYear(b.of))}</small>`; tip.hidden = false; } tip.style.transform = `translate(${Math.min(innerWidth - tip.offsetWidth - 8, e.clientX + 14)}px,${Math.max(8, e.clientY - 46)}px)`; }); map.addEventListener('pointerleave', () => { tip.hidden = true; }); addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });
}
// With the arrow keys from one to its neighbor, which is the next in that direction.
map.addEventListener('keydown', e => {
  const go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], from = e.target.closest('.tile'); if (!go || !from) return; e.preventDefault(); const [x, y, w, h] = now.get(from.of), cx = x + w / 2, cy = y + h / 2; let best = null, far = Infinity;
  for (const [a, [u, v, p, q]] of now) { const dx = u + p / 2 - cx, dy = v + q / 2 - cy, on = go[0] ? (go[0] > 0 ? u - x - w : x - u - p) : go[1] > 0 ? v - y - h : y - v - q, off = go[0] ? Math.abs(dy) : Math.abs(dx), miss = go[0] ? Math.max(0, Math.max(y, v) - Math.min(y + h, v + q)) : Math.max(0, Math.max(x, u) - Math.min(x + w, u + p)); if (a === from.of || on < -1) continue; const d = on * 4 + off + miss * 6; if (d < far) { far = d; best = a; } } if (best) { from.tabIndex = -1; best.el.tabIndex = 0; best.el.focus({ preventScroll: true }); }
});

// ── one of them up close ──
const who = Object.assign(document.createElement('section'), { id: 'who', hidden: true }); who.setAttribute('aria-labelledby', 'who-name'); document.body.append(who);
function show(a) {
  const fresh = who.hidden; one?.el.classList.remove('on'); one = a; if (year && !a.by.has(year)) pick(0); a.el.classList.add('on'); a.el.tabIndex = 0; const n = year && a.by.get(year);
  who.innerHTML = `<button type="button" class="x" aria-label="Close"></button><i class="card"></i><div><h2 id="who-name">${esc(a.name)}</h2><p><b>${some(a.n, 'card')}</b>${a.span}${n ? `<br>${count(n)} in ${year}` : ''}</p>${a.card ? `<p>${esc(a.card)}<br>${esc(a.set)}</p>` : ''}<a class="go" href="${esc(a.a.getAttribute('href'))}">Open the binder</a></div>`; colors(who, a); who.hidden = false;
  if (a.src) { const c = $('.card', who); put(c, { src: a.src, at: [0, 0, 1000] }).then(() => { if (isCoarse(c) && c.isConnected && !slowLine()) enlarge(c); }); } play(who, fresh ? [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }] : [{ opacity: .4 }, { opacity: 1 }], { duration: fresh ? 260 : 160, fill: 'none', easing: OUT });
}
function shut() { if (who.hidden) return; who.hidden = true; one?.el.classList.remove('on'); one = null; if (history.state?.open) history.back(); }
// Pressed: the first one has an entry in the history, others take its place.
map.addEventListener('click', e => { const a = e.target.closest('.tile')?.of; if (!a) return; if (a === one) { off(); return; } const at = [{ here: 1, open: 1, year }, '', `#${a.slug}`]; if (history.state?.open) history.replaceState(...at); else { if (who.hidden) history.replaceState({ ...history.state, here: 1, year }, ''); history.pushState(...at); } show(a); if (byKeys(e)) $('.go', who).focus({ preventScroll: true }); });
function off() { const a = one, back = who.contains(document.activeElement); if (history.state?.open) history.back(); else { shut(); keep(); } if (back) a?.el.focus({ preventScroll: true }); }
who.addEventListener('click', e => { if (e.target.closest('.x')) off(); }); addEventListener('keydown', e => { if (e.key === 'Escape' && !who.hidden && !document.querySelector('dialog[open]')) off(); });

// ── A to Z ──
watch($$('#a-z li>a'), (a, on) => { if (!on || a.done) return; a.done = true; const x = named.get(a.getAttribute('href').split('/').pop()), i = $('i', a); colors(i, x); if (x.src) put(i, { src: x.src, at: cover(x.win, i.clientWidth / i.clientHeight || 1.5) }); });
const tabs = $$('.tabs button'), light = k => { for (const b of tabs) b.setAttribute('aria-pressed', b.dataset.view === k); }, list = $('#a-z'); new IntersectionObserver(([e]) => light(e.isIntersecting ? 'az' : 'map'), { rootMargin: '-45% 0px -54% 0px' }).observe(list);
$('.tabs').addEventListener('click', e => { const k = e.target.closest('button')?.dataset.view; if (!k) return; if (!who.hidden) { who.hidden = true; one?.el.classList.remove('on'); one = null; } history.replaceState({ here: 1, year }, '', k === 'az' ? '#a-z' : year ? `#${year}` : location.pathname + location.search); if (k === 'az') list.scrollIntoView({ behavior: 'instant' }); else scrollTo({ top: 0, behavior: 'instant' }); });

// ── what the address says ──
function read(how) {
  let id = ''; try { id = decodeURIComponent(location.hash.slice(1)); } catch {} const a = named.get(id), y = /^\d{4}$/.test(id) && !a ? +id : history.state?.year ?? 0; if (y !== year && !a?.by) pick(y, how === 'first'); else if (a && history.state?.year !== undefined) pick(history.state.year, how === 'first');
  if (a) { if (a !== one) show(a); if (how !== 'back' && !history.state?.open) scrollTo({ top: 0, behavior: 'instant' }); } else if (!who.hidden) { who.hidden = true; one?.el.classList.remove('on'); one = null; }
}
document.fonts?.load('680 20px Anybody').then(() => { for (const a of all) a.words = null; lay(true); }); // names are measured, so once more with the right letters
let t, size = ''; new ResizeObserver(() => { const s = `${map.clientWidth} ${map.clientHeight}`; if (s === size) return; const first = !size; size = s; clearTimeout(t); t = setTimeout(() => lay(true), first ? 0 : 60); }).observe(map); lay(true);
addEventListener('popstate', () => { if (!location.hash.slice(1) || history.state) read('back'); }); addEventListener('hashchange', () => { if (!history.state) read(); });
read(performance.getEntriesByType('navigation')[0]?.type?.match(/reload|back/) ? 'back' : 'first'); window.fits = true;
