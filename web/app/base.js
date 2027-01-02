// Small things every part of the app uses: finding elements, text, money, saved settings, motion, and the shared state.
import { lazy } from '../get.js';
import { fits, kept } from '../pages.js';
import { other } from '../pictures.js';
import { alarm, coming, LATE, lateAfter } from '../late.js';

export const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
// The site's name, already escaped (settings.json, through the page's meta tag).
export const siteName = () => esc(document.querySelector('meta[name=site]').content);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// A heading with a word that's wider than its line: the letters get narrower, then smaller, so it isn't split.
export function unsplit(h) {
  const s = h.style, line = document.createRange(); s.fontStretch = s.fontSize = ''; line.selectNodeContents(h); if (!h.clientWidth) return; s.overflowWrap = 'normal'; const look = getComputedStyle(h), size = parseFloat(look.fontSize), own = parseFloat(look.fontStretch) || 100;
  for (const [wide, k] of [[own, 1], [92, 1], [82, 1], [74, 1], [66, 1], [60, .92], [56, .84], [54, .74], [52, .64]]) { if (wide < own) s.fontStretch = `${wide}%`; if (k < 1) s.fontSize = `${(size * k).toFixed(1)}px`; if (line.getBoundingClientRect().width <= h.getBoundingClientRect().width) break; } s.overflowWrap = '';
}
// The star of Gold Stars and the diamond of Prism Stars, drawn: not every device has a letter for them.
export const signs = s => esc(s).replace(/★/g, '<svg class="sign" width=".8em" height=".8em" viewBox="0 0 20 20" role="img" aria-label="Star"><path fill="currentColor" d="M10 .8l2.8 6.2 6.7.7-5 4.5 1.4 6.6L10 15.4l-5.9 3.4 1.4-6.6-5-4.5 6.7-.7z"/></svg>').replace(/◇/g, '<svg class="sign" width=".8em" height=".8em" viewBox="0 0 20 20" role="img" aria-label="Prism star"><path fill="none" stroke="currentColor" stroke-width="2" d="M10 1.5L17 10l-7 8.5L3 10z"/></svg>');
export const usd = n => n == null ? '' : '$' + n.toLocaleString('en-US', n >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const whole = n => '$' + Math.round(+(n ?? 0).toFixed(2)).toLocaleString('en-US');
// What a binder's cards cost together. Some small promo sets have no price at all.
export const total = n => !n ? 'No price' : n < 100 ? usd(n) : whole(n);
export const count = n => (n ?? 0).toLocaleString('en-US');
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
// On a phone a binder has one bar at the bottom, and the opened card its buttons at the thumb (phone.css, phone.js). Each from the width on that made it one column before.
export const phone = matchMedia('(max-width: 559px)'), slim = matchMedia('(max-width: 619px)');
// How much of a pocket its card fills: [of its width, of its height]. A phone's pages have no room to give away (phone.css has the same figures).
export const inPocket = () => phone.matches ? [.985, .985] : [.94, .96];
// Was that a swipe to the next card? far: on a phone, how far to the side the finger has been. There a somewhat slower one counts as well if it went a good way and didn't turn round: a finger that goes to and fro plays with the light.
// An area that answers swipes itself (its CSS has a touch-action). The page has to take the swipe over: if only touch-action refuses it, Chrome treats a fast one as still rolling and swallows the next tap. Which directions belong to the browser is read from the CSS.
const owns = new WeakSet();
export function ownSwipe(el) {
  if (owns.has(el)) return; owns.add(el);
  let x = 0, y = 0, how = '';
  el.addEventListener('touchstart', e => { how = ''; const t = e.touches; if (t.length !== 1) return; x = t[0].clientX; y = t[0].clientY; for (let n = e.target; n && !how; n = n === el ? null : n.parentElement) { const a = getComputedStyle(n).touchAction; if (a !== 'auto' && a !== 'manipulation') how = a; } }, { passive: true });
  el.addEventListener('touchmove', e => { if (!how || e.touches.length !== 1 || !e.cancelable) return; const t = e.touches[0], flat = Math.abs(t.clientX - x) > Math.abs(t.clientY - y); if (!how.includes(flat ? 'pan-x' : 'pan-y')) e.preventDefault(); }, { passive: false });
}
export const flicked = (dx, dy, ms, far = 0) => Math.abs(dx) > Math.abs(dy) * 2.2 && (ms < 320 && Math.abs(dx) > 56 || far > 0 && ms < 450 && Math.abs(dx) > 100 && far - Math.abs(dx) < 20);
// A limit for waiting on something, which holds with reduced motion too (wait() is for pauses in an animation).
export const limit = ms => new Promise(r => setTimeout(r, ms));
export const wait = ms => new Promise(r => setTimeout(r, calm.matches ? 0 : ms));

// Browsers can refuse localStorage; the page still works, it just forgets.
export const store = {
  get(k, d) { try { return fits(JSON.parse(localStorage.getItem('binder-' + k)), d); } catch { return d; } },
  set(k, v) { const key = 'binder-' + k, t = JSON.stringify(v); try { if (localStorage.getItem(key) === t) return true; localStorage.setItem(key, t); } catch { return false; } kept(key); return true; }, // whether it was saved
};

// Someone's very first visit: nothing looked at, nothing ticked. They're offered the tour (tour.js), until they take it or come back.
const fresh = !store.get('last', null);
export const offerTour = any => fresh && !any && !store.get('toured', false) ? '<button type="button" class="tourist" data-tour>New here? <b>Show me around</b></button>' : '';

// A picture, loaded once: a promise for the image, or for null if it isn't there. One that's late or missing is asked for at its other address too,
// and whichever comes first is taken. Late means: nothing at all came from its host for longer than this line needs for what's on its way (late.js), so a slow connection doesn't load things twice.
// A host that was late or away three times in a row comes second for the rest of the visit.
const heard = new Map(); // host → when its last picture came
const quiet = url => performance.now() - (heard.get(host(url)) ?? 0) > LATE;
const host = url => new URL(url).host, slips = new Map(), tired = url => (slips.get(host(url)) ?? 0) >= 3;
export const find = src => src.includes('#v=') ? stamped(src) : plain(src);
// A version with a stamp on the scan of another one. If the drawing doesn't work out, the plain scan will do.
async function stamped(src) { const at = src.indexOf('#v='), key = src.slice(at + 3), kit = lazy(() => import('../stamps.js')).then(m => { m.ahead(key)?.catch(() => {}); return m; }); kit.catch(() => {}); const i = await picture(src.slice(0, at)); if (!i) return null; try { return await (await kit).withStamp(i, key, picture); } catch { return i; } }
const plain = src => new Promise(done => {
  const twin = other(src), swap = twin && tired(src) && !tired(twin), [a, b] = swap ? [twin, src] : [src, twin];
  let open = b ? 2 : 1, late, second = false; const t0 = performance.now(), tries = [];
  const next = failed => { if (!late) return; clearTimeout(late); if (!failed && (!quiet(a) || performance.now() - t0 < lateAfter())) { late = setTimeout(next, LATE / 2); return; } late = 0; second = !failed; slips.set(host(a), (slips.get(host(a)) ?? 0) + 1); ask(b); };
  const ask = url => {
    const i = new Image(); i.crossOrigin = 'anonymous'; tries.push([url, i]); coming.add(url);
    i.onload = () => { coming.delete(url); heard.set(host(url), performance.now()); if (url === a && second) { alarm(); slips.delete(host(a)); }
      for (const [u, x] of tries) if (x !== i && !x.complete) { x.onload = x.onerror = null; coming.delete(u); x.src = ''; } // the other one isn't needed any more
      if (url === a && late) { clearTimeout(late); late = 0; if (!swap) slips.delete(host(a)); } done(i); };
    i.onerror = () => { coming.delete(url); if (!--open) done(null); else next(true); };
    i.src = url;
  };
  if (b) late = setTimeout(next, LATE);
  ask(a);
});
const loaded = new Map();
// The last few hundred are kept; older ones are in the browser's own cache.
export const picture = src => {
  if (src?.startsWith('paper:')) return S.paper?.picture(src) ?? Promise.resolve(null); // a paper card (paper.js)
  let p = loaded.get(src); if (p) loaded.delete(src); else p = find(src).then(i => { if (!i && loaded.get(src) === p) loaded.delete(src); p.image = i; return i; });
  loaded.set(src, p); if (loaded.size > 400) loaded.delete(loaded.keys().next().value); return p;
};

// One that's there already, or null.
export const gotten = src => loaded.get(src)?.image ?? null;

export const app = $('#app'), dlg = $('#card');
// view: home or binder. b: the open binder. spread: which pages of it. cols, rows: pockets on a page. prints: every version of a card, or one per card.
export const S = { view: 'home', b: null, spread: 0, cols: 3, rows: 3, prints: store.get('prints', true) !== false, prizes: store.get('prizes', false) === true, cond: ['nm', 'lp', 'any'].find(c => c === store.get('cond', 'mp')) ?? 'mp', mode: store.get('mode', 'pages') === 'list' ? 'list' : 'pages', sort: { by: 'date', dir: 1 }, card: null, busy: false, paper: null, poster: null };

// For what follows a finger, a part of the way with every picture: how many sixtieths of a second went by since the last one. part(k, n): what a step of k comes to in that time. So it's as fast on every screen.
export const sixtieths = () => { let last = 0; return now => { const n = last ? clamp((now - last) / (1000 / 60), 0, 8) : 1; last = now; return n; }; };
export const part = (k, n) => 1 - (1 - k) ** n;

// A spring from a to b. set(x) runs each frame; the promise resolves when it has settled. stop() ends it early.
export function spring(a, b, set, { k = 170, d = 26, v = 0, eps = .0015 } = {}) {
  let x = a, id, done;
  const p = new Promise(r => { done = r; });
  if (calm.matches) { set(b); done(); p.stop = () => {}; return p; }
  let last = performance.now();
  const step = now => {
    // Few frames a second must not mean slow motion: take the real time, in small steps.
    const dt = Math.min(.12, (now - last) / 1000), n = Math.max(1, Math.ceil(dt / .006)); last = now;
    for (let i = 0; i < n; i++) { v += (-k * (x - b) - d * v) * dt / n; x += v * dt / n; }
    const size = Math.max(1, Math.abs(b - a));
    if (Math.abs(x - b) < eps * size && Math.abs(v) < eps * 20 * size) { set(b); done(); return; }
    set(x); id = requestAnimationFrame(step);
  };
  id = requestAnimationFrame(step);
  p.stop = () => { cancelAnimationFrame(id); done(); };
  return p;
}
// Nobody has touched the page for a while: what only moves to look alive stops, until the next movement, touch or key. rest.with(f): f(true) then, f(false) after.
export const rest = { on: false, all: [], with(f) { this.all.push(f); } };
let touched = performance.now();
const doze = on => { if (rest.on !== on) { rest.on = on; for (const f of rest.all) f(on); } };
rest.wake = () => { touched = performance.now(); if (rest.on) doze(false); }; // moved without a touch (lean.js)
if (globalThis.addEventListener) { // the tests load this without a page
  // No ring around what has the focus until a key is used; a click or tap takes it away again.
  const root = document.documentElement; root.dataset.hand = ''; addEventListener('pointerdown', () => { root.dataset.hand = ''; }, { passive: true, capture: true }); addEventListener('keydown', () => { delete root.dataset.hand; }, { capture: true });
  for (const ev of ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'scroll', 'keydown', 'click', 'focusin']) addEventListener(ev, () => { touched = performance.now(); if (rest.on) doze(false); }, { passive: true, capture: true });
  setInterval(() => { if (performance.now() - touched > 45000) doze(true); }, 9000);
}
// Into the clipboard. Where the browser doesn't let a page do that, the old way: a text that's selected. host: the open window, or nothing in it can be selected.
export async function copyText(text, host = document.body) {
  try { await navigator.clipboard.writeText(text); return true; } catch { const was = document.activeElement, t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; host.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); was?.focus?.({ preventScroll: true }); return ok; }
}
export const play = (el, frames, o) => el.animate(frames, { fill: 'both', easing: 'cubic-bezier(.2,.8,.2,1)', ...o, duration: calm.matches ? 0 : o.duration, delay: calm.matches ? 0 : o.delay ?? 0 });

// Brings what's chosen in a row that slides to its left edge, as far as the row goes. On wide screens it goes to the middle.
export function lead(el, smooth = true) {
  const row = el?.parentNode; if (!row || row.scrollWidth <= row.clientWidth + 1) return;
  const at = el.offsetLeft - row.firstElementChild.offsetLeft; row.scrollTo({ left: app.clientWidth < 860 ? at : at - (row.clientWidth - el.offsetWidth) / 2, behavior: smooth && !calm.matches ? 'smooth' : 'auto' });
}

// For screen readers: what has changed while the focus stays where it is. The region is there before its text, and inside the open card while that covers everything else.
let telling;
export function tell(text, ms = 300) {
  clearTimeout(telling); telling = setTimeout(() => {
    const host = dlg.open ? dlg : document.body; let el = $(':scope > .tell', host);
    if (!el) { el = document.createElement('p'); el.className = 'sr tell'; el.setAttribute('role', 'status'); host.append(el); }
    setTimeout(() => { el.textContent = typeof text === 'function' ? text() : text; }, 80);
  }, ms);
}

const line = d => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export const icon = { close: line('M5 5l14 14M19 5L5 19'), prev: line('M20 12H4m6-6.5L3.5 12l6.5 6.5'), next: line('M4 12h16m-6-6.5l6.5 6.5-6.5 6.5') };
