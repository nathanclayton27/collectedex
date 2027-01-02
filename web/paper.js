// Paper cards for the pockets that are still empty: what they look like, the panel beside the binder, and the sheets for the printer.
// Loaded when someone chooses Print. While it's open, S.paper answers which pockets hold a paper card (engine.js) and draws them (glass.js, look.js).
import { style } from './get.js';
import { printable } from './inside.js';
import { $, $$, app, clamp, count, dlg, esc, find, limit, picture, S, store } from './app/base.js';
import { byId, owned, titleOf } from './app/data.js';
import { Glass } from './app/glass.js';
import { only } from './app/look.js';
import { CARD, sheets } from './sheets.js';

const LOOKS = { color: 'Color', gray: 'Grayscale', faded: 'Faded', number: 'Big number', text: 'Text only' }, KEEP = { place: 'In place', close: 'No gaps', all: 'All cards' }, SIZES = { letter: 'Letter', a4: 'A4', tabloid: '11 × 17', a3: 'A3' };
const MOST = 60, [W, H] = CARD, FACE = "Anybody,'Arial Black',sans-serif", TEXT = "'Hanken Grotesk',Arial,sans-serif";
const saved = store.get('paper', {}), one = (o, k, d) => Object.hasOwn(o, k) ? k : d;
const set = { look: one(LOOKS, saved.look, 'color'), keep: one(KEEP, saved.keep, 'place'), paper: one(SIZES, saved.paper, /^en$|-(US|CA|MX|PH|CO|CL|VE)$/i.test(navigator.language) ? 'letter' : 'a4'), list: saved.list === true };
let panel = null, api = null, from = 0, run = 0; // from: the first sheet of the next print, when there are more than a printer window can take. run: counts up, so what's still loading for the last one stops

let css; export const ready = () => css ??= style(new URL('./paper.css', import.meta.url)).catch(e => { css = null; throw e; });

// ── where a card is ── page and pocket, counted from 0.
const spots = new WeakMap();
function spotOf(c) { const list = api.pages(); let m = spots.get(list); if (!m) spots.set(list, m = new Map(list.flatMap((p, page) => p.map((c, at) => [c, { page, at }])))); return m.get(c); }

// ── one paper card, in millimeters ── A list of boxes and texts, drawn on a canvas for the binder and as an SVG for the printer.
const ruler = document.createElement('canvas').getContext('2d');
const wide = (t, size, weight, face) => { ruler.font = `${weight} 100px ${face}`; return ruler.measureText(t).width * size / 100; };
function short(t, size, weight, face, room) { if (wide(t, size, weight, face) <= room) return t; let a = 0, b = t.length; while (b - a > 1) { const m = a + b >> 1; if (wide(t.slice(0, m) + '…', size, weight, face) <= room) a = m; else b = m; } return t.slice(0, a).trimEnd() + '…'; }
// Versions differ at their end ("Cinderace stamp no. 3"), so what's too long for one line takes two, and what's still too long loses its middle.
function lines(t, size, weight, face, room) {
  if (wide(t, size, weight, face) <= room) return [t]; const words = t.split(' '); let i = words.length - 1; while (i > 1 && wide(words.slice(0, i).join(' '), size, weight, face) > room) i--;
  let two = words.slice(i).join(' ').replace(/^· /, ''); for (let n = two.length - 15; n > 3 && wide(two, size, weight, face) > room; n--) two = words.slice(i).join(' ').slice(0, n).trimEnd() + '…' + words.slice(i).join(' ').slice(-14).trimStart();
  return [short(words.slice(0, i).join(' ').replace(/ ·$/, ''), size, weight, face, room), short(two, size, weight, face, room)];
}
function parts(c, look, { page, at }) {
  const out = [], box = (x, y, w, h, o) => out.push({ x, y, w, h, r: 0, fill: '#fff', ...o }), text = (t, x, y, size, weight, face, room, o) => { if (t) out.push({ t: short(t, size, weight, face, room), x, y, size, weight, face, fill: '#000', ...o }); };
  const no = c.no.split('/')[0], name = c.name, fit = (t, most, least, weight, room) => Math.max(least, Math.min(most, most * .997 * room / wide(t || ' ', most, weight, FACE)));
  // A name in one line, or in the two that come out most alike when it would get small. y: where its one line stands.
  const title = (x, y, most, least, room) => { const w = name.split(' '), s = fit(name, most, least, 650, room), two = s >= most * .74 || w.length < 2 ? [name] : w.slice(1).map((_, i) => [w.slice(0, i + 1).join(' '), w.slice(i + 1).join(' ')]).sort((a, b) => Math.max(...a.map(t => wide(t, 1, 650, FACE))) - Math.max(...b.map(t => wide(t, 1, 650, FACE))))[0], z = two[1] ? Math.min(...two.map(t => fit(t, most * .86, least * .5, 650, room))) : s; two.forEach((t, i) => text(t, x, y(z, two.length) + z * 1.16 * i, z, 650, FACE, room)); };
  const foot = (x, y, room) => { const t = [c.set, no].filter(Boolean).join(' '); text(t, x, y + 3.85, Math.max(1.7, Math.min(2.75, 2.75 * room / wide(t, 2.75, 700, TEXT) * .995)), 700, TEXT, room); text(`Placeholder, page ${page + 1}, pocket ${at + 1}`, x, y + 6.65, 2.15, 400, TEXT, room); };
  // The version, white on black. bottom: its lower edge; right: its right edge instead of its left one.
  const tag = (x, bottom, right) => { if (!S.prints || !c.variant) return; const l2 = lines(c.variant, 2.9, 700, TEXT, 52), w = Math.max(...l2.map(t => wide(t, 2.9, 700, TEXT))) + 4, h = 5.3 + 3.6 * (l2.length - 1), l = right ? x - w : x; box(l, bottom - h, w, h, { r: 1, fill: '#000' }); l2.forEach((t, i) => text(t, l + 2, bottom - 1.75 - 3.6 * (l2.length - 1 - i), 2.9, 700, TEXT, 60, { fill: '#fff' })); };
  if (look === 'color' || look === 'gray') { box(0, 79.2, W, 8.8); box(0, 79.2, W, .25, { fill: '#000' }); foot(2.6, 79.6, 57.8); tag(2.6, 76.8); }
  if (look === 'faded') { out.push({ dash: true, x: 1.6, y: 1.6, w: W - 3.2, h: H - 3.2, r: 2.6 }); box(3.4, 75.7, W - 6.8, 8.9, { r: 1.4 }); foot(6, 76.1, 51); tag(3.4, 74); }
  if (look === 'number') { const n = no || name, s = fit(n, 17, 5, 750, 56.2); text(n, 3.4, 54.4 + s * .74, s, 750, FACE, 57); if (no) title(3.4, (z, n) => n > 1 ? 76.3 - z * 1.16 : 73.4, 4, 2.9, 56.2); foot(3.4, 79.6, 56.2); tag(59.6, 49.3, true); }
  if (look === 'text') { const n = fit(no, 22, 6, 750, 55); title(4, z => 5 + z * .82, 6.2, 3.4, 55); text(no, 4, 27 + n * .74, n, 750, FACE, 56); box(4, 79.2, 55, .25, { fill: '#000' }); foot(4, 79.6, 55); tag(4, 75); }
  return out;
}
// The card's picture the way this look has it: gray, pale, or only its upper part.
function photo(img, look, w) {
  const h = Math.round(w * H / W), cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: look === 'gray' || look === 'number' }); cv.width = w; cv.height = look === 'number' ? Math.round(h * .58) : h;
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); if (look === 'faded') x.globalAlpha = .42; x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
  if (look === 'gray' || look === 'number') { const d = x.getImageData(0, 0, w, cv.height), p = d.data; for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = ((p[i] * .299 + p[i + 1] * .587 + p[i + 2] * .114 - 128) * .92 + 128) * 1.12; x.putImageData(d, 0, 0); }
  return cv;
}
// Draws a card on a canvas, k pixels to the millimeter. img: its picture, or null: then it's only text.
function paint(x, c, look, spot, img, k, left = 0, top = 0) {
  x.save(); x.translate(left, top); x.fillStyle = '#fff'; x.fillRect(0, 0, W * k, H * k); // fonts at the size they're drawn in: tiny ones scaled up come out too wide
  if (img && look !== 'text') x.drawImage(photo(img, look, Math.max(24, Math.round(W * k))), 0, 0, W * k, (look === 'number' ? H * .58 : H) * k);
  for (const p of parts(c, img ? look : 'text', spot)) {
    if (p.t) { x.font = `${p.weight} ${p.size * k}px ${p.face}`; x.fillStyle = p.fill; x.fillText(p.t, p.x * k, p.y * k); continue; }
    x.beginPath(); const [l, t, w, h, r] = [p.x, p.y, p.w, p.h, p.r].map(v => v * k); if (x.roundRect) x.roundRect(l, t, w, h, r); else x.rect(l, t, w, h);
    if (p.dash) { x.setLineDash([1.7 * k, 1.2 * k]); x.lineWidth = .55 * k; x.strokeStyle = '#000'; x.stroke(); } else { x.fillStyle = p.fill; x.fill(); }
  }
  x.restore();
}
// The same as an SVG over the picture, so the texts are sharp on any printer.
const svg = list => `<svg viewBox="0 0 ${W} ${H}">${list.map(p => p.t ? `<text x="${p.x.toFixed(2)}" y="${p.y.toFixed(2)}" font-size="${p.size.toFixed(2)}" font-weight="${p.weight}" font-family="${p.face}" fill="${p.fill}">${esc(p.t)}</text>` : `<rect x="${p.x.toFixed(2)}" y="${p.y}" width="${p.w.toFixed(2)}" height="${p.h}" rx="${p.r}" ${p.dash ? 'fill="none" stroke="#000" stroke-width=".55" stroke-dasharray="1.7 1.2"' : `fill="${p.fill}"`}/>`).join('')}</svg>`;
const urlOf = async (cv, type) => { const b = await new Promise(r => cv.toBlob(r, type, .9)); cv.width = cv.height = 0; return URL.createObjectURL(b); }; // phones count canvases until they're empty
const fonts = (most = 1500) => Promise.race([Promise.all([`750 20px ${FACE}`, `650 20px ${FACE}`, `400 20px ${TEXT}`, `700 20px ${TEXT}`].map(f => document.fonts.load(f))).catch(() => {}), limit(most)]);

// ── in the binder ── A paper card's key says how it's drawn; its picture is made once and kept for a while.
const made = new Map(), later = f => setTimeout(f, 5000); // pictures on their way out of the page may still need their address
function drop(all) { for (const [k, p] of made) { if (!all && made.size <= 90) break; made.delete(k); p.then(i => i && later(() => URL.revokeObjectURL(i.src))); } }
const S_PAPER = {
  keyOf(c) { if (!c || set.keep !== 'all' && owned(c)) return null; const s = spotOf(c); return s ? `paper:${set.look}:${+S.prints}:${s.page}:${s.at}:${c.id}` : null; },
  picture(key) {
    let p = made.get(key); if (p) { made.delete(key); made.set(key, p); return p; }
    const [, look, , page, at, id] = key.split(':'), c = byId.get(id);
    p = (async () => { const [img] = await Promise.all([look !== 'text' && c.img ? picture(c.img) : null, fonts()]), cv = document.createElement('canvas'), k = 8; cv.width = W * k; cv.height = H * k; paint(cv.getContext('2d'), c, look, { page: +page, at: +at }, img, k); const i = new Image(); i.src = await urlOf(cv, 'image/jpeg'); await i.decode(); return i; })().catch(e => { console.warn('Paper card:', e?.message ?? e); made.delete(key); return null; });
    made.set(key, p); drop(); return p;
  },
  // Gives the paper pockets in el their pictures.
  fill(el) { for (const p of $$('.pocket.paper', el)) { const key = p.dataset.paper; this.picture(key).then(i => { const img = $('img', p); if (i && img && p.dataset.paper === key) img.src = i.src; }); } },
  // A card was marked, or the pages were cut anew: the panel counts again, and a page with the wrong kind of pocket is drawn again.
  refresh() {
    drawPanel(); clearTimeout(this.t);
    if (S.b.filter.own !== 'no' && $$('.book .spread .pocket[data-card]', app).some(p => (this.keyOf(byId.get(p.dataset.card)) ?? '') !== (p.dataset.paper ?? ''))) this.t = setTimeout(function again() { if (S.paper) if (S.busy || dlg.open) S_PAPER.t = setTimeout(again, 120); else api.redraw(); }, 350);
  },
};

// ── the panel ──
const cross = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
const arrow = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d < 0 ? 'M14 6l-6 6 6 6' : 'M10 6l6 6-6 6'}"/></svg>`;
const row = (k, list, label) => `<div class="views" role="group" aria-label="${label}">${Object.entries(list).map(([v, t]) => `<button type="button" data-set="${k}" data-value="${v}">${t}</button>`).join('')}</div>`;
export function open(lent) {
  api = lent; S.paper = S_PAPER; from = 0;
  panel = document.createElement('section'); panel.id = 'paper'; panel.setAttribute('aria-label', 'Print paper cards');
  panel.innerHTML = `<header><button type="button" class="shut" data-paper aria-label="Close">${cross}</button><h2>Print paper cards</h2></header>${S.b.byNumber && !S.b.only && !S.b.soon && S.b.every.length > 1 ? `<p class="other"><a href="checklist/${esc(S.b.slug)}">Print a checklist of the whole set</a></p>` : ''}
    <div class="which"><b>Cards</b>${row('keep', KEEP, 'Cards')}<p class="tip"></p></div>
    <div class="looks"><b>Look</b><div role="group" aria-label="Look">${Object.entries(LOOKS).map(([v, t]) => `<button type="button" data-set="look" data-value="${v}"><canvas aria-hidden="true"></canvas>${t}</button>`).join('')}</div></div>
    <div class="more-set"><label class="pick"><span class="sr">Paper</span><select data-size-of>${Object.entries(SIZES).map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label><button type="button" class="tick-it" role="checkbox" data-list><i></i>Checklist</button></div>
    <div class="strip" aria-hidden="true"><b></b><div></div></div>
    <div class="part" hidden><button type="button" data-part="-1" aria-label="The sheets before">${arrow(-1)}</button><span></span><button type="button" data-part="1" aria-label="The next sheets">${arrow(1)}</button></div>
    <button type="button" class="go-print" data-go-print></button><p class="hint">In your printer’s window: scale 100%, no margins.<span> The line under the cards is then exactly 63 mm long.</span></p><p class="sr" role="status"></p>`;
  document.body.append(panel); $('select', panel).value = set.paper; drawPanel(true);
  // A turned tablet: the small pictures are drawn again at their new size.
  let w = panel.clientWidth, t; (sizes = new ResizeObserver(() => { if (!panel || panel.clientWidth === w) return; w = panel.clientWidth; clearTimeout(t); t = setTimeout(() => panel && sketch(plan()), 200); })).observe(panel);
}
export function close() { run++; S.paper = null; clearTimeout(S_PAPER.t); sizes?.disconnect(); panel?.remove(); panel = null; clear(); drop(true); }

const every = () => (S.b.whole ?? S.b.cards), plan = () => sheets(api.pages(), { cols: S.cols, rows: S.rows, paper: set.paper, keep: set.keep, has: owned });
const LINE = 6.9, linesOn = r => Math.floor((r.h - 40) / LINE), lists = r => set.list ? Math.ceil(S.b.cards.length / linesOn(r)) : 0, many = n => `${count(n)} sheet${n === 1 ? '' : 's'}`;
const TIPS = { place: n => n ? 'Cards you own leave a blank spot, so the rest lines up with your pages.' : 'Every card is where it goes in your binder.', close: () => 'Only what’s missing, with no blank spots.', all: () => 'Also the cards you own.' };
let sketched = '', sizes = null, lost = 0; // lost: pictures that didn't come for the print that was asked for
function drawPanel(first) {
  if (!panel) return; const r = plan(), all = r.sheets.length + (r.sheets.length ? lists(r) : 0), mine = every().filter(owned).length, now = JSON.stringify([set, S.cols, S.rows, S.prints, S.b.key, S.b.filter, r.sheets.length, mine, S.b.cards.length]), other = first || now !== sketched; if (other) { sketched = now; lost = 0; stop(); } if (from >= r.sheets.length) from = 0;
  for (const b of $$('[data-set]', panel)) b.setAttribute('aria-pressed', set[b.dataset.set] === b.dataset.value);
  $('[data-list]', panel).setAttribute('aria-checked', set.list); $('.tip', panel).textContent = r.how === 'order' && set.keep !== 'close' && r.sheets.length ? `${S.cols} across is wider than the paper, so the cards print in order. Each one says where it goes.` : !all ? 'You own every card shown here. Choose “All cards” to print them too.' : TIPS[set.keep](mine);
  const go = $('.go-print', panel), part = r.sheets.length > MOST; go.disabled = !all; if (!go.dataset.busy) go.textContent = !all ? 'Nothing to print' : lost ? 'Print anyway' : part ? `Print sheets ${from + 1} to ${from + MOST >= r.sheets.length ? all : from + MOST} of ${count(all)}` : `Print ${many(all)}`;
  $('.strip b', panel).textContent = all ? many(all) : ''; const row = $('.part', panel); row.hidden = !part; if (part) { $('span', row).textContent = `Part ${from / MOST + 1} of ${Math.ceil(r.sheets.length / MOST)}`; $('[data-part="-1"]', row).disabled = !from; $('[data-part="1"]', row).disabled = from + MOST >= r.sheets.length; }
  const says = `${all ? many(all) : 'Nothing to print'}. ${$('.tip', panel).textContent}`; if ($('[role=status]', panel).textContent !== says && !go.dataset.busy) $('[role=status]', panel).textContent = says;
  if (other) sketch(r);
}
// The five looks on a card of this binder, and the first sheets as they come out of the printer.
async function sketch(r) {
  const mine = ++sketch.n, sample = S.b.cards.find(c => c.img && !owned(c)) ?? S.b.cards.find(c => c.img), dpr = Math.min(2, devicePixelRatio || 1), strip = $('.strip div', panel); strip.replaceChildren(); if (!sample) return;
  const img = await picture(sample.img); await fonts(); if (mine !== sketch.n || !panel) return;
  for (const b of $$('[data-set=look]', panel)) { const cv = $('canvas', b), k = (cv.clientWidth || 52) * dpr / W; cv.width = Math.round(W * k); cv.height = Math.round(H * k); paint(cv.getContext('2d'), sample, b.dataset.value, spotOf(sample) ?? { page: 0, at: 0 }, img, k); }
  if (!strip.offsetParent) return; // phones have no room for them
  const room = strip.clientWidth, w = Math.min(60 * r.w / 215.9, (room - 32) / 4.4), k = w * dpr / r.w, jobs = [];
  for (const s of r.sheets.slice(0, Math.floor((room + 8) / (w + 8)))) {
    const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = Math.round(r.w * k); cv.height = Math.round(r.h * k); cv.style.width = w + 'px'; x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); strip.append(cv);
    for (const q of s.cells) { if (q.blank) { x.strokeStyle = '#0003'; x.setLineDash([2, 2]); x.strokeRect(q.x * k, q.y * k, W * k, H * k); } else { x.fillStyle = '#d8dbe2'; x.fillRect(q.x * k, q.y * k, W * k, H * k); jobs.push([x, q]); } }
  }
  await each(jobs, 4, async ([x, q]) => { if (mine !== sketch.n) return; const i = set.look === 'text' || !q.card.img ? null : await picture(q.card.img); if (mine === sketch.n) paint(x, q.card, set.look, q, i, k, q.x * k, q.y * k); });
}
sketch.n = 0;
async function each(list, n, f) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) await f(list[i++]); })); }

document.addEventListener('click', e => {
  if (!panel?.contains(e.target)) return; const at = q => e.target.closest(q), s = at('[data-set]');
  if (at('[data-go-print]')) return void printable(() => go()).then(ok => ok && go()).catch(x => { console.error(x); stop(); done(); api.say('The sheets couldn’t be made. Please try again.'); });
  const p = at('[data-part]'); if (p) { from = Math.max(0, from + MOST * p.dataset.part); lost = 0; stop(); drawPanel(); return; }
  if (s && set[s.dataset.set] !== s.dataset.value) { set[s.dataset.set] = s.dataset.value; if (s.dataset.set === 'look') relook(); changed(); } else if (at('[data-list]')) { set.list = !set.list; changed(); }
});
document.addEventListener('change', e => { if (panel && e.target.matches('#paper [data-size-of]')) { set.paper = e.target.value; changed(); } });
function changed() { store.set('paper', set); from = 0; run++; done(); clear(); S_PAPER.refresh(); }
// Another look: the pockets keep their place and only change their picture.
function relook() { for (const p of $$('.book .pocket.paper', app)) p.dataset.paper = S_PAPER.keyOf(byId.get(p.dataset.card)) ?? p.dataset.paper; S_PAPER.fill(app); Glass.relook(); }

// ── for the printer ──
let urls = [];
function clear() { $('#sheets')?.remove(); $('#sheet-size')?.remove(); document.body.classList.remove('sheeted'); for (const u of urls) URL.revokeObjectURL(u); urls = []; }
// What's on its way to the printer or lies ready for it doesn't fit anymore.
function stop() { run++; clear(); const b = $('.go-print', panel); if (b) delete b.dataset.busy; }
const done = () => { const b = $('.go-print', panel ?? document); if (b) { delete b.dataset.busy; drawPanel(); } };
const at = (x, y) => `left:${x.toFixed(2)}mm;top:${y.toFixed(2)}mm`;
async function go() {
  const button = $('.go-print', panel); if (button.dataset.busy) return; clear(); const mine = ++run, r = plan(), list = r.sheets.slice(from, from + MOST), look = set.look, last = from + MOST >= r.sheets.length, cells = list.flatMap(s => s.cells).filter(q => !q.blank), own = urls, pics = new Map();
  button.dataset.busy = '1'; let n = 0; const tellHow = () => { button.textContent = `Getting pictures: ${n} of ${cells.length}`; }; if (look !== 'text') { tellHow(); $('[role=status]', panel).textContent = 'Getting the pictures.'; } const anyway = lost > 0; let away = 0;
  await fonts(8000);
  if (look !== 'text') await each(cells, 6, async q => {
    if (mine !== run) return; const c = q.card, img = c.img && ((c.big && await find(c.big)) ?? await picture(c.img));
    if (img && mine === run) { const u = await urlOf(photo(img, look, clamp(img.naturalWidth, 240, 744)), 'image/jpeg'); if (mine !== run) { URL.revokeObjectURL(u); return; } own.push(u); pics.set(c, u); } else if (c.img && !img) away++; n++; if (mine === run) tellHow(); });
  if (mine !== run) return;
  // Without their picture they'd be text cards: that's said before any paper is used.
  if (away && !anyway) { clear(); lost = away; done(); api.say(`${count(away)} picture${away > 1 ? 's' : ''} didn’t load. ${away > 1 ? 'Those cards' : 'That card'} would print as text only.`); return; }
  lost = 0; button.textContent = 'One moment…';
  const card = q => { const u = pics.get(q.card); return `<div class="pc" style="${at(q.x, q.y)}">${u ? `<img src="${u}" alt=""${look === 'number' ? ' class="part"' : ''}>` : ''}${svg(parts(q.card, u ? look : 'text', q))}</div>`; };
  const tag = t => t.row === undefined ? `<b style="${at(t.x, t.y - 3.6)}">Page ${t.page + 1}</b>` : `<b class="turned" style="${at(t.x - 4.6, t.y)}">Page ${t.page + 1}, row ${t.row + 1}</b>`;
  const el = document.createElement('div'); el.id = 'sheets'; el.setAttribute('aria-hidden', 'true'); const size = `width:${r.w}mm;height:${(r.h - .2).toFixed(1)}mm`; // a hair less than the paper, or some printers add an empty sheet
  el.innerHTML = list.map(s => `<div class="sheet" style="${size}">${s.cells.map(q => q.blank ? `<i class="gone" style="${at(q.x, q.y)}"></i>` : card(q)).join('')}${s.tags.map(tag).join('')}<i class="rule" style="${at(s.foot[0], s.foot[1] + 1.2)}"></i><span class="rule-says" style="${at(s.foot[0] + W + 1.5, s.foot[1] + .7)}">63 mm, one card wide</span></div>`).join('') + (set.list && last ? checklist(r, size) : '');
  const page = document.createElement('style'); page.id = 'sheet-size'; page.textContent = `@page{size:${r.w}mm ${r.h}mm;margin:0}`; document.body.append(page); document.body.append(el); document.body.classList.add('sheeted');
  await Promise.all($$('img', el).map(i => i.decode().catch(() => {}))); if (mine !== run) return;
  const title = document.title; document.title = `${titleOf(S.b)} paper cards`; addEventListener('afterprint', () => { document.title = title; }, { once: true });
  // The sheets stay until something changes: phones read them only after print() has come back.
  from = last ? 0 : from + MOST; done(); await limit(60); print();
}
function checklist(r, size) {
  const n = linesOn(r), l = S.b.cards, have = every().filter(owned).length, pages = Math.ceil(l.length / n);
  return Array.from({ length: pages }, (_, p) => `<div class="sheet check" style="${size}"><h3>${esc(titleOf(S.b))}${only(S.b) ? `, ${esc(only(S.b))}` : ''}<span>${count(have)} of ${count(every().length)} owned${pages > 1 ? `, list ${p + 1} of ${pages}` : ''}</span></h3>${l.slice(p * n, p * n + n).map(c => { const s = spotOf(c); return `<p class="${owned(c) ? 'got' : ''}"><i></i><b>${esc(c.no.split('/')[0])}</b><span>${esc(c.name)}</span><span>${esc(c.set)}</span><span>${esc(S.prints ? c.variant : '')}</span><span>Page ${s.page + 1}, pocket ${s.at + 1}</span></p>`; }).join('')}</div>`).join('');
}
