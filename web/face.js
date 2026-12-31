// Flipbook: one face through all the cards of a Pokémon. They lie on each other so that the two eyes are always in the same place; one pulls along the years, lets it run, or stops and looks at the whole card. The page is face/<Pokémon> (build/face.js).
// What it works out is in faceplan.js, the cards on the screen are in facepile.js, the video in facefilm.js.
import { getFile, lazy } from './get.js';
import { getJson, have, lost } from './pages.js';
import { address, large, marked } from './pictures.js';
import { $, $$, calm, clamp, esc, find, ownSwipe, play, rest } from './app/base.js';
import { pause, smooth, STEP, wanted, yearMarks } from './faceplan.js';
import { drawCard, pile } from './facepile.js';

globalThis.fits = true; try { sessionStorage.removeItem('binder-again'); } catch {} // the scripts fit together (build/again.js)
const PULL = 44, KEEP = 20, svg = (d, w = 20) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`; // PULL: so many pixels to the next card
const ICON = { whole: svg('M4 9.500V4h5.500M20 9.500V4h-5.500M4 14.500V20h5.500M20 14.500V20h-5.500'), face: svg('M20 12H4.500M11 5.500L4.500 12l6.500 6.500'), stop: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/></svg>', run: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M8 4.500v15l12-7.500z"/></svg>' };
const stage = $('.f-stage'), box = $('.f-pile', stage), track = $('.f-track', stage), thumb = $('i', track), go = $('.f-go', stage), see = $('.f-whole', stage), on = $('.f-on', stage), which = $('.f-which'), back = $('.f-back'), said = $('.f-say', stage), slug = document.body.dataset.face;
const lies = pile(box), soft = document.createElement('canvas'), wash = soft.getContext('2d'); soft.width = 40; soft.height = 28; soft.className = 'f-soft-back'; box.before(soft);

let all = [], list = [], mine = false, n = 0; // the cards, those in the film now, and whether that's only someone's own
let at = 0, want = null, runs = false, hold = 0, waits = 0, dir = 1, sweep = false, whole = false, place = null, shown = -1, W = 0, H = 0, seen = true, calmly = calm.matches;
const card = j => list[((j % n) + n) % n], quick = () => calmly;

// ── the pictures ── A small and a large one for each card, as everywhere on the site: a late one is asked for at its other address too (base.js). Only what's about to be seen is asked for, a few at a time.
// The very first one comes alone: on a slow line it would share it with three large ones, and the page stays dark for so long. If it takes its time, they're asked for too.
const coming = new Set(); let used = 0, alone = true;
const small = c => marked(address(c.img), c.st), full = c => marked(large(c.img), c.st);
function load() {
  if (!n) return; const now = ((Math.round(at) % n) + n) % n, going = want === null ? now : clamp(Math.round(want), 0, n - 1), l = wanted({ at: sweep || Math.abs(going - now) > 3 ? going : now, n, dir, sweep, loop: runs });
  for (const [i, big] of l) {
    if (coming.size >= (alone ? 1 : sweep ? 8 : 4)) return; const c = list[i], k = big ? 'big' : 'small', id = `${c.id}${k}`; if (c[k] !== undefined || coming.has(id) || big && c.lacks) continue;
    coming.add(id); if (alone) setTimeout(() => { if (alone) { alone = false; load(); } }, 1200); find(big ? full(c) : small(c)).then(async img => { await img?.decode?.().catch(() => {}); return img; }, () => null).then(img => {
      coming.delete(id); alone = false; c[k] = img; if (big && !img) c.lacks = true; if (big) { c.used = ++used; tidy(); } if (c.small === null && (c.big === null || c.lacks)) without(c); wake(); load();
    });
  }
}
// The large ones that were on the screen longest ago go again. The browser has them in its cache if they're needed once more.
function tidy() { const l = all.filter(c => c.big).sort((a, b) => b.used - a.used); for (const c of l.slice(KEEP)) c.big = undefined; }
// A card whose picture isn't to be had anywhere is left out, rather than shown empty.
function without(c) { c.gone = true; if (!list.includes(c)) return; if (list.length < 2) { sorry(); return; } const now = card(Math.round(at)); take(mine, now === c ? null : now); }
const imageOf = c => c.big || c.small || null;

// Pictures go into the pile one at each frame, the one that's looked at first: drawing them is the only thing here that takes the browser a moment. While it runs that's done when a card lies still, not while the next one comes.
function fill(k) {
  const need = [k, k + dir, k + 1, k - 1, k + 2, k - 2, k - 3, k - 4, k - 5, k - 6, ...(runs ? [k + 3] : [])]; let more = false, left = 1;
  for (const j of need) {
    if (j < 0 || !runs && j >= n) continue; const c = card(j), i = imageOf(c); if (!i || lies.has(j, !!c.big)) continue;
    if (!left) { more = true; break; } if (sweep && j !== k && !lies.has(j) && Math.abs((want ?? at) - at) > 2) continue; // going fast: only what's on top
    lies.put(j, c.e, i, !!c.big, k); if (c.big) c.used = ++used; left--;
  }
  return more;
}
// The color behind it all, from the card on top: so small that it's soft by itself.
let washed = 0; function tint(c) { const i = c && imageOf(c); if (!i) return; const w = i.naturalWidth || i.width, h = i.naturalHeight || i.height; wash.imageSmoothingQuality = 'high'; if (!c.tiny) { const t = c.tiny = document.createElement('canvas'); t.width = 10; t.height = 7; const g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, w * .1, h * .12, w * .8, h * .36, 0, 0, 10, 7); } wash.globalAlpha = quick() ? 1 : .14; wash.drawImage(c.tiny, 0, 0, 40, 28); }

// ── every picture on the screen ── Only while something changes.
let last = 0, going = false;
const wake = () => { if (!going && seen && n && place) { going = true; last = 0; requestAnimationFrame(frame); } };
function frame(now) {
  if (!seen) { going = false; return; } const dt = last ? Math.min(.08, (now - last) / 1000) : 1 / 60; last = now; const was = at;
  if (runs) forward(dt * 1000);
  else if (want !== null) { const d = want - at; if (Math.abs(d) < .004 || quick()) { at = want; if (Number.isInteger(at)) { want = null; settled(); } } else at += d * (1 - Math.exp(-dt * 13)); }
  if (at !== was) dir = at > was ? 1 : -1; const k = Math.floor(at + 1e-6), more = runs && at > k && lies.has(k + 1) || fill(k), r = lies.show({ k, next: smooth((at - k - .2) / .6), whole, dt: quick() ? 0 : dt });
  if (r.top !== null) { if (r.top !== shown) { say(r.top); washed = 45; } stage.classList.add('there'); } if (washed) { washed--; tint(card(shown)); }
  const i = ((at % n) + n) % n; thumb.style.transform = `translateX(${((i > n - 1 ? i > n - .5 ? 0 : n - 1 : i) + .5) / n * track.clientWidth}px)`;
  if (at !== was || more) load(); foil(!runs && want === null && !r.moving && whole && r.top !== null && lies.has(r.top, !card(r.top).lacks));
  if (runs || want !== null && want !== at || r.moving || more || washed) requestAnimationFrame(frame); else going = false;
}
// It goes on only to a card that's there: in full, or after a moment with its small picture.
function forward(ms) {
  const k = Math.floor(at + 1e-6), i = k % n; hold += ms; if (at === k && hold < pause(i, n)) return; const c = card(k + 1);
  if (at === k) { if (!lies.has(k)) { hold = 0; return; } if (i === n - 1 && rest.on) { stop(); return; } if (!lies.has(k + 1, !c.lacks)) { waits += ms; if (waits < 900 || !lies.has(k + 1)) return; } } // rest: nobody has touched the page for a while
  waits = 0; if (quick()) { at = k + 1; hold = 0; return; } at = Math.min(k + 1, Math.max(at, k) + ms / STEP); if (at >= k + 1) { at = k + 1; hold = 0; }
}

// ── what it says ──
function say(top) {
  shown = top; const i = ((top % n) + n) % n, c = list[i]; $('b', said).textContent = c.y; $('p', said).innerHTML = `<span><strong>${esc(c.name)}</strong> ${esc(c.no)}</span><span>${esc(c.set)}</span><span>${c.by ? `Drawn by ${esc(c.by)}` : ''}</span>`; on.href = `pokemon/${slug}?card=${encodeURIComponent(c.id)}`; few();
  track.setAttribute('aria-valuenow', i + 1); track.setAttribute('aria-valuetext', [c.y, `${c.name} ${c.no}`.trim(), c.set].join(', ')); $('.now', track)?.classList.remove('now'); $('.f-ticks', track).children[i]?.classList.add('now');
}
// On a phone very long names, more than four lines of them, are written smaller: they'd reach into the card.
function few() { const p = $('p', said); p.classList.remove('many'); if (stage.classList.contains('slim') && p.firstChild && p.firstChild.getBoundingClientRect().top < p.getBoundingClientRect().top - 22) p.classList.add('many'); }
const label = () => { go.innerHTML = runs ? ICON.stop : ICON.run; go.setAttribute('aria-label', runs ? 'Stop' : 'Let it run'); see.innerHTML = whole ? `${ICON.face}Back to the face` : `${ICON.whole}See the whole card`; on.hidden = !whole; back.setAttribute('aria-label', whole ? 'Back to the face' : 'Back'); document.body.classList.toggle('whole', whole); };
const settled = () => { sweep = false; keep(); load(); };
// What's needed to be at the same card again after a reload, or after Back from its binder.
const keep = () => { if (!n) return; try { history.replaceState({ ...history.state, face: { id: card(Math.round(want ?? at)).id, whole, mine } }, ''); } catch {} };

// ── going along ──
// While it runs, places are counted on without end. Somebody takes over: back to 0 to n.
function hand() { if (runs || at >= n) { const by = Math.floor(at / n) * n; if (by) { lies.shift(by); at -= by; shown -= by; } } runs = false; hold = waits = 0; }
function stop() { hand(); want = clamp(Math.round(at), 0, n - 1); label(); keep(); wake(); }
function run() { if (whole) close(); hand(); want = null; at = clamp(Math.round(at), 0, n - 1); if (at === n - 1) again(); runs = true; dir = 1; hold = quick() ? -500 : 0; label(); load(); wake(); }
const again = () => { at = 0; shown = -1; };
function to(x, fast = false) { if (!n) return; if (runs || at >= n) { hand(); label(); } want = clamp(x, 0, n - 1); if (Math.abs(want - at) > .5) dir = want > at ? 1 : -1; sweep = fast; load(); wake(); }
const step = d => to(clamp(Math.round(want ?? at) + d, 0, n - 1));

function open(push = true) { if (whole || !n) return; hand(); want = clamp(Math.round(at), 0, n - 1); if (push) { keep(); try { history.pushState({ ...history.state, face: { ...history.state?.face, whole: true }, over: true }, ''); } catch {} } whole = true; label(); wake(); }
// It has a step of its own in the browser's history, so the phone's Back closes it too.
function close(popped = false) { if (!whole) return; whole = false; foil(false); label(); if (!popped && history.state?.over) { away = card(Math.round(want ?? at)).id; history.back(); } wake(); }
let away = null; addEventListener('popstate', () => {
  if (history.state?.film && !$('.f-video')) { history.back(); return; } // Forward: that window is closed, its video gone
  const s = history.state?.face; if (away) { away = null; keep(); return; } if (!s || !n) return; if (whole && !s.whole) { close(true); keep(); return; }
  if (!!s.mine !== mine) take(!!s.mine); const i = list.findIndex(c => c.id === s.id); if (i > -1) { to(i); at = want; } if (s.whole) open(false); wake();
});

// The card's own foil, once it lies there whole. It comes from the binders and is only loaded for this.
let shine = null, turn = 0, kit = null; const kits = () => kit ??= Promise.all([lazy(() => import('./games/foil.js')), lazy(() => import('./app/data.js')), getJson(`data/face/cards/${slug}.json`)]).catch(e => { kit = null; throw e; });
function foil(want) {
  const c = want ? card(shown) : null; if (shine?.c === c && c || !c && !shine) return; turn++; if (shine) { const old = shine; shine = null; old.f?.stop(); old.el.remove(); } if (!c) return;
  const me = shine = { c, el: document.createElement('div'), f: null }, my = turn; me.el.className = 'f-foil'; Object.assign(me.el.style, { left: `${place.x - place.w / 2}px`, top: `${place.y - place.w * 88 / 126}px`, width: `${place.w}px` });
  kits().then(([m, { asCards }, cards]) => { if (my !== turn) return; const [x] = asCards(cards.filter(q => q.id === c.id)); if (!x || !x.foil) return; box.append(me.el); me.f = m.foil(me.el, x); (function there(k) { if (my !== turn) return; if (me.f.on) me.el.classList.add('in'); else if (k) setTimeout(there, 90, k - 1); })(90); }).catch(e => console.warn(e));
}

// ── which cards ──
const own = () => { const l = new Set(have.list().map(id => parseInt(id))); for (const c of all) c.mine = [parseInt(c.id), ...(c.also ?? [])].some(p => l.has(p)); return all.filter(c => c.mine && !c.gone).length; };
function take(only, keepAt = null) {
  mine = only; list = all.filter(c => !c.gone && (!only || c.mine)); n = list.length; lies.clear(); const i = keepAt ? list.indexOf(keepAt) : -1; at = Math.max(0, i); want = null; hold = waits = 0; shown = -1; if (whole) close();
  $('.f-ticks', track).innerHTML = list.map((c, i) => `<s class="${i && list[i - 1].y === c.y ? '' : 'first'}${c.mine ? ' mine' : ''}" style="left:${(i + .5) / n * 100}%"></s>`).join(''); track.style.setProperty('--n', n); track.setAttribute('aria-valuemax', n); marks(); choices(); load(); wake();
}
const marks = () => { if (n) $('.f-marks', track).innerHTML = yearMarks(list.map(c => c.y), track.clientWidth).map(([, y, x]) => `<span style="left:${x}px">${y}</span>`).join(''); };
function choices() { const k = all.filter(c => c.mine && !c.gone).length; which.hidden = k < 2; if (k < 2) return; const now = which.contains(document.activeElement) ? document.activeElement.dataset.k : null; which.innerHTML = [['all', `All ${all.filter(c => !c.gone).length}`, !mine], ['mine', `Only yours, ${k}`, mine]].map(([k, t, on]) => `<button type="button" data-k="${k}" aria-pressed="${on}">${t}</button>`).join(''); if (now) $(`[data-k=${now}]`, which).focus(); }
which.addEventListener('click', e => { const k = e.target.closest('button')?.dataset.k; if (!k || (k === 'mine') === mine) return; take(k === 'mine'); if (!quick()) run(); label(); keep(); });
const changed = () => { const k = own(), now = card(Math.round(at)); if (mine && k < 2) take(false, now); else if (mine) take(true, now); else { for (const [i, s] of $$('.f-ticks s', track).entries()) s.classList.toggle('mine', !!list[i]?.mine); choices(); } }; have.watch(() => n && changed());

// ── where everything is ── How wide the whole card gets, and where the eyes lie, for every size of window.
function measure() {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; const slim = h >= w && w < 1180, roomy = slim && w >= 600, low = h < 520; stage.classList.toggle('slim', slim); stage.classList.toggle('roomy', roomy); const foot = stage.getBoundingClientRect().bottom - $('b', said).getBoundingClientRect().top + (slim && !roomy ? 18 : 0) /* one more line of words */, head = $('.f-head').getBoundingClientRect().height; W = w; H = h;
  // slim: a phone or a tablet, upright. The words are at the bottom, the card above them. Else they're at the left, and the card beside them.
  const top = slim ? head + 8 : low ? 10 : Math.max(24, head * .5), room = slim ? h - top - foot - 10 : h - top - (low ? 74 : 104), wide = slim ? w * (roomy ? .74 : .86) : w * .42, cw = Math.max(120, Math.min(wide, room / (88 / 63))), cx = slim ? w / 2 : w * (low ? .6 : .57);
  place = { cx, cy: slim ? h * .37 : h * .43, apart: slim ? clamp(w * .128, 43, roomy ? 86 : 62) : low ? clamp(h * .128, 38, 53) : clamp(w * .05, 53, 77), x: cx, y: top + cw * 88 / 126 + Math.max(0, (room - cw * 88 / 63) / 2), w: cw };
  lies.lay(place, Math.min(devicePixelRatio || 1, 3)); lies.again(j => imageOf(card(j))); marks(); few(); if (shine) foil(false); wake();
}

// ── a hand on it ── On the years: where the finger is. On the picture: a card for every few pixels, and a push goes on a little. A tap: the whole card.
const grab = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch {} }; // the finger may be gone again
track.addEventListener('pointerdown', e => {
  if (e.button || !n) return; grab(track, e); if (whole) close(); const go = x => { const r = track.getBoundingClientRect(); to((x - r.left) / r.width * n - .5, true); }; go(e.clientX); stage.classList.add('pulls');
  const move = m => go(m.clientX), end = () => { track.removeEventListener('pointermove', move); stage.classList.remove('pulls'); want = clamp(Math.round(want ?? at), 0, n - 1); load(); wake(); }; track.addEventListener('pointermove', move); for (const t of ['pointerup', 'pointercancel']) track.addEventListener(t, end, { once: true });
});
let from = null; ownSwipe(box); ownSwipe(track);
box.addEventListener('pointerdown', e => { if (e.button || !e.isPrimary || !n) return; from = { x: e.clientX, y: e.clientY, at, moved: false, v: 0, t: e.timeStamp, last: e.clientX }; grab(box, e); });
box.addEventListener('pointermove', e => {
  if (!from) return; const d = e.clientX - from.x; if (!from.moved) { if (Math.abs(d) < 7 || Math.abs(d) < Math.abs(e.clientY - from.y)) return; from.moved = true; from.x += Math.sign(d) * 7; if (whole) close(); hand(); label(); from.at = at; stage.classList.add('pulls'); }
  const ms = Math.max(1, e.timeStamp - from.t); from.v = from.v * .6 + (e.clientX - from.last) / ms * .4; from.last = e.clientX; from.t = e.timeStamp; to(from.at + (e.clientX - from.x) / PULL);
});
const letGo = (e, tap) => { if (!from) return; const f = from; from = null; stage.classList.remove('pulls'); if (f.moved) { const v = e.timeStamp - f.t < 80 ? f.v : 0; to(clamp(Math.round((want ?? at) + clamp(v * 170 / PULL, -9, 9)), 0, n - 1)); } else if (tap) whole ? close() : open(); };
box.addEventListener('pointerup', e => letGo(e, Math.hypot(e.clientX - from?.x, e.clientY - from?.y) < 10)); box.addEventListener('pointercancel', e => letGo(e, false));
// The wheel goes along the years too. At the last card the page goes on to the list below, but only for someone who has let go of the wheel there for a moment: nobody gets there by turning on.
let wheeled = 0, pushed = 0, passes = false, lands = 0; for (const el of [stage, $('.f-head')]) el.addEventListener('wheel', e => { // the line at the top lies on the stage, but isn't in it
  if (e.ctrlKey || e.metaKey || e.target.closest('.f-video')) return; if (!n) { if (wait.hidden) e.preventDefault(); return; } const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1); if (!d) return; const rests = performance.now() - pushed, fresh = rests > 220; pushed = performance.now();
  if (fresh) passes = Math.abs(e.deltaY) >= Math.abs(e.deltaX) && (scrollY > 2 || d > 0 && !runs && rests > 600 && Math.round(want ?? at) >= n - 1); if (passes) return; e.preventDefault(); if (fresh) { hand(); label(); wheeled = Math.round(want ?? at); } wheeled = clamp(wheeled + d / 100, 0, n - 1); to(wheeled); clearTimeout(lands); lands = setTimeout(() => { if (!runs) to(Math.round(wheeled)); }, 160);
}, { passive: false });
addEventListener('keydown', e => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !n || $('.f-video') || e.target.closest('.f-text,.f-which')) return; const slider = e.target === track, d = { ArrowRight: 1, ArrowLeft: -1, ...(slider && { ArrowUp: 1, ArrowDown: -1, PageUp: 5, PageDown: -5, Home: -1e4, End: 1e4 }) }[e.key];
  if (d) { e.preventDefault(); if (runs) stop(); step(d); } else if (e.key === 'Escape' && whole) { e.preventDefault(); close(); } else if (e.key === ' ' && !e.target.closest('button,a')) { e.preventDefault(); runs ? stop() : run(); } else if (e.key === 'Enter' && (slider || e.target === document.body)) { e.preventDefault(); whole ? close() : open(); }
});
go.addEventListener('click', () => runs ? stop() : run()); see.addEventListener('click', () => whole ? close() : open());
// The way back: out of the whole card first, then to where someone came from within the site, or else to all faces.
back.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; if (whole) { e.preventDefault(); close(); } else if (history.length > 1 && document.referrer.startsWith(location.origin + '/')) { e.preventDefault(); history.back(); } });
on.addEventListener('click', keep);

// ── the video ── Only where the browser can record one.
const film = $('.f-film', stage); film.addEventListener('click', async () => {
  if (film.disabled || !n) return; stop(); film.disabled = true;
  try { const m = await lazy(() => import('./facefilm.js'), true); await m.start({ host: stage, name: all.name, slug, list, picture: async c => c.big || await find(full(c)) || c.small || await find(small(c)) }); } catch (e) { console.error(e); } finally { film.disabled = false; film.focus({ preventScroll: true }); wake(); }
});

// ── the start ──
const wait = $('.f-wait', stage); function sorry() { wait.hidden = false; wait.textContent = lost('The cards didn’t load. Please reload the page.'); }
new ResizeObserver(() => measure()).observe(stage); calm.addEventListener('change', () => { calmly = calm.matches; if (runs && calmly) stop(); });
new IntersectionObserver(l => { seen = l.at(-1).isIntersecting; wake(); }).observe(stage);
document.fonts?.ready.then(() => measure());
export const ready = getFile(`data/face/${slug}.json`, r => r.json()).then(d => {
  all = Object.assign(d.cards, { name: d.name }); own(); if (history.state?.film) history.back(); /* loaded anew while the window with the video was open */ const s = history.state?.face, was = s && all.find(c => c.id === s.id); label(); film.hidden = !(globalThis.MediaRecorder && HTMLCanvasElement.prototype.captureStream && ['video/mp4', 'video/webm'].some(t => MediaRecorder.isTypeSupported(t)));
  measure(); take((s ? !!s.mine : location.hash === '#mine') && all.filter(c => c.mine).length > 1, was); if (was) { if (s.whole) open(false); } else if (!calmly) run(); label();
}).catch(e => { console.error(e); sorry(); });
addEventListener('pageshow', e => { if (e.persisted) { have.list(); wake(); } });
