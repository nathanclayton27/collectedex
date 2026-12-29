// A picture of the open page to post: drawn in the browser from the cards' own pictures, and the panel to choose how it looks and to share, copy or save it.
// Loaded when someone chooses Picture. While it's open, engine.js says when the page behind it has changed (S.poster.refresh).
import { $, $$, app, count, find, limit, picture, S, store } from './app/base.js';
import { owned, titleOf } from './app/data.js';
import { beams, borderless, only, soften } from './app/look.js';
import { address, AT, halves, shape, SPINE } from './app/rings.js';
import { badgePicture, symbolsOf } from './app/symbols.js';
import { have } from './pages.js';
import { BETWEEN, fileName, pagesSaid, plan, progress, SHAPES } from './posterplan.js';

const FORMS = { post: 'Post', story: 'Story', wide: 'Wide' }, BACKS = { art: 'Art', colors: 'Colors', dark: 'Dark' }, LACK = { line: 'Outlined', faded: 'Faded', none: 'Hidden' }, SHARP = 2; // pixels to each unit of the plan
const FACE = "Anybody,'Arial Black',sans-serif", TEXT = "'Hanken Grotesk',Arial,sans-serif";
const saved = store.get('poster', {}), one = (o, k, d) => Object.hasOwn(o, k) ? k : d;
const set = { shape: one(FORMS, saved.shape, 'post'), back: one(BACKS, saved.back, 'art'), lack: one(LACK, saved.lack, 'line') };

let css; export const ready = () => css ??= new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./poster.css', import.meta.url).href; l.onload = ok; l.onerror = () => { l.remove(); no(Error('poster.css')); }; document.head.append(l); }).catch(e => { css = null; throw e; });
// Where the panel lies over the whole binder (poster.css); elsewhere it stands beside it.
const beside = matchMedia('(min-width:860px) and (min-height:521px),(orientation:landscape) and (min-width:640px) and (min-height:521px)');
export const covers = () => !beside.matches;

// ── drawing ──
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) }), fine = x => { x.imageSmoothingQuality = 'high'; return x; };
const box = (x, l, t, w, h, r) => { x.beginPath(); if (x.roundRect) x.roundRect(l, t, w, h, r); else x.rect(l, t, w, h); };
const white = a => `rgb(255 255 255/${a})`, night = a => `rgb(9 11 15/${a})`;
const fonts = text => Promise.race([Promise.all([`650 40px ${FACE}`, `600 40px ${TEXT}`, `500 40px ${TEXT}`].map(f => document.fonts.load(f, text))).catch(() => {}), limit(2500)]);
// The display face has a width axis; on a canvas it has these steps.
const WIDTHS = [['ultra-condensed', 50], ['extra-condensed', 62.5], ['condensed', 75], ['semi-condensed', 87.5], ['normal', 100], ['semi-expanded', 112.5], ['expanded', 125], ['extra-expanded', 150]];
const ruler = canvas(1, 1).getContext('2d'), nameFont = (size, k) => `650 ${WIDTHS[k][0]} ${size}px ${FACE}`;
// The name on as many lines, and as wide or narrow, as make it largest (like the title page, look.js). → { lines, ink: how far each one reaches to the left of its start, wide: how wide each one is, size, at, pull, width, up, h }
function fitName(text, room, high, line) {
  const words = text.split(' '); let best;
  for (let n = 1; n <= Math.min(4, words.length); n++) {
    const lines = Array.from({ length: n }, () => ''), each = text.length / n; let k = 0;
    for (const w of words) { if (lines[k] && k < n - 1 && lines[k].length + w.length / 2 > each) k++; lines[k] = lines[k] ? `${lines[k]} ${w}` : w; }
    if (!lines.every(Boolean)) continue;
    WIDTHS.forEach(([, axis], at) => {
      ruler.font = nameFont(100, at); const m = lines.map(l => ruler.measureText(l)), em = Math.max(...m.map(r => r.actualBoundingBoxLeft + r.actualBoundingBoxRight)) / 100, up = m[0].actualBoundingBoxAscent / 100, tall = up + (n - 1) + Math.max(0, m[n - 1].actualBoundingBoxDescent) / 100;
      const size = Math.min(room / em, high / tall, line / .74), worth = Math.sqrt(size) * (.4 + Math.min(100, axis) / 167) * (n === 1 ? 1.12 : 1) * (size * em > room * .99 ? 1.12 : 1) + axis / 1e3; // narrow letters count as smaller ones; a line as wide as the page looks best
      const fill = room / (em * size), pull = fill < 1.09 ? fill : 1, k = size * pull / 100; // a hair wider if that takes it to the edge
      if (!best || worth > best.worth) best = { lines, ink: m.map(r => r.actualBoundingBoxLeft * k), wide: m.map(r => (r.actualBoundingBoxLeft + r.actualBoundingBoxRight) * k), size, at, pull, worth, width: em * 100 * k, up: up * size, h: tall * size };
    });
  }
  return best;
}
const isLong = title => title.length > 24;
// The colors of the names on the site, from the lower left to the upper right.
const FOIL = [[0, '#ffb3d6'], [.2, '#ffe58f'], [.42, '#fff'], [.6, '#fff'], [.8, '#93eeff'], [1, '#bfa6ff']];
function foil(x, l, t, w, h) { const g = x.createLinearGradient(l, t + h, l + w, t + h - Math.min(w * .2, h * 2)); for (const [p, c] of FOIL) g.addColorStop(p, c); return g; }
let noise; // so the soft colors behind the page don't show steps
function grain(x, w, h) {
  if (!noise) { noise = canvas(256, 256); const g = noise.getContext('2d'), d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { d.data.fill(Math.random() < .5 ? 0 : 255, i, i + 3); d.data[i + 3] = Math.random() * 12; } g.putImageData(d, 0, 0); }
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = x.createPattern(noise, 'repeat'); x.fillRect(0, 0, w, h); x.restore();
}
function cover(x, img, w, h, fy = .5) { const k = Math.max(w / img.width, h / img.height); x.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) * fy, img.width * k, img.height * k); }
// Enlarged in steps, so no squares show.
function large(img, to) { while (img.width * 2 < to) { const c = canvas(img.width * 2, img.height * 2); fine(c.getContext('2d')).drawImage(img, 0, 0, c.width, c.height); img = c; } return img; }
// The colors of the page's cards, about where the cards are: a few pixels of each picture, made vivid and equally bright.
function tones(list, ratio) {
  const cols = Math.max(1, Math.round(Math.sqrt(list.length * ratio))), rows = Math.ceil(list.length / cols), c = canvas(cols * 2, rows * 2), g = fine(c.getContext('2d', { willReadFrequently: true }));
  for (let k = 0; k < cols * rows; k++) { const i = list[k % list.length], s = canvas(16, 16), m = canvas(4, 4); fine(s.getContext('2d')).drawImage(i, i.naturalWidth * .12, i.naturalHeight * .12, i.naturalWidth * .76, i.naturalHeight * .4, 0, 0, 16, 16); fine(m.getContext('2d')).drawImage(s, 0, 0, 4, 4); g.drawImage(m, k % cols * 2, Math.floor(k / cols) * 2, 2, 2); }
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const l = p[i] * .299 + p[i + 1] * .587 + p[i + 2] * .114, more = Math.min(4, 150 / Math.max(20, Math.max(p[i], p[i + 1], p[i + 2]) - Math.min(p[i], p[i + 1], p[i + 2]))); for (let k = 0; k < 3; k++) p[i + k] = Math.max(6, 82 + (p[i + k] - l) * more); }
  g.putImageData(d, 0, 0); return c;
}
// light: { img, full }, the card whose art is behind everything. all: the pictures of all cards. at: where the light comes from.
function backdrop(x, w, h, back, light, all, at = [w / 2, h * .36]) {
  let lamp = 'rgb(170 190 255)'; x.fillStyle = night(1); x.fillRect(0, 0, w, h); x.save(); fine(x);
  if (back === 'art' && light) { const s = soften(light.img, light.full), big = large(s, 900), y = light.full ? .3 : .5; lamp = s.lamp ?? lamp; cover(x, big, w, h, y); x.globalCompositeOperation = 'screen'; x.globalAlpha = .55; cover(x, big, w, h, y); }
  if (back === 'colors' && all.length) { lamp = 'rgb(255 255 255)'; cover(x, large(tones(all, w / h), 900), w, h); }
  x.restore(); x.save(); x.globalCompositeOperation = 'screen'; const [cx, cy] = at, d = Math.max(w, h) * 1.5;
  x.globalAlpha = .34; x.drawImage(beams, cx - d / 2, cy - d / 2, d, d); x.globalAlpha = back === 'colors' ? .3 : .5;
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, d * .42); g.addColorStop(0, lamp); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore();
  const v = x.createLinearGradient(0, 0, 0, h); for (const [p, a] of [[0, .42], [.3, 0], [.6, .1], [1, .7]]) v.addColorStop(p, night(a)); x.fillStyle = v; x.fillRect(0, 0, w, h);
}
// The rings' measures for a page of this size, and how much larger than on the site they're drawn.
function metal(s) { const f = s.w * BETWEEN / 2 / SPINE; return { f, ...shape(s.w / f, s.h / f, true) }; }
// A clear sheet's shadow, far below it.
function fall(x, s, k) {
  x.save(); x.beginPath(); x.rect(-999, -999, 9999, 9999); x.roundRect?.(s.x, s.y, s.w, s.h, 14); x.clip('evenodd'); x.shadowColor = 'rgb(0 0 0/.6)'; x.shadowBlur = 70 * k; x.shadowOffsetY = 26 * k; x.fillStyle = '#000'; box(x, s.x + 4, s.y + 4, s.w - 8, s.h - 8, 14); x.fill(); x.restore();
}
// The sheet: a lit edge, and holes one sees through.
function sheet(x, s) {
  const { f, m, hole } = metal(s), at = s.ring === 'left' ? s.x + m * f : s.x + s.w - m * f, r = hole * f / 2, holes = AT.map(q => s.y + s.h * (.5 - q));
  const g = x.createLinearGradient(s.x, s.y, s.x + s.w, s.y + s.h * .4); for (const [p, a] of [[0, .22], [.3, .08], [.62, .13], [1, .06]]) g.addColorStop(p, white(a)); x.fillStyle = g; box(x, s.x, s.y, s.w, s.h, 14); for (const y of holes) { x.moveTo(at + r, y); x.arc(at, y, r, 0, 7); } x.fill('evenodd'); x.lineWidth = 1.5; x.strokeStyle = white(.4); box(x, s.x, s.y, s.w, s.h, 14); x.stroke();
  x.lineWidth = Math.max(.8, r * .14); x.strokeStyle = white(.45); for (const y of holes) { x.beginPath(); x.arc(at, y, r, 0, 7); x.stroke(); }
}
// One half of the rings, over the middle between two pages.
function ring(x, img, a, b) { const { f, side, rise } = metal(a); x.drawImage(img, (a.x + a.w + b.x) / 2 - side * f, a.y - rise * f, side * 2 * f, a.h + rise * 2 * f); }
// Words on as many lines as they need, in the middle of a card without a picture.
function wrapped(x, text, room) { const out = ['']; for (const w of text.split(' ')) { const t = out.at(-1) ? `${out.at(-1)} ${w}` : w; if (out.at(-1) && x.measureText(t).width > room) out.push(w); else out[out.length - 1] = t; } return out; }
function nameless(x, c, l, t, w, h, r) {
  x.save(); x.fillStyle = night(.72); box(x, l, t, w, h, r); x.fill(); x.lineWidth = 1.4; x.strokeStyle = white(.4); x.stroke(); x.fillStyle = '#fff'; x.textAlign = 'center'; const s = w * .105, rows = []; x.font = `600 ${s}px ${TEXT}`; for (const v of wrapped(x, c.name, w * .84)) rows.push([v, 600]); x.font = `500 ${s * .86}px ${TEXT}`; for (const v of [...wrapped(x, c.set, w * .84), c.no]) if (v) rows.push([v, 500]);
  rows.forEach(([v, weight], i) => { x.font = `${weight} ${weight === 600 ? s : s * .86}px ${TEXT}`; x.fillText(v, l + w / 2, t + h / 2 + (i - (rows.length - 1) / 2) * s * 1.3 + s * .35, w * .9); }); x.restore();
}
// rings: the pictures of what lies under the pages and over them. o: { shape, back, lack, cols, rows, pages: lists of cards, pics: card → picture, marks: whether missing cards are marked, light, title, more, said, part, site, crest }
export function draw(cv, o) {
  let name; const p = plan({ shape: o.shape, cols: o.cols, rows: o.rows, pages: o.pages.length, name: (...room) => (name = fitName(o.title, ...room)).h, long: isLong(o.title), more: !!o.more, bar: o.part !== null }), k = SHARP, [w, h] = p.card, r = w * .046, all = o.pages.flat().map(c => o.pics.get(c)).filter(Boolean);
  if (cv.width !== p.w * k || cv.height !== p.h * k) { cv.width = p.w * k; cv.height = p.h * k; } const x = fine(cv.getContext('2d', { alpha: false })); x.setTransform(k, 0, 0, k, 0, 0); x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  const first = p.sheets[0], last = p.sheets.at(-1); backdrop(x, p.w, p.h, o.back, o.light, all, [(first.x + last.x + last.w) / 2, first.y + (last.y + last.h - first.y) * .3]); grain(x, cv.width, cv.height);
  for (const s of p.sheets) fall(x, s, k); const joined = o.rings && first.ring === 'right'; if (joined) ring(x, o.rings[0], first, last);
  p.sheets.forEach((s, i) => {
    sheet(x, s);
    s.cells.forEach(([l, t], j) => {
      const c = o.pages[i][j], e = w * .024; x.lineWidth = 1.2; x.strokeStyle = white(.22); x.fillStyle = white(.04); box(x, l - e, t - e, w + 2 * e, h + 2 * e, r + e * .5); x.fill(); x.stroke(); if (!c) return;
      const img = o.pics.get(c), lacks = o.marks && !owned(c), pale = lacks && o.lack === 'faded', gone = lacks && o.lack === 'none';
      if (!gone) {
        if (!pale) { x.save(); x.shadowColor = 'rgb(0 0 0/.5)'; x.shadowBlur = w * .07 * k; x.shadowOffsetY = w * .028 * k; x.fillStyle = '#10131a'; box(x, l + 1, t + 1, w - 2, h - 2, r); x.fill(); x.restore(); }
        if (img) { x.save(); box(x, l, t, w, h, r); x.clip(); if (pale) x.globalAlpha = .32; x.drawImage(img, l, t, w, h); if (pale) { x.globalCompositeOperation = 'saturation'; x.globalAlpha = .75; x.fillStyle = '#808080'; x.fillRect(l, t, w, h); } x.restore(); } else { x.save(); x.globalAlpha = pale ? .55 : 1; nameless(x, c, l, t, w, h, r); x.restore(); }
        const sign = !pale && o.signs?.get(c); if (sign) { const n = h * .085; x.drawImage(sign, l + w * .03, t + h * .975 - n, n * sign.width / sign.height, n); }
      }
      if (lacks) { const e = w * .02, thick = Math.max(1, Math.min(4.2, w * .011)), long = 2 * (w + h); x.save(); x.lineWidth = thick; const n = Math.round(long / (thick * 7.5)); x.setLineDash([long / n * .56, long / n * .44]); x.strokeStyle = white(gone ? .5 : pale ? .6 : .88); box(x, l - e, t - e, w + 2 * e, h + 2 * e, r + e); x.stroke(); x.restore(); }
    });
    // Light on the clear sheet.
    x.save(); box(x, s.x, s.y, s.w, s.h, 14); x.clip(); const g = x.createLinearGradient(s.x, s.y + s.h * .1, s.x + s.w, s.y + s.h * .1 + s.w * .45); for (const [q, a] of [[.3, 0], [.301, .1], [.44, .02], [.441, 0], [.49, 0], [.491, .06], [.54, .015], [.541, 0]]) g.addColorStop(q, white(a)); x.fillStyle = g; x.fillRect(s.x, s.y, s.w, s.h); x.restore();
  });
  if (joined) ring(x, o.rings[1], first, last);
  // The name: every line in the same light, as if it were one piece of foil.
  const n = p.name, mid = p.centered && !p.beside; x.save(); x.font = nameFont(name.size, name.at); x.fillStyle = foil(x, mid ? n.x + (n.w - name.width) / 2 : n.x, n.y, name.width, n.h); x.shadowColor = 'rgb(0 0 0/.5)'; x.shadowBlur = 24 * k; x.shadowOffsetY = 5 * k;
  name.lines.forEach((t, i) => { x.setTransform(k * name.pull, 0, 0, k, 0, 0); x.fillText(t, ((mid ? n.x + (n.w - name.wide[i]) / 2 : n.x) + name.ink[i]) / name.pull, n.y + name.up + i * name.size); }); x.restore();
  const f = p.foot, size = p.text; x.fillStyle = '#fff'; x.shadowColor = 'rgb(0 0 0/.45)'; x.shadowBlur = 10 * k;
  const put = (t, left, top, s, weight, room) => { x.font = `${weight} ${s}px ${TEXT}`; x.fillText(t, left, top + s * .74, room); return x.measureText(t).width; };
  if (o.more) { x.font = `500 ${size * .92}px ${TEXT}`; const wide = Math.min(n.w, x.measureText(o.more).width); x.fillStyle = white(.88); put(o.more, mid ? n.x + (n.w - wide) / 2 : n.x, p.more, size * .92, 500, n.w); x.fillStyle = '#fff'; }
  let y = f.y; if (o.part !== null) { x.save(); x.shadowColor = '#0000'; x.fillStyle = white(.26); box(x, f.x, y, f.w, 8, 4); x.fill(); if (o.part) { x.fillStyle = foil(x, f.x, y, f.w, 8); box(x, f.x, y, Math.max(8, f.w * o.part), 8, 4); x.fill(); } x.restore(); y += 28; }
  // The count, and the site's address with its mark: in one line, or below each other beside the pages.
  const small = size * .8, crest = o.crest ? small * 1.5 : 0; x.font = `500 ${small}px ${TEXT}`; const wide = x.measureText(o.site).width + crest, room = p.beside ? f.w : f.w - wide - 24;
  put(o.said, f.x, y, size, 600, room); const left = p.beside ? f.x : f.x + f.w - wide, top = p.beside ? p.site : y + (size - small) * .74;
  if (o.crest) x.drawImage(o.crest, left, top - small * .16, small * 1.08, small * 1.08); x.fillStyle = white(.85); put(o.site, left + crest, top, small, 500); x.shadowColor = '#0000'; return p;
}

// ── what's on it ──
let api = null, panel = null, run = 0, made = null, shown = '', url = '', lost = [], side = 'both', done = Promise.resolve(null); // run counts up, so what's still loading for the last picture stops. made: what's on the canvas. done: the finished file
const pics = new Map(); // card → { img, big }: kept while the panel is open
const site = q => document.querySelector(`meta[name=${q}]`)?.content;
// From SVG. Firefox draws it only with a size.
const drawing = async svg => { const i = new Image(); i.src = address(svg); await i.decode(); return i; };
let crest; const mark = () => crest ??= fetch(new URL('./icons/icon.svg', import.meta.url)).then(r => r.text()).then(t => drawing(t.replace('<svg ', '<svg width="200" height="200" '))).catch(() => { crest = null; return null; });
// The open pages with cards on them, as [number from 1, cards]. A title page isn't one.
function openPages() { const list = api.pages(), k = api.sides(), first = S.spread * k - (k === 2 ? 1 : 0); return Array.from({ length: k }, (_, i) => first + i).filter(i => list[i]?.some(Boolean)).map(i => [i + 1, list[i]]); }
const chosen = open => open.length < 2 || side === 'both' ? open : [open[side === 'left' ? 0 : 1]];
function scene() {
  const b = S.b, open = openPages(), on = chosen(open), every = b.whole ?? b.cards, list = !!b.ids && !b.slots, keeps = have.any(), cards = on.flatMap(([, l]) => l).filter(Boolean);
  const what = list ? 'cards' : b.dex ? 'Pokémon' : S.prints && new Set(every.map(c => c.grp)).size < every.length ? 'versions' : 'cards';
  const said = progress({ all: every.length, mine: every.filter(owned).length, what, keeps, list, only: b.filter.own }), marks = keeps && !list && b.filter.own !== 'no' && b.filter.own !== 'yes';
  return { open, on, cards, title: titleOf(b), more: only({ ...b, filter: { ...b.filter, own: '' } }), said: said.text, part: said.part, marks, lacking: marks && cards.some(c => !owned(c)) };
}
async function each(list, n, f) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) await f(list[i++]); })); }
// The dearest card on the page lights it, as in the binder.
const lightOf = cards => { const c = [...cards].sort((x, y) => (y.price ?? 0) - (x.price ?? 0)).find(c => pics.get(c)); return c && { img: pics.get(c).img, full: borderless(c) }; };

function paint(s, signs, crest, rings) {
  const o = { ...set, cols: S.cols, rows: S.rows, pages: s.on.map(([, l]) => l), pics: new Map(s.cards.flatMap(c => pics.has(c) ? [[c, pics.get(c).img]] : [])), marks: s.marks, light: lightOf(s.cards), title: s.title, more: s.more, said: s.said, part: s.part, site: site('domain') ?? site('site'), signs, crest, rings };
  draw($('canvas', panel), o); made = s;
  for (const b of $$('[data-poster-set=back]', panel)) { const cv = $('canvas', b), w = 88; cv.width = cv.height = w; backdrop(cv.getContext('2d'), w, w, b.dataset.value, o.light, [...o.pics.values()], [w / 2, w * .45]); }
}
async function make() {
  const mine = ++run, s = scene(), img = $('.stage img', panel); lost = []; shown = keyOf(s); img.hidden = true; panel.dataset.busy = '';
  drawPanel(s); if (!s.cards.length) { $('canvas', panel).width = 0; delete panel.dataset.busy; note('There are no cards on this page.'); return null; } note('');
  const [mark_] = await Promise.all([mark(), fonts(`${s.title} ${s.more} ${s.said}`)]), signs = new Map(); if (mine !== run) return done;
  if (S.prints) await Promise.all(s.cards.map(async c => { const keys = symbolsOf(c.variant).filter(k => !['plain', 'unlimited', 'holo'].includes(k)), i = keys.length && await picture(badgePicture(keys)); if (i) signs.set(c, i); }));
  // The small pictures are there already, as a rule: with them it shows at once. Then the large ones, where the small ones would look soft.
  const p = plan({ shape: set.shape, cols: S.cols, rows: S.rows, pages: s.on.length, long: isLong(s.title), more: !!s.more, bar: s.part !== null }), big = p.card[0] * SHARP > 270, page = p.sheets[0], m = metal(page), rings = page.ring === 'right' ? await Promise.all(halves(m, m.f * SHARP).map(drawing)).catch(() => null) : null, put = (c, i, big) => i && pics.set(c, { img: i, big });
  await Promise.race([Promise.all(s.cards.map(async c => { if (!pics.has(c) && c.img) { const i = await picture(c.img); if (!pics.has(c)) put(c, i, false); } })), limit(400)]); if (mine !== run) return done; paint(s, signs, mark_, rings);
  const todo = s.cards.filter(c => c.img && !(pics.get(c) && (pics.get(c).big || !big))); let n = 0;
  await each(todo, 6, async c => { if (mine !== run) return; put(c, big && c.big && await find(c.big), true); if (!pics.has(c)) put(c, await picture(c.img), false); n++; if (mine === run && todo.length > 1) note(`Getting pictures: ${n} of ${todo.length}`, false, false); }); if (mine !== run) return done;
  for (const c of pics.keys()) { if (pics.size <= 40) break; if (!s.cards.includes(c)) pics.delete(c); }
  lost = s.cards.filter(c => c.img && !pics.has(c)); if (todo.length) paint(s, signs, mark_, rings);
  const blob = await new Promise(r => $('canvas', panel).toBlob(r, 'image/jpeg', .92)); if (mine !== run) return done;
  URL.revokeObjectURL(url); url = URL.createObjectURL(blob); img.src = url; img.alt = `${s.title}, ${pagesSaid(s.on.map(([n]) => n))}. ${s.said}.`; await img.decode().catch(() => {}); if (mine !== run) return done; img.hidden = false; delete panel.dataset.busy;
  note(lost.length ? `${count(lost.length)} picture${lost.length > 1 ? 's' : ''} didn’t load, so ${lost.length > 1 ? 'those cards show' : 'that card shows'} only a name.` : hint, lost.length > 0, false); aloud(`${lost.length ? $('.note p', panel).textContent : 'The picture is ready.'} ${img.alt}`); return blob;
}
const again = () => { done = make().catch(e => { console.error(e); if (panel) { delete panel.dataset.busy; note('The picture couldn’t be made. Please try again.', true); } return null; }); };
const keyOf = s => JSON.stringify([set, S.b.key, S.cols, S.rows, S.prints, s.title, s.more, s.said, s.on.map(([n, l]) => [n, l.map(c => c && c.id + (s.marks && owned(c) ? '+' : ''))])]);
const S_POSTER = { refresh() { if (panel && keyOf(scene()) !== shown) again(); } };

// ── the panel ──
const cross = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
const icon = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const frame = (w, h) => `<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="${10 - w / 2}" y="${10 - h / 2}" width="${w}" height="${h}" rx="2"/></svg>`;
const pill = (k, list, label, lead = () => '') => `<div class="views" role="group" aria-label="${label}">${Object.entries(list).map(([v, t]) => `<button type="button" data-poster-set="${k}" data-value="${v}">${lead(v)}<span>${t}</span></button>`).join('')}</div>`;
// What this browser can do with a picture.
const can = {
  share: (() => { try { return !!navigator.canShare?.({ files: [new File([new Uint8Array(1)], 'a.jpg', { type: 'image/jpeg' })] }); } catch { return false; } })(),
  copy: !!navigator.clipboard?.write && typeof ClipboardItem === 'function' && ClipboardItem.supports?.('image/png') !== false,
  save: 'download' in HTMLAnchorElement.prototype,
};
const DO = { share: ['Share', 'M12 15V4m-4.500 4L12 3.500 16.500 8M6 12.500H4.500V20h15v-7.500H18'], copy: ['Copy', 'M9 8.500h10.500V20H9zM5.500 15.500H4.500V4H15v1.500'], save: ['Save', 'M12 4v11m-4.500-4L12 15.500 16.500 11M4.500 19.500h15'] };
const hint = !can.share && matchMedia('(pointer:coarse)').matches ? 'You can also press and hold the picture to save it.' : '';
const aloud = text => { const p = $('[role=status]', panel); if (p.textContent !== text) p.textContent = text; }; // for screen readers, without every step on the way
function note(text, retry = lost.length > 0, say = true) { if (!panel) return; $('.note p', panel).textContent = text; $('.note button', panel).hidden = !retry; if (say) aloud(text); }
export function open(lent) {
  api = lent; S.poster = S_POSTER; side = 'both'; made = null; shown = '';
  panel = document.createElement('section'); panel.id = 'poster'; panel.setAttribute('aria-label', 'A picture to post');
  panel.innerHTML = `<header><button type="button" class="shut" data-poster aria-label="Close">${cross}</button><h2>A picture to post</h2></header>
    <div class="stage"><div><canvas aria-hidden="true"></canvas><img alt="" hidden></div></div>
    <div class="sets"><div class="which" hidden><b>Page</b><div class="views" role="group" aria-label="Page"></div></div>
      <div class="shape">${pill('shape', FORMS, 'Shape', v => ({ post: frame(12, 15), story: frame(9, 16), wide: frame(17, 9) })[v])}<div class="backs" role="group" aria-label="Background">${Object.entries(BACKS).map(([v, t]) => `<button type="button" data-poster-set="back" data-value="${v}" aria-label="${t}" title="${t}"><canvas aria-hidden="true"></canvas></button>`).join('')}</div></div>
      <div class="lack" hidden><b>Missing<span> cards</span></b>${pill('lack', LACK, 'Missing cards')}</div></div>
    <div class="note"><p></p><button type="button" data-poster-again hidden>Try again</button></div>
    <div class="does">${Object.entries(DO).filter(([k]) => can[k]).map(([k, [t, d]]) => `<button type="button" data-poster-do="${k}">${icon(d)}<span>${t}</span></button>`).join('')}</div><p class="sr" role="status"></p>`;
  document.body.append(panel); cover_(); beside.addEventListener('change', cover_); again();
}
const cover_ = () => { app.inert = !!panel && covers(); }; // what can't be seen can't be reached with the keyboard either
export function close() { run++; S.poster = null; made = null; done = Promise.resolve(null); beside.removeEventListener('change', cover_); if (panel) { $('canvas', panel).width = 0; panel.remove(); } panel = null; cover_(); URL.revokeObjectURL(url); url = ''; pics.clear(); }
function drawPanel(s) {
  const [w, h] = SHAPES[set.shape]; $('.stage > div', panel).style.setProperty('--ratio', w / h); for (const b of $$('[data-poster-set]', panel)) b.setAttribute('aria-pressed', set[b.dataset.posterSet] === b.dataset.value);
  $('.lack', panel).hidden = !s.lacking; const row = $('.which', panel), two = s.open.length > 1; row.hidden = !two;
  if (two) { const html = [['left', `Page ${s.open[0][0]}`], ['right', `Page ${s.open[1][0]}`], ['both', 'Both']].map(([v, t]) => `<button type="button" data-poster-side="${v}" aria-pressed="${side === v}">${t}</button>`).join(''), box = $('.views', row); if (box.dataset.html !== html) { const at = document.activeElement?.dataset?.posterSide; box.innerHTML = box.dataset.html = html; if (at) $(`[data-poster-side=${at}]`, box).focus({ preventScroll: true }); } }
  for (const b of $$('[data-poster-do]', panel)) b.disabled = !s.cards.length;
}
document.addEventListener('click', e => {
  if (!panel?.contains(e.target)) return; const at = q => e.target.closest(q); let b;
  if ((b = at('[data-poster-set]')) && set[b.dataset.posterSet] !== b.dataset.value) { set[b.dataset.posterSet] = b.dataset.value; store.set('poster', set); again(); }
  else if ((b = at('[data-poster-side]')) && side !== b.dataset.posterSide) { side = b.dataset.posterSide; again(); }
  else if (at('[data-poster-again]')) again(); else if (b = at('[data-poster-do]')) act[b.dataset.posterDo](b);
});

// ── on its way ── The file is made ahead of time: browsers let a page share or copy only right after a tap.
const nameOf = () => fileName(made.title, made.on.map(([n]) => n));
// For copying only PNG works everywhere. At full size it would be too large for some chats.
const COPY = 2000;
async function png() { const from = (await done) && $('canvas', panel); if (!from) throw Error('no picture'); const k = Math.min(1, COPY / Math.max(from.width, from.height)), c = canvas(from.width * k, from.height * k); fine(c.getContext('2d')).drawImage(from, 0, 0, c.width, c.height); return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('png')), 'image/png')); }
const act = {
  async share() { const b = await done; if (!b || !panel) return; try { await navigator.share({ files: [new File([b], nameOf(), { type: b.type })] }); } catch (e) { if (e.name === 'AbortError') return; note(e.name === 'NotAllowedError' ? 'The picture is ready now. Tap Share again.' : 'Sharing didn’t work here. Try Save instead.'); } },
  async copy() { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]); note('Copied. Paste it into your post or chat.'); } catch (e) { console.warn(e); note('Copying didn’t work here. Try Save instead.'); } },
  async save() { const b = await done; if (!b || !panel) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nameOf(); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); note(`Saved as ${a.download}.`); },
};
