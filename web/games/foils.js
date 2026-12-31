// Mixed-Up Foils: the foils of six cards are on the wrong cards. Put each one back. After a check the ones that are right turn green and stay.
// The puzzles are made ahead (build/games-light.js says how): { cards: six ids, at: which card's foil lies on each of them at the start, sure: the one that's plain to see, foils: the name of each one's foil, face: where a card's own scan shows its foil already, the same card without foil, whose scan is taken instead }.
import { esc, ownSwipe, play, rest } from '../app/base.js';
import { painter } from './foils-gl.js';
import { LETTERS, pointsOf, revive, rightOf, stays, why } from './foils-rules.js';

export const LOUD = 1.5; // how much stronger the foil is on the small cards than on the site’s: one has to see at a glance what it is (tools that measure the puzzles take the same)
export const how = '<p>Every card wears the foil of another one. Tap two cards to swap their foils.</p><p>You have three checks. Foils that are right turn green and stay.</p><p>Hold a card to see it large.</p>';
const HOLD = 420; // ms until a card counts as held
export { score } from './foils-rules.js';

export function start(stage, env) {
  const { calm, puzzle: P } = env, cards = P.cards.map((id, i) => { const c = env.card(id), f = P.face?.[i] ? env.card(P.face[i]) : null; return f ? { ...c, img: f.img, big: f.big } : c; }), s = revive(env.kept, P.at), N = 6; let foils = null, items = [], cols = 3, sel = -1, busy = false, drawn = '', ratio = Math.min(devicePixelRatio || 1, innerWidth < 720 ? 3 : 2), slow = 0, share = N, turn = 0, look = 0, stopped = false, frame = 0, large = null; // foils: what's known about each
  const art = painter({ picture: c => env.image(c, 'large').then(i => i ?? env.image(c, 'small')) }), can = art.on(), $ = q => stage.querySelector(q); env.backdrop?.(cards[P.sure ?? 0]);
  stage.innerHTML = `<div class="f-board"><div class="f-cards" role="group" aria-label="Six cards"></div></div><div class="f-side"><p class="f-say" aria-live="polite"></p><ol class="f-log" aria-label="Your checks"></ol><div class="f-do"><span></span><button type="button" class="big">Check</button></div></div><div class="f-end" hidden></div>`; stage.classList.toggle('f-went', s.log.length > 0 || s.at.some((k, i) => k !== P.at[i])); // from the first swap on a phone has no line above the checks
  const board = $('.f-board'), many = $('.f-cards'), log = $('.f-log'), left = $('.f-do span'), check = $('.f-do button'), says = $('.f-say'), end = $('.f-end'), light = { x: .4, y: .35, to: [.4, .35], free: 0, run: null }, letter = Object.fromEntries(P.at.map((k, i) => [k, LETTERS[i]])); stage.classList.toggle('f-words', !can);
  many.innerHTML = cards.map((c, i) => `<button type="button" data-i="${i}"${i ? ' tabindex="-1"' : ''}><span class="f-face"></span><em></em></button>`).join(''); [...many.children].forEach((b, i) => { const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); b.firstChild.append(env.picture(cards[i], 'large'), cv); });
  const keep = r => env.keep({ at: s.at, log: s.log, most: s.most }, r), nap = ms => new Promise(r => setTimeout(r, calm ? 0 : ms)), say = t => { if (says.textContent !== t) says.textContent = t; }, nameOf = k => foils?.[P.foils[k]], same = (a, b) => a.every((v, i) => v === b[i]);
  const hint = () => { if (!s.over) say(sel >= 0 ? `Where does foil ${letter[s.at[sel]]} go?` : s.log.length ? `${rightOf(s.log.at(-1))} of 6 right` : 'Tap two cards to swap their foils'); };
  const fixed = i => !s.over && stays(s, i);
  function names() { [...many.children].forEach((b, i) => { const k = s.at[i], x = nameOf(k), c = cards[i], ok = fixed(i); b.classList.toggle('f-sel', s.over ? look === i : sel === i); b.classList.toggle('f-ok', ok); if (ok) b.setAttribute('aria-disabled', true); else b.removeAttribute('aria-disabled'); b.lastChild.innerHTML = s.over ? `<span>${esc(x?.n ?? '')}</span>` : `<b>${letter[k]}</b>${can ? '' : `<span>${esc(x?.tell ?? '')}</span>`}`; b.setAttribute('aria-label', `${c.name}, ${c.set}. Foil ${s.over ? x?.n ?? '' : `${letter[k]}${ok ? ', right' : x ? `: ${x.tell}` : ''}`}`); b.setAttribute('aria-pressed', s.over ? look === i : sel === i); }); }
  // Every check stays as a row, with the right ones in green. The first row is the start: none was right.
  function rows(fresh) {
    log.innerHTML = Array.from({ length: s.most + 1 }, (_, n) => { const at = n ? s.log[n - 1] : P.at, k = at && rightOf(at); return at ? `<li><p><span>${at.map((v, j) => `<i class="${v === j ? 'yes' : ''}">${letter[v]}</i>`).join('')}</span><b>${k}<small> right</small></b></p></li>` : `<li class="f-none"><span>${'<i></i>'.repeat(N)}</span></li>`; }).join(''); log.scrollTop = log.scrollHeight;
    if (fresh) play(log.children[s.log.length], [{ opacity: 0, transform: 'translateX(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 380, fill: 'backwards' });
    const n = s.most - s.log.length, twice = same(P.at, s.at) || s.log.some(l => same(l, s.at)); left.textContent = s.over ? '' : twice && s.log.length ? 'Already Checked' : n === 1 ? 'Last Check' : `${n} Checks Left`; check.disabled = s.over || busy || twice;
  }
  // As large as they get: two, three or six next to each other. On a phone held upright (--up in foils.css) always three, from edge to edge, with the letter on the card and nothing below it.
  function layout() {
    const W = board.clientWidth, H = board.clientHeight, upright = !!getComputedStyle(stage).getPropertyValue('--up'), tag = upright ? 0 : can ? W < 500 ? 32 : 36 : 88, gap = W < 500 ? 8 : 18, K = 88 / 63; if (!W || !H) return; let best = null;
    for (const c of upright ? [3] : [2, 3, 6]) { const r = N / c, w = Math.floor(Math.min((W - gap * (c - 1)) / c, (H - gap * (r - 1) - tag * r) / r / K)); if (!best || w > best.w) best = { c, r, w }; }
    const { c, r, w } = best, h = Math.round(w * K), x0 = (W - c * w - (c - 1) * gap) / 2, y0 = Math.max(0, (H - r * (h + tag) - (r - 1) * gap) / 2); cols = c;
    items = [...many.children].map((b, i) => { const x = Math.round(x0 + i % c * (w + gap)), y = Math.round(y0 + Math.floor(i / c) * (h + tag + gap)); b.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h + tag}px;--h:${h}px`; return { b, canvas: b.querySelector('canvas'), i, x, y, w, h, from: items[i]?.from ?? 0 }; }); drawn = '';
  }

  // ── swapping ── Both foils lift off as sheets, cross each other and settle.
  function fly(a, b, ms = 440) {
    const A = items[a], B = items[b], now = performance.now() + (calm || !can ? 0 : ms * .74); if (!A) return;
    for (const [from, to, k] of [[A, B, s.at[b]], [B, A, s.at[a]]]) { to.from = now; to.key = ''; to.canvas.classList.add('f-bare'); if (calm || !can || !art.can(null, cards[k])) continue; const c = document.createElement('canvas'), up = from === A ? -1 : 1; c.className = 'f-fly'; c.style.cssText = `width:${from.w}px;height:${from.h}px;left:${from.x}px;top:${from.y}px`; board.append(c); art.paint(c, null, cards[k], from.w * ratio, from.h * ratio, from.w * ratio * .5, from.h * ratio * .4);
      play(c, [{ transform: 'none', opacity: .2 }, { transform: `translate(${(to.x - from.x) / 2}px,${(to.y - from.y) / 2 + up * 22}px) scale(1.08) rotate(${up * 4}deg)`, opacity: 1, offset: .5 }, { transform: `translate(${to.x - from.x}px,${to.y - from.y}px)`, opacity: 0 }], { duration: ms, easing: 'cubic-bezier(.45,.05,.3,1)' }).finished.then(() => c.remove(), () => c.remove()); } drawn = '';
  }
  const swap = (a, b) => { [s.at[a], s.at[b]] = [s.at[b], s.at[a]]; stage.classList.add('f-went'); fly(a, b); };
  function press(i) { if (busy || fixed(i)) return; if (s.over) { look = i; names(); fact(); return; } if (sel < 0) sel = i; else { const a = sel; sel = -1; if (a !== i) { swap(a, i); keep(); rows(); } } names(); hint(); }
  check.addEventListener('click', async () => {
    if (busy || s.over) return; const k = rightOf(s.at); sel = -1; s.log.push([...s.at]); busy = true; keep(k === N || s.log.length === s.most ? result(k === N) : undefined); names(); check.disabled = true; sweep(); await nap(460); busy = false; if (stopped) return; if (k === N || s.log.length === s.most) return finish(k === N); rows(true); names(); hint();
  });
  function sweep() { if (calm) return; const t0 = performance.now(); light.free = t0 + 900; light.run = t => { const k = (t - t0) / 800; if (k >= 1) { light.run = null; return; } light.to = [k * 1.3 - .15, .5 - .3 * Math.cos(k * 6.28)]; }; }

  // ── the end ── Every foil goes home, with its name. A card says why the foil that was on it can't be right.
  const wrongAt = i => s.log.findLast(l => l[i] !== i)?.[i] ?? i;
  const result = won => { const ks = s.log.map(rightOf); return { points: pointsOf(won, ks.length, ks.at(-1)), tries: ks.length, won, title: won ? `Solved in ${ks.length === 1 ? 'one check' : `${['', '', 'two', 'three', 'four'][ks.length]} checks`}` : `${ks.at(-1)} of 6 right`, line: `${won ? 'Solved in' : `${ks.at(-1)} of 6 right after`} ${ks.length} ${ks.length === 1 ? 'check' : 'checks'}`, row: s.log.map(l => l.map((v, i) => v === i ? '🟩' : '🟥').join('')).join('\n') }; }; // row: each check as the cards lay, which says nothing about whose foil was where
  async function finish(won, again) {
    s.over = true; rows(!again); const wrong = [...s.at.keys()].filter(i => s.at[i] !== i); if (again) s.at = [...Array(N).keys()]; else for (let i = 0; i < N; i++) if (s.at[i] !== i) swap(i, s.at.indexOf(i)); const missed = [...Array(N).keys()].filter(i => wrongAt(i) !== i); look = wrong[0] ?? missed[0] ?? 0; await known; if (stopped) return; names(); say(''); if (!again) await nap(won ? 250 : 800); if (stopped) return;
    const { title } = result(won); stage.classList.add('f-over'); end.hidden = false; end.innerHTML = `<h2 tabindex="-1">${title}</h2><div class="f-fact" aria-live="polite"></div><div class="f-more"></div>`; if (!again) play(end, [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 480, fill: 'backwards' }); fact(); layout();
    env.done({ ...result(won), into: end.querySelector('.f-more') });
  }
  function fact() { const el = end.querySelector('.f-fact'); if (!el) return; const c = cards[look], x = nameOf(look), k = wrongAt(look), o = nameOf(k), no = k === look || !o ? '' : why(c, o) || `Both foils were around in ${Math.floor(c.d / 100)}, but this card never had that one.`; el.innerHTML = `<b>${esc(c.name)} ${esc(c.no)}</b><span>${esc(c.set)}, ${Math.floor(c.d / 100)}</span>${x ? `<p><a href="foils#${esc(P.foils[look])}">${esc(x.n)}</a>, ${esc(x.y)}. ${esc(x.tell)}</p>` : ''}${no ? `<p>You had ${esc(o.n)} here. ${esc(no)}</p>` : ''}`; }

  // ── the light ── All six cards are lit alike, as if they lay on one tray: so the foils can be compared. It follows the mouse or the finger; when nobody moves it, it wanders.
  let down = null, hold = 0; const shine = e => { const o = board.getBoundingClientRect(); light.to = [(e.clientX - o.left) / o.width, (e.clientY - o.top) / o.height]; light.free = performance.now() + 2600; light.run = null; };
  board.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, far: false, at: e.timeStamp }; shine(e); const b = e.target.closest('.f-cards button'); clearTimeout(hold); if (b && can && e.button === 0) hold = setTimeout(() => { if (down && !down.far) open(+b.dataset.i); }, HOLD); });
  board.addEventListener('pointermove', e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 9) { down.far = true; if (!large) clearTimeout(hold); } shine(e); if (large) large.to = [e.clientX, e.clientY]; });
  const up = e => { clearTimeout(hold); if (large) { shut(); if (down && e.timeStamp - down.at >= HOLD) down.far = true; } }; /* on a slow phone the timer can come before the finger’s end does, which was long ago then: that was a tap */ addEventListener('pointerup', up); addEventListener('pointercancel', up); board.addEventListener('contextmenu', e => { if (e.target.closest('.f-cards')) e.preventDefault(); });
  ownSwipe(board); many.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !(down?.far && e.detail)) press(+b.dataset.i); down = null; });
  many.addEventListener('keydown', e => { const go = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key]; if (e.key === 'Escape' && sel >= 0) { e.preventDefault(); sel = -1; names(); hint(); return; } if (!go) return; e.preventDefault(); const n = +e.target.dataset.i + go; if (n < 0 || n >= N) return; e.target.tabIndex = -1; many.children[n].tabIndex = 0; many.children[n].focus({ preventScroll: true }); });
  // A card held down is shown large, with the foil that's on it now.
  function open(i) { const it = items[i], r = it.b.getBoundingClientRect(), w = Math.min(innerWidth - 24, (innerHeight - 24) * 63 / 88, 460), h = w * 88 / 63, el = document.createElement('div'); el.className = 'f-large'; el.style.cssText = `width:${w}px;height:${h}px;left:${(innerWidth - w) / 2}px;top:${(innerHeight - h) / 2}px`; el.innerHTML = '<canvas aria-hidden="true"></canvas>'; document.body.append(el); large = { i, el, w, h, x: w * .4, y: h * .3, to: [r.left + r.width / 2, r.top + r.height / 3] }; play(el, [{ transform: `translate(${r.left + r.width / 2 - innerWidth / 2}px,${r.top + it.h / 2 - innerHeight / 2}px) scale(${it.w / w})`, opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 260 }); navigator.vibrate?.(8); }
  function shut() { const { el } = large; large = null; play(el, [{ opacity: 1 }, { opacity: 0, transform: 'scale(.92)' }], { duration: 170, fill: 'forwards' }).finished.then(() => el.remove(), () => el.remove()); }

  // ── drawing ──
  let last = performance.now(); function step(t) {
    if (stopped) return; frame = requestAnimationFrame(step); const dt = Math.min(.05, (t - last) / 1000); last = t; if (!can || !items.length || document.hidden) return; light.run?.(t); const free = t > light.free;
    if (free && !calm && !rest.on) { const a = t / 1000; light.to = [.5 + Math.sin(a * .55) * .42, .47 + Math.cos(a * .41) * .36]; }
    const k = calm ? 1 : 1 - Math.exp(-dt * (free ? 2 : 13)); light.x += (light.to[0] - light.x) * k; light.y += (light.to[1] - light.y) * k;
    if (large) { const L = large, o = L.el.getBoundingClientRect(); L.x += (L.to[0] - o.left - L.x) * .2; L.y += (L.to[1] - o.top - L.y) * .2; art.paint(L.el.firstChild, cards[L.i], cards[s.at[L.i]], L.w * ratio, L.h * ratio, L.x * ratio, L.y * ratio, { loud: 1.25 }); }
    const key = `${light.x.toFixed(3)} ${light.y.toFixed(3)} ${ratio}`; if (key === drawn) return; const t0 = performance.now(), built = items.every(it => it.key !== undefined); // before that a phone is busy with pictures and patterns, which says nothing about its speed
    for (let j = 0, n = 0; j < N && n < share; j++) { const it = items[turn = (turn + 1) % N], c = cards[it.i], o = cards[s.at[it.i]]; if (it.key === key || it.from > t || !art.can(c, o)) continue; n++; it.key = key; art.paint(it.canvas, c, o, it.w * ratio, it.h * ratio, light.x * it.w * ratio, light.y * it.h * ratio, { loud: it.w < 200 ? LOUD : 1.25 }); it.canvas.classList.remove('f-bare'); it.canvas.classList.add('f-lit'); } if (items.every(it => it.key === key)) drawn = key;
    if (!built) return; if (performance.now() - t0 > 24 || dt > .04) slow++; else slow = Math.max(0, slow - .5); if (slow > 14) { const low = innerWidth < 720 ? 2 : 1.5; slow = 0; if (share > 2) share = share > 3 ? 3 : 2; else if (ratio > low) ratio = low; else share = 1; } // a slow phone: three cards with each frame, then two, then a little coarser, then one card with each frame. They stay sharp, or one couldn’t tell the foils apart
  }
  if (can) { for (const o of cards) art.can(null, o); for (const c of cards) for (const o of cards) art.can(c, o); } // built beforehand, so a swap shows at once
  const known = env.file('foils').then(f => { foils = f; if (!stopped) names(); }).catch(() => {}), size = new ResizeObserver(layout); size.observe(board); layout(); names(); rows(); hint(); frame = requestAnimationFrame(step); if (s.over) finish(rightOf(s.log.at(-1)) === N, true);
  return { stop() { stopped = true; cancelAnimationFrame(frame); clearTimeout(hold); size.disconnect(); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); large?.el.remove(); art.end(); } };
}
