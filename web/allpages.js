// All pages of a binder at once: the book gets smaller until every page is on the screen. A card without a picture carries number, name and price instead. There it can be searched, and a tap on a pocket leads to its page.
// engine.js opens and closes it like Print and Picture, with a step of its own in the browser's history, and lends it what it needs. Loaded when it's first asked for.
// A binder can have thousands of pages, so only those near the screen are in the document. What can be worked out without a page is in allpagesplan.js.
import { style } from './get.js';
import { $, $$, app, calm, count, esc, limit, ownSwipe, phone, picture, play, S, signs } from './app/base.js';
import { owned, titleOf, worth } from './app/data.js';
import { badgePicture, legend, meaning, symbolsOf } from './app/symbols.js';
import { other } from './pictures.js';
import { fit, slim, finder, kindOf, near, numberOf, placeOf, rowsOf, shape, spotOf } from './allpagesplan.js';
import { have } from './pages.js';

let css; export const ready = () => css ??= style(new URL('./allpages.css', import.meta.url)).catch(e => { css = null; throw e; });
export const covers = () => true; // it lies over the whole binder, whose pages stay as they are underneath

const line = (d, w = 20) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
// The same as usd() of base.js, which makes a new formatter for every price: too slow for thousands of them.
const cents = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), round = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }), usd = n => '$' + (n >= 1000 ? round : cents).format(n);
const MS = 780, EASE = 'cubic-bezier(.5,.02,.15,1)', nap = ms => new Promise(r => setTimeout(r, ms));
let api, panel = null, far, all, space, input, said, list, flat, per, size, items = new Map(), high = 0, off = 0, extra = 0, base = 0, seek = null, on = new Set(), asked = '', still = Promise.resolve(), going = false, began = 0, watch = null, dex = false, sub = false;

// ── a small page ──
// A little to one side or the other of its type's color, the same for every version of a card, so a page isn't one patch.
const tint = c => { let h = 0; for (const x of String(c.grp ?? c.id)) h = (h * 31 + x.charCodeAt(0)) % 997; return h % 25 - 12; };
const types = new Map(), numberIn = c => dex ? String(c.sp?.[0] ?? '') : numberOf(c.no); // in the Pokédex it's the Pokémon's own
const snug = n => { const i = n % per, x = i % S.cols; return x > 0 && on.has(n - 1) || x < S.cols - 1 && on.has(n + 1) || i >= S.cols && on.has(n - S.cols) || i + S.cols < per && on.has(n + S.cols); }; // next to another one that's found: it grows less, so neither covers the other's words
const tight = () => size.pocket[0] < 74; // the symbols stand beside the number then
function cell(c, n) {
  if (!c) return '<i class="gap"></i>'; const key = c.name; let f = types.get(key); if (!f) types.set(key, f = fit(key, [size.pocket[0] - 11, size.pocket[1] - (sub ? 60 : 44)], phone.matches ? 16 : 14.5));
  const no = numberIn(c), signsOf = S.prints ? symbolsOf(c.variant) : [], lack = have.any() && !owned(c), cash = c.price == null ? '' : usd(c.price), crowded = signsOf.length * 18 + cash.length * 7 > size.pocket[0] - 11, thin = no.length > 3 ? slim(no, size.pocket[0] - 11 - (tight() ? signsOf.length * 16 : 0)) : 86, words = [no, c.name, sub && c.set, c.variant, cash, have.any() && !lack && 'you have it'].filter(Boolean).join(', ');
  const pic = c.img && !(Date.now() - c.failed < 20000);
  return `<button type="button" class="nm${pic ? ' coming' : ''} k-${kindOf(c)}${lack ? ' lack' : ''}${crowded ? ' full' : ''}${on.has(n) ? snug(n) ? ' hit snug' : ' hit' : ''}" data-n="${n}" style="--j:${tint(c)}" aria-label="${esc(words)}"><b${thin < 86 ? ` style="font-stretch:${thin}%"` : ''}>${esc(no)}</b><span style="font-size:${f.size}px;font-stretch:${f.stretch}%;-webkit-line-clamp:${f.lines}">${signs(c.name)}</span>${sub ? `<small>${esc(c.set)}</small>` : ''}<em>${signsOf.map(k => `<i class="v-${k}"></i>`).join('')}<u>${cash}</u></em></button>`;
}
// ── the pictures ── Those near the screen, once it isn't rushing by: a binder can have thousands. One that was there a moment ago is there again at once, others fade in. While one is late, its words are there.
function feed(more = high * .5) {
  if (!list) return; const [a, z] = near(far.scrollTop - off, high, more, list.length, size), eye = near(far.scrollTop - off, high, 0, list.length, size), l = [...items].filter(([p]) => p >= a && p <= z).sort((x, y) => (x[0] < eye[0] || x[0] > eye[1]) - (y[0] < eye[0] || y[0] > eye[1]) || x[0] - y[0]);
  for (const [p, li] of l) if (!li.dataset.fed) { li.dataset.fed = 1; for (const el of $$('.coming', li)) hang(el, list[p][el.dataset.n - p * per]); }
}
function hang(el, c) {
  const i = new Image(), t = performance.now(); i.crossOrigin = 'anonymous'; i.alt = ''; i.draggable = false; i.decoding = 'async'; el.append(i);
  i.addEventListener('load', () => { if (el.matches('.there')) return; if (performance.now() - t < 90) el.classList.add('quick'); el.classList.replace('coming', 'there'); }); i.addEventListener('error', () => { if (i.dataset.again && !el.matches('.there') || !other(i.src)) { i.remove(); el.classList.remove('coming', 'there'); } }); i.src = c.img;
}
const mini = p => { const [x, y] = placeOf(p, size), l = list[p] ?? []; return `<li class="mini${seek ? l.some((c, i) => on.has(p * per + i)) ? ' has' : '' : ''}${p === openPage() ? ' here' : ''}" data-p="${p}" aria-setsize="${list.length}" aria-posinset="${p + 1}" style="left:${x.toFixed(2)}px;top:${y - base}px"><h3>Page ${count(p + 1)}</h3><div class="g3">${Array.from({ length: per }, (_, i) => cell(l[i], p * per + i)).join('')}</div></li>`; };
// The open page of the book: of two the left one, as long as that isn't the title page.
const openPage = () => Math.max(0, S.spread * api.sides() - 1);

// Draws what's near the screen and takes away what's far from it, in the order of the pages, so the keyboard and a screen reader go through them like through a book.
function draw(more = 0) {
  if (!list) return; const top = far.scrollTop - off, [a, z] = near(top, high, more, list.length, size), [k, l] = near(top, high, more + high, list.length, size), keep = document.activeElement?.closest?.('.mini')?.dataset.p;
  for (const [p, li] of items) if ((p < k || p > l) && String(p) !== keep) { li.remove(); items.delete(p); }
  for (let p = a; p <= z; p++) {
    if (items.has(p)) continue; let html = '', q = p; while (q <= z && !items.has(q)) html += mini(q++);
    const t = document.createElement('template'); t.innerHTML = html; let after = null; for (const [x, li] of items) if (x > p && (!after || x < +after.dataset.p)) after = li;
    for (const li of [...t.content.children]) items.set(+li.dataset.p, li); all.insertBefore(t.content, after); p = q;
  }
  // Empty pages where the drawn ones end, for a finger that's faster than the drawing.
  const rows = rowsOf(list.length, size), from = Math.floor(a / size.across), to = Math.floor(z / size.across) + 1, whole = Math.floor(list.length / size.across); const [over, under] = $$('.blank', space); over.style.height = from * size.pitch + 'px'; under.style.top = Math.min(to, whole) * size.pitch + 'px'; under.style.bottom = Math.max(0, rows - whole) * size.pitch + 'px'; // not as variables: every pocket would be styled anew
}
let idle = 0; const later = () => { clearTimeout(idle); idle = setTimeout(() => { if (panel && !going) { draw(high); feed(high); } }, 140); };

// Everything anew: another binder size, other cards, or another window. stay: the page that stays in the middle.
function lay(stay) {
  const w = space.clientWidth, narrow = phone.matches, now = shape({ width: w, cols: S.cols, rows: S.rows, narrow, sub }); if (!w) return; high = far.clientHeight; off = space.offsetTop; list = api.pages(); per = S.cols * S.rows; flat = null; seek = null; size = now; types.clear(); on = new Set(); items.clear(); all.replaceChildren(); all.classList.toggle('tight', tight()); all.classList.toggle('tiny', now.pocket[0] < 60); /* no room for symbol and price side by side */
  for (const [k, v] of [['--w', now.page.toFixed(2) + 'px'], ['--cols', S.cols], ['--ph', now.pocket[1].toFixed(2) + 'px'], ['--pitch', now.pitch.toFixed(2) + 'px'], ['--tall', now.tall.toFixed(2) + 'px'], ['--sign', Math.min(22, Math.max(10, now.pocket[0] * .19)).toFixed(1) + 'px']]) panel.style.setProperty(k, v);
  size.pitch = +now.pitch.toFixed(2); space.style.height = rowsOf(list.length, size) * size.pitch + 'px'; for (const x of $$('.blank', space)) x.style.backgroundImage = frame(now); center(stay); base = Math.round(Math.max(0, far.scrollTop - off)); all.style.top = base + 'px'; if (asked) find(true); draw(); put();
}
const center = p => { const y = placeOf(p, size)[1]; far.scrollTop = size.head + size.tall > high - off ? y : Math.max(0, y + size.head + size.tall / 2 + off - high / 2); }; // one that's too tall starts below the search
// The outline of an empty page, as a picture that repeats.
const frame = s => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${s.page + s.gap}" height="${s.pitch}"><rect x=".5" y="${s.head + .5}" width="${s.page - 1}" height="${s.tall - 1}" rx="12" fill="#fff" fill-opacity=".1" stroke="#fff" stroke-opacity=".3"/></svg>`)}")`;

// ── what the symbols mean ── At the bottom, in the window's middle or where there's room between the bar and the way back; those two are measured, they have several places (places.css). In the open where it fits in two rows (one in a low window), else as a button that opens it.
const KEY = `<div class="what"><button type="button" class="key" aria-expanded="false" aria-controls="what">Legend${line('M5 12.500l5-5 5 5')}</button><ul class="legend" id="what" inert></ul></div>`;
function put() {
  const el = $('.what', panel), html = legend(list.flat().filter(Boolean), S.prints); el.hidden = !html; if (!html) return; const ul = $('.legend', el), key = $('.key', el);
  if (ul.was !== html) { ul.innerHTML = ul.was = html; ul.style.setProperty('--rows', ul.children.length > 5 ? Math.ceil(ul.children.length / 2) : ul.children.length); }
  const r = document.querySelector('.places')?.getBoundingClientRect(), z = $('.zoom', panel).getBoundingClientRect(), W = panel.clientWidth, from = r?.width ? r.right + 12 : 12, to = z.left - 12, by = r?.width && r.top > z.top - 40 ? r : z, H = panel.clientHeight, mid = (by.top + by.bottom) / 2;
  // in the open
  const even = 2 * Math.min(W / 2 - from, to - W / 2) - 16, all = to - from - 16; tell(false); el.style.cssText = ''; let row = 0; if (!phone.matches) { panel.classList.add('told'); for (const w of [even, all]) if (w > 200 && !row) { ul.style.maxWidth = w + 'px'; if (ul.offsetHeight < (H > 760 ? 70 : 36)) row = w; } }
  panel.classList.toggle('told', !!row); ul.inert = !row; far.style.paddingBottom = ''; if (row) { el.style.left = (row === even ? W / 2 : (from + to) / 2) + 'px'; el.style.bottom = Math.max(4, H - mid - ul.offsetHeight / 2) + 'px'; far.style.paddingBottom = H - mid + ul.offsetHeight / 2 + 24 + 'px'; api.clear(); return; } ul.style.maxWidth = '';
  key.classList.remove('slim'); key.classList.toggle('slim', key.offsetWidth > to - from); const half = key.offsetWidth / 2, x = Math.max(from + half, Math.min(to - half, W / 2)), wide = ul.offsetWidth / 2 + 12;
  el.style.left = x.toFixed(1) + 'px'; el.style.bottom = (H - mid - key.offsetHeight / 2).toFixed(1) + 'px'; ul.style.setProperty('--x', (Math.max(wide, Math.min(W - wide, x)) - x).toFixed(1) + 'px');
}
const settled = e => { if (panel && list && !going && e.target.matches?.('.places') && /left|width|bottom|height/.test(e.propertyName)) put(); };
const told = () => $('.what.open', panel), tell = yes => { const el = $('.what', panel); el.classList.toggle('open', yes); $('.key', el).setAttribute('aria-expanded', yes); $('.legend', el).inert = !yes; };
function listen() {
  $('.what', panel).addEventListener('click', e => { if (e.target.closest('.key')) return tell(!told()); const k = e.target.closest('[data-symbol]')?.dataset.symbol; if (k) api.say(meaning(k)); });
  // a tap beside it only closes it
  let shut = false; panel.addEventListener('pointerdown', e => { shut = told() && !e.target.closest('.what'); if (shut) tell(false); }); panel.addEventListener('click', e => { if (shut && !e.target.closest('.zoom')) e.stopPropagation(); shut = false; }, true); panel.addEventListener('focusin', e => { if (told() && !e.target.closest('.what')) tell(false); });
}

// ── the movement ── The page of the book and the same page here lie exactly on each other when it starts, and move as one. What a slow phone needs to get ready comes off its time.
async function move(out, p) {
  S.busy = going = true; panel.classList.add('moving'); const book = $('.book', app), li = items.get(p), page = book && ($(`.spread .page[data-p="${p}"]`, book) ?? $('.spread .page:last-child', book));
  if (!out) document.body.classList.remove('far-in'); panel.classList.toggle('in', out);
  if (li && page && !calm.matches) {
    const lean = book.style.transform || 'none'; book.style.transform = ''; const A = page.getBoundingClientRect(), B = $('.g3', li).getBoundingClientRect(), O = all.getBoundingClientRect(), R = book.getBoundingClientRect(); if (lean !== 'none') book.style.transform = lean;
    const kx = A.width / B.width, ky = A.height / B.height, mid = r => [r.left + r.width / 2, r.top + r.height / 2], [ax, ay] = mid(A), [bx, by] = mid(B), x = ax - bx, y = ay - by, large = `translate(${x}px,${y}px) scale(${kx},${ky})`, small = `translate(${-x}px,${-y}px) scale(${1 / kx},${1 / ky})`;
    all.style.transformOrigin = `${bx - O.left}px ${by - O.top}px`; book.style.transformOrigin = `${ax - R.left}px ${ay - R.top}px`;
    const way = f => out ? f : f.reverse().map(k => ({ ...k, ...(k.offset != null && { offset: 1 - k.offset }) })), o = { duration: Math.max(MS * .72, MS - Math.max(0, performance.now() - began - 60)), easing: EASE, fill: 'none' }, both = [play(all, way([{ transform: large, opacity: 0 }, { opacity: 1, offset: .42 }, { transform: 'none', opacity: 1 }]), o), play(book, way([{ transform: lean, opacity: 1 }, { opacity: 0, offset: .5 }, { transform: small, opacity: 0 }]), o)];
    // The binder behind it is drawn anew, for example because someone has gone on to the front page: there's nothing to move to any more.
    const gone = new MutationObserver(() => { if (!book.isConnected) both.forEach(a => a.cancel()); }); gone.observe(app, { childList: true }); await Promise.race([Promise.allSettled(both.map(a => a.finished)), limit(MS + 600)]); gone.disconnect(); both.forEach(a => a.cancel()); book.style.transformOrigin = '';
  }
  panel.classList.remove('moving'); if (out) document.body.classList.add('far-in'); S.busy = going = false;
}

export function open(lent) {
  began = performance.now(); api = lent; const b = S.b, name = titleOf(b); dex = !!b.dex; sub = !b.byNumber && !dex; asked = ''; seek = null; on = new Set(); items = new Map(); list = null; extra = 0; S.far = { refresh };
  panel = document.createElement('section'); panel.id = 'allpages'; panel.tabIndex = -1; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', `All pages of ${name}`);
  const face = b.face && !b.filter.line ? `<a class="to-face" href="face/${esc(b.slug)}">Flipbook</a>` : ''; // beside the field; on a phone above the first page, and it goes up with it
  panel.innerHTML = `<div class="far"><div class="seek"><div><label class="find">${line('M10.500 17a6.500 6.500 0 1 0 0-13a6.500 6.500 0 0 0 0 13zM15.500 15.500l5 5')}<input type="search" placeholder="Find a name or number in ${esc(name)}" aria-label="Find a card in this binder" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label>${face}<p role="status"></p></div></div>${face}<div class="space"><i class="blank"></i><i class="blank"></i><ol class="all" role="list"></ol></div></div><button type="button" class="zoom">${line('M20 12H4.500M11 5.500L4.500 12l6.500 6.500')}<span>Back to the book</span></button>${KEY}${SIGNS}`;
  document.body.append(panel); far = $('.far', panel); all = $('.all', panel); space = $('.space', panel); input = $('input', panel); said = $('.seek p', panel); far.before($('.zoom', panel), $('.what', panel)); listen(); lay(openPage()); app.inert = true;
  $('.zoom', panel).addEventListener('click', () => leave()); let last = [0, 0]; far.addEventListener('scroll', () => { if (going) return; const now = [performance.now(), far.scrollTop], calm = Math.abs(now[1] - last[1]) < 2.5 * Math.max(8, now[0] - last[0]); last = now; draw(high * .5); if (calm) feed(); later(); }, { passive: true }); all.addEventListener('click', e => { const n = e.target.closest('[data-n]')?.dataset.n; if (n) pick(+n); });
  input.addEventListener('focus', () => setTimeout(() => { if (panel && list && !going) ask(); }, 80)); input.addEventListener('input', () => { asked = input.value; find(); }); said.addEventListener('click', e => { const n = e.target.closest('[data-go]')?.dataset.go; if (n) pick(+n); });
  panel.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target === input) { e.preventDefault(); if (seek?.first >= 0) { input.blur(); pick(seek.first); } }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (told()) { tell(false); $('.key', panel).focus(); } else if (e.target === input && input.value) { input.value = asked = ''; find(); } else leave(); }
    else if (e.key.startsWith('Arrow')) e.stopPropagation(); // else the pages of the book would turn
  });
  ownSwipe(panel);
  // Two fingers drawn apart: back into the book, at the page under them.
  let two = 0; const apart = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  panel.addEventListener('touchstart', e => { two = e.touches.length === 2 && !(window.visualViewport?.scale > 1.01) ? apart(e.touches) : 0; }, { passive: true });
  panel.addEventListener('touchmove', e => { const t = e.touches; if (!two || t.length !== 2 || apart(t) < two * 1.25) return; two = 0; const p = document.elementFromPoint((t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2)?.closest?.('.mini')?.dataset.p; leave(p && +p); }, { passive: true });
  const whole = input.placeholder, pen = document.createElement('canvas').getContext('2d'), words = () => { if (!pen || !input?.clientWidth) return; pen.font = getComputedStyle(input).font; input.placeholder = pen.measureText(whole).width < input.clientWidth - 2 ? whole : 'Find a name or number'; };
  watch = new ResizeObserver(() => { words(); if (panel && !going && (far.clientHeight !== high || Math.abs(space.clientWidth - (size.page + size.gap) * size.across + size.gap) > 1)) { const p = middle(); lay(p); later(); } }); watch.observe(far); document.addEventListener('transitionend', settled);
  const me = panel; still = nap(0).then(async () => { if (panel !== me || !S.far) return; api.far(); feed(0); { const p = items.get(openPage()); for (let n = 0; n < 9 && $('.coming', p ?? panel) && p; n++) await nap(16); } /* the open page has its cards from the start: they're there from the book */ if (panel !== me || !S.far) return; await move(true, openPage()); if (panel !== me || !S.far) return; (matchMedia('(pointer:fine)').matches ? input : panel).focus({ preventScroll: true }); draw(high * .5); feed(); later(); });
}
const middle = () => { const s = size, y = far.scrollTop - off + high / 2; return Math.min(list.length - 1, Math.max(0, Math.floor(y / s.pitch)) * s.across); };
// The versions' symbols, each as one picture, so a pocket stays light.
const SIGNS = `<style>${['first', 'shadowless', 'master', 'ball', 'energy', 'cosmos', 'ice', 'stamp', 'reverse', 'unlimited', 'plain', 'holo', 'rocket', 'shop', 'deck', 'special'].map(k => `#allpages .v-${k}{background-image:url("${badgePicture([k])}")}`).join('')}</style>`;

// Something was marked, on another device or in another tab, or the binder has other cards now.
function refresh() {
  if (!panel || !list) return; if (api.pages() !== list || per !== S.cols * S.rows) { lay(Math.min(openPage(), Math.max(0, api.pages().length - 1))); later(); return; }
  const any = have.any(); for (const [p, li] of items) { li.classList.toggle('here', p === openPage()); for (const el of $$('.nm', li)) { const mine = any && owned(list[p][el.dataset.n - p * per]); el.classList.toggle('lack', any && !mine); el.setAttribute('aria-label', el.getAttribute('aria-label').replace(/, you have it$/, '') + (mine ? ', you have it' : '')); } }
}

// ── searching ──
const cards = () => flat ??= list.flatMap(l => Array.from({ length: per }, (_, i) => l[i] ?? null)), ask = () => (cards().finder ??= Object.assign(finder(flat.map(c => c && { name: c.name, no: dex ? numberIn(c) : c.no, set: sub ? c.set : '' })))), some = (n, what) => `${count(n)} ${n === 1 && what !== 'Pokémon' ? what.replace(/s$/, '') : what}`;
function find(quiet) {
  const q = asked.trim(), r = q ? ask()(q) : null, was = !!seek; seek = r; on = new Set(r?.hits); all.classList.toggle('seeking', !!r);
  for (const [p, li] of items) { let has = false; for (const el of $$('.nm', li)) { const hit = on.has(+el.dataset.n); has ||= hit; el.classList.toggle('hit', hit); el.classList.toggle('snug', hit && snug(+el.dataset.n)); } li.classList.toggle('has', has); } if (!r && !was) return;
  const n = r?.hits.length ?? 0, pages = r && new Set(r.hits.map(i => Math.floor(i / per))), one = i => { const c = cards()[i], p = Math.floor(i / per), spot = spotOf(i % per, S.cols, S.rows), v = S.prints ? symbolsOf(c.variant) : []; return `<button type="button" data-go="${i}"><b>${signs(c.name)} ${esc(numberIn(c))}</b> ${v.map(k => `<i class="v-${k}"></i>`).join('')}${v.length ? `<span class="sr">${esc(c.variant)},</span> ` : ''}${sub ? `${esc(c.set)}, ` : ''}page ${count(p + 1)}${n > 3 || !spot ? '' : `, ${spot}`}</button>`; };
  const html = !r ? '' : !n ? '<span>Not in this binder.</span>' : n > (phone.matches ? 4 : 6) ? `<span>${some(n, worth(S.b).what)} on ${some(pages.size, 'pages')}</span>` : r.hits.map(one).join(''); if (said.innerHTML !== html) said.innerHTML = html;
  // Where the answer reaches below the field (always on a phone), it lies over the pages: they get as much room above them, or it would cover the first page for good. What's on the screen stays where it is.
  const more = r ? Math.max(0, said.offsetTop + said.offsetHeight - 62) : 0; if (more !== extra) { const y = far.scrollTop + more - extra; space.style.marginTop = more + 'px'; off += more - extra; extra = more; far.scrollTop = y; }
  if (quiet || r?.first < 0 || !r) return;
  // In the middle of what can be seen: a phone's keyboard covers the lower half. Near ones are scrolled to, for far ones the way would only be a blur.
  const eye = window.visualViewport, seen = eye ? Math.min(high, Math.round(eye.height * eye.scale)) : high, free = seen - off - (seen < high - 120 || !extra ? 0 : 60), row = 6 + (Math.floor(r.first % per / S.cols) + .5) * (size.pocket[1] + 4), top = Math.max(0, placeOf(Math.floor(r.first / per), size)[1] + size.head + (size.tall > free - 30 ? row : size.tall / 2) - free / 2), jump = calm.matches || Math.abs(top - far.scrollTop) > high * 2.5; far.scrollTo({ top, behavior: jump ? 'instant' : 'smooth' }); if (jump) { draw(high * .5); feed(); later(); }
}

// ── back to the book ──
let to = null; // { p, id }: another page than the one that was open, and the card to show there
async function leave(p) { await still; if (S.far && panel) { if (Number.isInteger(p)) { to = { p }; api.show(p); } api.close(); } }
async function pick(n) {
  const c = cards()[n], p = Math.floor(n / per); await still; if (!c || !S.far || to) return; to = { p, id: c.id };
  // The pictures of that page are usually on their way for a moment longer than the finger.
  await Promise.race([Promise.all(list[p].filter(x => x?.img).map(x => picture(x.img))), limit(260)]); if (!S.far) { to = null; return; } api.show(p); api.close();
}
export function close() {
  const me = panel; if (!S.far) return; began = performance.now(); S.far = null; const goal = to; to = null; watch.disconnect(); document.removeEventListener('transitionend', settled); clearTimeout(idle); app.inert = false; if (me.contains(document.activeElement)) document.activeElement.blur(); me.inert = true;
  const end = () => { me.remove(); if (panel === me) { panel = null; list = flat = null; items = new Map(); } document.body.classList.remove('far-in', 'stepback'); };
  if (S.view !== 'binder' || S.mode === 'list') return end(); S.busy = true; document.body.classList.add('stepback');
  still = nap(0).then(async () => {
    const p = openPage(), y = placeOf(p, size)[1] + off - far.scrollTop; for (const li of $$('.here', all)) li.classList.remove('here'); if (y < -size.tall * .4 || y + size.tall * .6 > high) { center(p); base = Math.round(Math.max(0, far.scrollTop - off)); all.style.top = base + 'px'; for (const [q, li] of items) li.style.top = placeOf(q, size)[1] - base + 'px'; draw(); } items.get(p)?.classList.add('here');
    const id = goal?.id, it = id && $$('.book .spread .pocket[data-card]', app).find(x => x.dataset.card === id); if (it) light(it); await move(false, p); end(); if (S.view !== 'binder') return; api.settled(); // the focus goes to the card, or back to the button that led here
    if (document.activeElement === document.body) (it?.isConnected ? it : $$('[data-far],[data-options]', app).find(x => x.offsetParent))?.focus({ preventScroll: true });
  });
}
// The card that was looked for rises a little and shines for a moment. It's a copy over the page, so it's there with the 3D pages too.
function light(pocket) {
  const book = $('.book', app), pic = $('img', pocket) ?? $('.nopic', pocket) ?? pocket, el = document.createElement('i'); let x = 0, y = 0; for (let n = pic; n && n !== book; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
  el.className = 'lit-one'; el.setAttribute('aria-hidden', 'true'); Object.assign(el.style, { left: x + 'px', top: y + 'px', width: pic.offsetWidth + 'px', height: pic.offsetHeight + 'px' }); if (pic.tagName === 'IMG') el.append(pic.cloneNode()); book.append(el);
  const off = () => { clearTimeout(t); el.remove(); removeEventListener('pointerdown', off, true); removeEventListener('keydown', off, true); }, t = setTimeout(off, 3400); addEventListener('pointerdown', off, true); addEventListener('keydown', off, true); if (!calm.matches) el.animate([{ transform: 'scale(1.13)', opacity: 1 }, { transform: 'scale(1.13)', opacity: 1, offset: .86 }, { transform: 'none', opacity: 0 }], { duration: 3400, easing: 'ease-in-out', fill: 'both' });
}
