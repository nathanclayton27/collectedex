// Set symbols (symbols.html). Names, years and links are in the page (build/symbols.js). This draws the symbols, finds a set by the number after the slash, and shows a set up close: symbols#jungle.
import { $, $$, count, esc } from './app/base.js';
import { enlarge, isCoarse, put, slowLine, watch } from './crop.js';
import { ink } from './ink.js';
import { byKeys, upClose } from './one.js';

const page = $('#page'), signs = $$('.sy', page), HOME = 'https://assets.tcgdex.net/univ/', SIZE = Math.min(208, Math.round(88 * Math.min(2.3, devicePixelRatio)));
// ── drawing ── One after the other, in the moments when nothing else is going on.
const idle = window.requestIdleCallback ?? (f => setTimeout(f, 8)), line = []; let going = false;
function draw() { going = true; idle(() => { const f = line.shift(); f?.(); if (line.length) draw(); else going = false; }, { timeout: 400 }); }
const drawn = new Map(), symbol = src => { if (!drawn.has(src)) drawn.set(src, new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onerror = no; i.onload = () => { line.push(() => { let c; try { c = ink(i, SIZE); } catch { c = i; } ok(c); }); if (!going) draw(); }; i.src = src.startsWith('~') ? HOME + src.slice(1) : src; })); return drawn.get(src); };
const copy = c => { if (c.tagName !== 'CANVAS') return c.cloneNode(); const n = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }); n.getContext('2d').drawImage(c, 0, 0); return n; };
watch(signs, (a, on) => { if (!on || a.done || !a.dataset.s) return; a.done = true; symbol(a.dataset.s).then(c => $('i', a).replaceChildren(copy(c)), () => { a.done = false; }); });
watch($$('.spots a', page), (a, on) => { const i = $('i', a), [src, ...at] = a.dataset.p.split(','); if (on && !i.put) put(i, { src, at: at.map(Number) }).then(() => { if (isCoarse(i) && !slowLine()) enlarge(i); }); });

// ── by the number after the slash ──
const input = $('#find input'), hits = $('#hits'); let was = '';
function find() {
  const v = input.value.replace(/[^\da-z]/gi, '').toUpperCase().replace(/^0+/, ''), l = v ? signs.filter(a => a.dataset.of === v) : []; if (v === was) return; was = v; page.classList.toggle('some', l.length > 0); for (const a of signs) a.classList.toggle('hit', l.includes(a));
  hits.innerHTML = l.length ? l.map(a => `<a href="#${a.id}">${esc($('span', a).textContent)}</a>`).join(', ') : v.length > 1 ? 'No set' : ''; l[0]?.scrollIntoView({ block: 'center', behavior: 'instant' });
}
input.addEventListener('input', find); $('#find').addEventListener('submit', e => { e.preventDefault(); input.blur(); }); find();

// ── one up close ──
const by = id => { const a = id ? document.getElementById(id) : null; return a?.matches('.sy') ? a : null; }, one = upClose({ find: by, home: by, mark: (id, on, first) => { const a = by(id); a.classList.toggle('on', on); if (on && first) a.scrollIntoView({ block: 'start', behavior: 'instant' }); },
  fill: a => { const d = a.dataset, code = $('.code', a); if (d.s) symbol(d.s).then(c => $('#who .sym')?.replaceChildren(copy(c)), () => {}); return { src: d.p, html: `${d.p ? '<i class="card"></i>' : ''}<div><i class="sym${code ? ' code' : ''}">${code?.innerHTML ?? ''}</i><h2 id="who-name">${esc($('span', a).textContent)}</h2><p><b>${count(+d.n)} ${d.n === '1' ? 'card' : 'cards'}</b>${$('small', a).textContent}${d.of ? `, numbers with /${esc(d.of)}` : ''}</p><a class="go" href="${esc(a.getAttribute('href'))}">Open the binder</a></div>` }; } });
page.addEventListener('click', e => { const a = e.target.closest('.sy'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); one.open(a.id, byKeys(e)); });
hits.addEventListener('click', e => { const a = e.target.closest('a'); if (a) { e.preventDefault(); one.open(a.hash.slice(1), byKeys(e)); by(a.hash.slice(1)).scrollIntoView({ block: 'center', behavior: 'instant' }); } });
one.read(!history.state?.here); window.fits = true;
