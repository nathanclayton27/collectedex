// Every set by year (sets.html). The strips are in the page already (build/years.js); this opens and closes them, fetches the pictures of the open one, says how much of each set someone has, and shows a set up close.
// The address says what's open: sets#2004, and sets#2004/hidden-legends for a set, so Back, a reload and a shared link find it again.
import { lazy } from './get.js';
import { $, $$, calm, clamp, count, esc, ownSwipe, picture, play } from './app/base.js';
import { getJson, have, store } from './pages.js';
import { address, large } from './pictures.js';

const rows = $('#years'), els = [...rows.children], rail = matchMedia($('link[href$="years-rail.css"]').media), at = els.map(e => e.dataset.y), slug = a => a.getAttribute('href').split('/').pop();
let open = els.findIndex(e => e.classList.contains('on')), settled = 0, said = 0, own = null;

// ── the strips ── later: a mouse on its way across opens many of them. Only the one it stays on fetches pictures and goes into the address.
function show(i, focus) {
  i = clamp(i, 0, els.length - 1); if (i === open || !els.length) return; const was = els[open]; open = i;
  for (const [k, e] of els.entries()) { const d = Math.abs(k - i), b = $('.yr', e), inn = $('.inn', e); e.classList.toggle('on', !d); e.classList.toggle('far', d > 4); e.style.setProperty('--d', Math.min(d, 6)); b.setAttribute('aria-expanded', String(!d)); b.tabIndex = d ? -1 : 0; inn.inert = !!d; if (!d) inn.hidden = false; }
  setTimeout(() => { for (const e of els) if (!e.classList.contains('on')) $('.inn', e).hidden = true; }, 260); // once the last one has faded
  if (focus) $('.yr', els[i]).focus({ preventScroll: true });
  clearTimeout(settled); settled = setTimeout(dress, 160); clearTimeout(said); said = setTimeout(() => { if (!box.open) history.replaceState(history.state, '', `#${at[open]}`); }, 350); return was;
}
// ── pictures ── Only of the open year, and only what this window shows: with strips a year of up to eight sets has a card and a logo for each, otherwise there's one of the two.
const put = (host, src, cls = '') => { if (!host || !src || $('img', host) || !host.checkVisibility()) return null; const i = new Image(); i.crossOrigin = 'anonymous'; i.alt = ''; i.decoding = 'async'; i.className = cls; i.onload = () => i.classList.add('in'); i.src = src; host.append(i); return i; };
// A picture as behind frosted glass: a few points of it, livelier and darker, enlarged in steps. A blur in the styles would be worked out anew for every frame while the strips move, which takes Safari ten times as long.
async function soft(host, src, lively, light) {
  const img = await picture(src); if (!img || !host.isConnected || $('.art', host)) return; const step = (from, w, h, crop = [0, 0, from.width, from.height]) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = h; g.imageSmoothingQuality = 'high'; g.drawImage(from, ...crop, 0, 0, w, h); return c; };
  const W = img.naturalWidth, H = img.naturalHeight, few = step(step(img, 72, 72, [W * .08, H * .1, W * .84, H * .55]), 9, 9), g = few.getContext('2d'); let d; try { d = g.getImageData(0, 0, 9, 9); } catch { return; }
  for (let i = 0; i < d.data.length; i += 4) { const [r, g2, b] = d.data.subarray(i, i + 3), gray = .213 * r + .715 * g2 + .072 * b; for (let j = 0; j < 3; j++) d.data[i + j] = (gray + (d.data[i + j] - gray) * lively) * light; } g.putImageData(d, 0, 0);
  const c = [18, 36, 72, 144].reduce((c, n) => step(c, n, n), few); c.className = 'art'; c.setAttribute('aria-hidden', 'true'); host.prepend(c); play(c, [{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
}
function dress() {
  if (!els.length) return; const e = els[open], tiles = $$('.tile', e);
  for (const a of tiles) {
    // A logo that doesn't come: the set's name takes its place, on a phone its card.
    const i = put($('.lo', a), a.dataset.l); if (i) i.onerror = () => { i.remove(); a.classList.add('bare'); put($('.cv', a), address(a.dataset.c)); };
    const c = put($('.cv', a), address(a.dataset.c)); if (c) c.onerror = () => c.remove();
  }
  // Behind it all the art of the largest set, blurred. With strips that's one of the pictures above anyway; on a rail the colors do.
  if (!rail.matches && !e.classList.contains('many') && !$('.art', e)) { const top = tiles.filter(a => a.dataset.c).sort((a, b) => b.dataset.n - a.dataset.n)[0]; if (top) soft($('.inn', e), address(top.dataset.c), 1.8, .4); }
  ends();
}
rail.addEventListener('change', dress);
// On a small phone a year with very many sets is longer than its place: it fades out at the bottom as long as there's more. thin: so many years that the far ones need smaller figures.
const ends = () => { rows.classList.toggle('thin', rail.matches && rows.clientHeight / els.length < 15); const l = $('.tiles', els[open]); l.classList.toggle('more', l.scrollHeight - l.clientHeight - l.scrollTop > 6); };
rows.addEventListener('scroll', ends, { capture: true, passive: true }); addEventListener('resize', ends);

// A mouse opens what it's over. A finger opens with a tap, or by sliding along the years. Keys: the arrows.
rows.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !(e.movementX || e.movementY)) return; const s = e.target.closest('.strip'); if (s && (!rail.matches || e.target.closest('.yr'))) show(els.indexOf(s)); });
let slide = null, down = 0; // what a finger opened on the way down stays open, even if the years have moved under it by the time it lets go
ownSwipe(rows); rows.addEventListener('pointerdown', e => { const s = e.target.closest('.yr')?.closest('.strip'); if (e.pointerType === 'mouse' || !s) return; if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId); slide = { i: els.indexOf(s), x: e.clientX, y: e.clientY, id: e.pointerId }; show(slide.i); down = performance.now(); });
addEventListener('pointermove', e => { if (slide?.id === e.pointerId) show(slide.i + Math.round((rail.matches ? (e.clientY - slide.y) / rows.clientHeight : (e.clientX - slide.x) / rows.clientWidth) * els.length)); }, { passive: true });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (slide?.id !== e.pointerId) return; down = performance.now(); slide = null; });
rows.addEventListener('click', e => {
  const a = e.target.closest('.tile'); if (a) { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); return look(a); }
  const s = e.target.closest('.yr')?.closest('.strip'); if (s && (!e.detail || performance.now() - down > 900)) show(els.indexOf(s));
});
rows.addEventListener('keydown', e => { const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, PageDown: 5, PageUp: -5, Home: -99, End: 99 }[e.key]; if (!by || !e.target.closest('.yr') || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); show(open + by, true); });

// ── one set up close ── Its best-known card, its logo, its date and how far someone is. A tap on it opens its binder.
const box = Object.assign(document.createElement('dialog'), { id: 'oneset' }); box.setAttribute('aria-labelledby', 'set-name'); document.body.append(box); let last = null;
const owned = a => { const r = own?.get(slug(a)); return !r?.have ? 'None of them yet' : r.have === r.cards ? 'You have all of them' : `You have ${count(r.have)} of ${count(r.cards)}`; };
function draw(a) {
  const { l, c, w, e, n, v } = a.dataset, soon = !!$('.soon', a), name = $('.tx b', a).textContent, pic = address(c), r = own?.get(slug(a)), row = (k, x) => x ? `<div><dt>${k}</dt><dd>${esc(x)}</dd></div>` : '';
  box.innerHTML = `<div class="back2" style="--a:${a.closest('.strip').style.getPropertyValue('--a')}"></div><div class="scr"><div class="one">${pic ? `<div class="big"><img crossorigin="anonymous" src="${esc(pic)}" alt=""></div>` : ''}<div class="told">${l ? `<img class="logo" crossorigin="anonymous" src="${esc(l)}" alt="">` : ''}<h2 id="set-name">${esc(name)}</h2><dl>${row(soon ? 'Comes out' : 'Came out', w)}${row('Series', e)}${row(soon ? 'Cards known so far' : 'Cards', count(+n))}${row('All versions', v && count(+v))}</dl>${own ? `<p class="mine">${owned(a)}<i style="--v:${r ? r.have / r.cards * 100 : 0}"></i></p>` : ''}<a class="go" href="${esc(a.getAttribute('href'))}">Open the binder<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 5.500l6.500 6.500-6.500 6.500"/></svg></a></div></div></div><button type="button" class="x" aria-label="Close"></button>`;
  const back = $('.back2', box); if (pic) soft(back, pic, 1.5, .34); for (const i of $$('img', box)) i.onerror = () => i.remove();
  // Large and sharp where it's shown large.
  const big = $('.big', box); if (big && big.clientWidth * devicePixelRatio > 330) { const i = new Image(); i.crossOrigin = 'anonymous'; i.alt = ''; i.onload = () => big.append(i); i.src = large(c); }
}
function look(a, quiet) {
  if (box.open) return; last = a; if (!quiet) history.pushState({ set: 1 }, '', `#${at[open]}/${slug(a)}`); box.showModal(); draw(a); $('.go', box).focus({ preventScroll: true });
  if (!calm.matches) play($('.one', box), [{ transform: 'perspective(1200px) translateY(30px) scale(.86) rotateX(14deg)' }, { transform: 'none' }], { duration: 480, fill: 'none', easing: 'cubic-bezier(.16,.9,.24,1)' });
}
// Closed by hand: the entry in the browser's history goes with it. After a shared link there's none, so only the address changes.
const off = () => { if (history.state?.set) history.back(); else { history.replaceState(null, '', `#${at[open]}`); box.close(); } };
box.addEventListener('click', e => { if (e.target.closest('.x') || !e.target.closest('.one')) off(); }); box.addEventListener('cancel', e => { e.preventDefault(); off(); }); box.addEventListener('close', () => last?.focus({ preventScroll: true }));
// What the address says. An unknown year or set leaves the page as it is.
function read() {
  const [, y, s] = location.hash.match(/^#(\w+)(?:\/([\w-]+))?$/) ?? [], i = at.indexOf(y), a = i >= 0 && s ? $$('.tile', els[i]).find(a => slug(a) === s) : null;
  if (i >= 0) show(i); if (box.open && slug(last) !== s) box.close(); if (a) look(a, true);
}
addEventListener('popstate', read);

// ── how much of each someone has ── counted as on "My collection" (tally.js). Without cards there's nothing to say, and nothing to load.
let turn = 0;
async function rings() {
  const ids = have.list(), t = ++turn; if (!ids.length) { own = null; for (const x of $$('.ring,.has', rows)) x.remove(); rows.classList.remove('owns'); return; }
  try {
    const [{ collect }, all] = await Promise.all([lazy(() => import('./tally.js')), getJson('data/all.json')]); if (t !== turn) return; const tiles = $$('.tile', rows), got = collect({ all, sets: tiles.map(a => ({ slug: slug(a) })), eras: [], pokemon: [], ids, prizes: store.get('binder-prizes') === 'true' });
    own = new Map(got.sets.map(r => [r.key.slice(4), r])); rows.classList.add('owns');
    for (const a of tiles) { const r = own.get(slug(a)), full = r && r.have === r.cards; $('.ring', a)?.remove(); $('.has', a)?.remove(); a.insertAdjacentHTML('beforeend', `<i class="ring${full ? ' full' : ''}" style="--v:${r ? Math.max(3, r.have / r.cards * 100) : 0}"></i>`); $('.tx', a).insertAdjacentHTML('beforeend', `<span class="sr has">. ${owned(a)}</span>`); }
    ends(); if (box.open) draw(last);
  } catch (e) { console.warn(e); }
}
have.watch(rings);

// The first one stands open from the start, without unfolding.
if (location.hash) read(); dress(); rings(); window.fits = true;
