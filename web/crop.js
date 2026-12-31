// A part of a card's picture that fills its box, for the pages with lists. The small picture comes when the box gets near the window. Where that's too coarse, the large one follows for what stays in sight, two at a time, and not on a slow line.
import { lazy } from './get.js';
import { lineSpeed } from './late.js';
import { address, large, marked } from './pictures.js';

const HOME = 'https://assets.tcgdex.net/en/'; export const full = s => s.includes('://') ? s : HOME + s; // short() in build/lists.js
// at: left edge, upper edge and width of the part, in thousandths of the card. A fourth one: of the card turned to the right, its left side up (BREAK, LEGEND)
const TALL = 825 / 600;
export const lay = (i, [x, y, w, side]) => { i.style.width = `${1e5 / w / (side ? TALL : 1)}%`; i.style.transform = side ? `translate(${TALL * (100 - x / 10)}%,${-y / 10 / TALL}%) rotate(90deg)` : `translate(${-x / 10}%,${-y / 10}%)`; };
// A version with a stamp gets it before it's seen (stamps.js).
const dressed = i => lazy(() => import('./stamps.js')).then(m => m.dress(i)).then(() => i.decode()).catch(() => {});
function add(box, src, at, cls = '') {
  const i = new Image(); i.crossOrigin = 'anonymous'; i.alt = ''; i.decoding = 'async'; i.draggable = false; i.className = cls; lay(i, at);
  const done = new Promise(r => { i.onload = async () => { i.onload = null; if (src.includes('#v=')) await dressed(i); i.classList.add('in'); r(true); }; i.onerror = () => { i.remove(); r(false); }; }); i.src = src; box.append(i); return done;
}
// v: what this version has on it and its picture hasn't
export const put = (box, { src, at, v }) => { if (box.put) return Promise.resolve(); box.put = { src, at, v }; box.classList.add('part'); return add(box, marked(address(full(src)), v), at); };
// Another part of the same card, when the box has another shape.
export const aim = (box, at) => { box.put.at = at; for (const i of box.querySelectorAll('img')) lay(i, at); };
// The largest part of the card's art with this shape (width : height), with what matters in the middle as far as that goes. win: left, top, right, bottom of the art, and where to look, as build/artists.js has it.
export function cover([l, t, r, b, x, y], ratio) { const K = 63 / 88, w = Math.min(r - l, (b - t) / K * ratio), h = w / ratio * K, into = (v, a, z) => Math.max(a, Math.min(z, v)); return [into(x - w / 2, l, r - w), into(y - h / 2, t, b - h), w].map(Math.round); }

// How coarse the small picture is in this box: 1 is a dot of it for each dot of the screen.
const coarse = box => box.clientWidth * devicePixelRatio * 1000 / box.put.at[2] / 245;
// The large picture over the small one, which goes once it's there.
export const enlarge = async (box, src = large(full(box.put.src))) => { if (await add(box, marked(src, box.put.v), box.put.at, 'sharp')) for (const i of box.querySelectorAll('img:not(.sharp)')) i.remove(); };
export const isCoarse = box => !!box.put && coarse(box) > 1.35;

// ── sharper ── TCGdex has a middle size (80 KB) and Scrydex one (130 KB); the others' large pictures are ten times that.
const middle = src => /^https:\/\/images\.scrydex\.com\/.+\/small$/.test(src) ? src.replace(/small$/, 'medium') : undefined;
export const slowLine = () => { const c = navigator.connection, speed = lineSpeed(performance.getEntriesByType('resource').filter(e => e.name.startsWith(location.origin))); return c?.saveData || /2g|3g/.test(c?.effectiveType) || speed > 0 && speed < .12; }; // KB per ms: about 1 Mbit/s
const wanted = []; let running = 0;
function next() { while (running < 2 && wanted.length) { const box = wanted.shift(), { src, at } = box.put; if (!box.isConnected || !box.seen) { box.asked = false; continue; } running++; enlarge(box, box.all ? undefined : middle(src)).then(() => { running--; next(); }); } }
// all: the others', too, for a page with a handful of them
export function sharpen(boxes, all = false) { let s; for (const box of boxes) { if (!box.put || box.asked || !all && box.put.src.includes('://') && !middle(box.put.src) || !isCoarse(box) || (s ??= slowLine())) continue; box.asked = true; box.all = all; wanted.push(box); } next(); }

// run(el, true) when an element gets near the window, run(el, false) when it's far again. still(list): what's in sight once nothing has moved for a moment.
// root() → the box that scrolls instead of the page, asked again when `again` (a media query) changes.
export function watch(els, run, still, root, again) { let stop = look(els, run, still, root?.()); again?.addEventListener('change', () => { stop(); stop = look(els, run, still, root?.()); }); }
function look(els, run, still, root = null) {
  const seen = new Set(); let t; const wait = () => { clearTimeout(t); t = setTimeout(() => still([...seen]), 500); };
  const near = new IntersectionObserver(l => { for (const e of l) run(e.target, e.isIntersecting); }, root ? { root, rootMargin: '0px 60%' } : { rootMargin: '45% 0px' }), here = new IntersectionObserver(l => { for (const e of l) { e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); e.target.seen = e.isIntersecting; } wait(); });
  for (const e of els) { near.observe(e); if (still) here.observe(e); } const box = root ?? window; if (still) box.addEventListener('scroll', wait, { passive: true }); return () => { near.disconnect(); here.disconnect(); clearTimeout(t); box.removeEventListener('scroll', wait); };
}
