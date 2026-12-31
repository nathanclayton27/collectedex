// A binder pulled out of the shelf (shelf.js): it turns until its cover shows, a drag turns it further and moves the light on it, and a press opens the binder. Under it is how much of it someone has, the way to the next one, "Open", and the way off the shelf.
// Two kinds of covers: a set with a logo is leather with that logo pressed in (coverstamp.js), every other binder shows all of its cards as little mirrors (covertiles.js). A cover is made when its binder is pulled out and gone when it's back, and so is the WebGL that lights it (covergl.js).
import { end } from './covergl.js';
import { getFile, lazy, style } from './get.js';
import { getJson } from './pages.js';

export const kindOf = s => s.key.startsWith('set=') && s.logo ? 'stamp' : 'tiles';
const count = n => n.toLocaleString('en-US'), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, REST = 57; // how far it turns by itself, in degrees
export const loaded = (() => { let p; return () => p ??= style(new URL('./cover.css', import.meta.url)).catch(() => { p = null; }); })();
// What each kind needs, loaded once, when someone reaches for a binder.
const kinds = {}, need = kind => kinds[kind] ??= (kind === 'stamp' ? Promise.all([lazy(() => import('./coverstamp.js')), getJson('data/covers.json').catch(() => ({}))]) : Promise.all([lazy(() => import('./covertiles.js')), getFile('data/covers.bin', r => r.arrayBuffer()).catch(() => null)]).then(([m, file]) => [m, m.tones(file)])).catch(e => { kinds[kind] = null; throw e; });
export const ahead = s => { need(kindOf(s)).catch(() => {}); };

// How a binder stands in its row when it's out, and where the others go: { x, big, low, go: [px each] }. x: where its middle is, big: how much larger it is, low: how far its foot comes down. row: [{ x, w, h }] with their left edges, i: which, W: the row's width.
export function room(row, i, cover, W, { goal, above, edge = 6, gap = 4 }) {
  const s = row[i], by = W < 560 ? 6 : 26, all = row.map((r, n) => [r, n]), left = all.slice(0, i).reverse(), right = all.slice(i + 1), need = l => l.length ? l.reduce((a, [r]) => a + r.w + gap, by) : 0, mid = r => r.x + r.w / 2;
  const big = Math.max(1, Math.min(goal, (W - 2 * edge) / (cover * 1.03))), half = (cover * Math.sin(REST * Math.PI / 180) + s.w * Math.cos(REST * Math.PI / 180)) / 2 * big, extra = s.h * (big - 1);
  // As near to its place as the others allow; where they don't all fit, each side gets its share of what's left.
  const L = need(left), R = need(right), free = W - 2 * (edge + half), x = L + R <= free ? Math.max(edge + L + half, Math.min(W - edge - R - half, mid(s))) : edge + half + Math.max(0, free) * L / (L + R);
  // Room for the others beside it, from a to b. Where there isn't enough they stand closer together, each partly behind the next one.
  const go = row.map(() => 0), stand = (l, a, b, dir) => {
    if (!l.length) return; if (need(l) - by - gap <= b - a) { let at = dir > 0 ? a : b; for (const [r, n] of l) { const to = dir > 0 ? Math.max(r.x, at) : Math.min(r.x, at - r.w); go[n] = to - r.x; at = dir > 0 ? to + r.w + gap : to - gap; } return; }
    const from = dir > 0 ? l : [...l].reverse(), last = from.at(-1)[0].w, k = Math.max(0, b - a - last) / Math.max(1, from.slice(0, -1).reduce((s, [r]) => s + r.w + gap, 0)); let at = Math.min(a, b - last); for (const [r, n] of from) { go[n] = at - r.x; at += (r.w + gap) * k; }
  };
  stand(right, x + half + by, W - edge, 1); stand(left, edge, x - half - by, -1); return { x, big, low: Math.max(extra - above, extra * .3), go };
}

const ARROW = d => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
// box: the section with the shelf. board: its boards. spines(): what stands there, in order, as shelf.js has laid it out.
// off(spine): takes it off the shelf.
export function covers(box, { board, spines, base, data, faces, off }) {
  const calm = base.calm, finger = matchMedia('(pointer: coarse)'), cap = document.createElement('div'); let up = null, all = new Set(), held = null, mx = 0, my = 0, tx = 0, ty = 0, frame = 0, was = 0, first = true;
  cap.className = 'cap'; cap.hidden = true; cap.innerHTML = `<div class="step"><button type="button" aria-label="The binder before">${ARROW('M15 5l-7 7 7 7')}</button><button type="button" aria-label="The next binder">${ARROW('M9 5l7 7-7 7')}</button></div><p class="num" aria-live="polite"></p><a class="big">Open</a><button type="button" class="off">Remove from shelf</button>`; board.after(cap); cap.querySelector('.off').addEventListener('click', () => { if (up) off(up.s); });
  const els = () => [...board.querySelectorAll('.bk')], num = cap.querySelector('.num'), open = cap.querySelector('a');

  // ── moving ──
  const spring = (o, k, v, to, K, C, dt) => { o[v] += ((to - o[k]) * K - o[v] * C) * dt; o[k] += o[v] * dt; if (Math.abs(to - o[k]) < .0006 * (Math.abs(to) + 1) && Math.abs(o[v]) < .02) { o[k] = to; o[v] = 0; } };
  const view = o => { const t = (90 - o.a) * Math.PI / 180; return { x: o.W * (.76 - .95 * t + tx * .34), y: o.H * (.27 + ty * .34), eye: [-Math.sin(t), 0, Math.cos(t)] }; }; // where the light is, from how far it's turned and where the mouse is
  function pose(o, now) {
    const r = o.a * Math.PI / 180, mid = (o.t * Math.cos(r) - o.w * Math.sin(r)) / 2, k = mix(1, o.big, o.u); // depth and turning in one, so the row itself stays flat and the others don't lean
    o.el.style.setProperty('--m', `translate(${(mix(o.home, o.x, o.u) - o.hinge).toFixed(2)}px,${(o.u * o.low - o.h * (k - 1) / 2).toFixed(2)}px) scale(${k.toFixed(4)}) perspective(${Math.round(o.h * 3.6)}px) translateX(${mid.toFixed(2)}px) rotateY(${(-o.a).toFixed(3)}deg)`); if (o.a > .5) o.front?.draw(view(o), now);
  }
  function step(now) {
    frame = 0;
    // On a phone the shelf is a page of its own. When someone leaves it nothing moves on, so the small shelf on the front page (bento.js) can be drawn.
    if (!box.offsetHeight) { for (const o of [...all]) if (o === up) { o.a = o.turn; o.u = 1; o.va = o.vu = 0; o.at = -1e9; pose(o, now); } else away(o); was = 0; return; }
    const dt = Math.min(.12, Math.max(.001, (now - (was || now - 16)) / 1000)); was = now; let more = false; if (held?.moved || Math.abs(mx - tx) > .002 || Math.abs(my - ty) > .002) { tx += (mx - tx) * Math.min(1, dt * 7); ty += (my - ty) * Math.min(1, dt * 7); more = true; }
    for (const o of all) {
      const on = o === up, since = (now - o.at) / 1000, sway = on && !calm.matches && !o.held && since < 14 ? Math.sin(since * 1.7) * 7 * Math.exp(-since / 4) * clamp(since - .5) : 0, a = on ? clamp(o.turn + sway - tx * 7, 0, 90) : 0;
      if (calm.matches) { o.a = a; o.u = +on; } else for (let i = 0, n = Math.ceil(dt / .009); i < n; i++) { const d = dt / n; spring(o, 'a', 'va', a, o.held ? 700 : 95, o.held ? 48 : 15.5, d); spring(o, 'u', 'vu', +on, 110, 19, d); }
      pose(o, now); if (o.a !== a || o.u !== +on || o.va || o.vu || on && !calm.matches && since < 14) more = true; else if (!on) away(o);
    }
    if (more) go(); else was = 0;
  }
  const go = () => { frame ||= requestAnimationFrame(step); };
  function away(o) { all.delete(o); o.front?.free(); o.front = null; o.dead = true; o.cv.remove(); o.el.classList.remove('out'); o.el.style.removeProperty('--m'); o.el.style.removeProperty('--z'); if (!all.size) end(); }

  // ── pulling one out ──
  const row = el => [...el.parentNode.children].map(e => ({ x: e.offsetLeft, w: e.offsetWidth, h: e.offsetHeight }));
  function put(el, { quiet = false, focus = false } = {}) {
    if (up?.el === el) return; const i = els().indexOf(el), s = spines()[i]; if (!s) return; const last = up; if (last) back(last, last.el.parentNode !== el.parentNode); for (const o of [...all]) if (o.el === el) away(o);
    const line = row(el), at = [...el.parentNode.children].indexOf(el), t = el.offsetWidth, h = el.offsetHeight, w = Math.round(h * Math.min(1.05, s.cols / s.rows * .8)), W = el.parentNode.clientWidth, slim = W < 560, tallest = Math.max(...line.map(r => r.h)), goal = Math.min(1.62, Math.max(1, Math.min(slim ? 392 : 470, innerHeight - (slim ? 250 : 210)) / Math.max(tallest * .92, h)));
    const r = room(line, at, w, W, { goal, above: el.parentNode.getBoundingClientRect().top - board.getBoundingClientRect().top + el.offsetTop + 4, edge: slim ? 6 : 12 }), cv = document.createElement('a'), W_ = Math.round(w * r.big), H_ = Math.round(h * r.big), home = line[at].x + t / 2;
    cv.className = `cv ${kindOf(s)}`; cv.href = s.href; cv.tabIndex = -1; cv.draggable = false; cv.setAttribute('aria-hidden', true); cv.style.cssText = `width:${W_}px;height:${H_}px;--k:${(w / W_).toFixed(5)},${(h / H_).toFixed(5)}`; /* as large as it's going to be seen, or the browser would draw it small and blow it up */ cv.innerHTML = '<span class="face"></span>'; el.append(cv); el.style.setProperty('--z', r.big.toFixed(4)); el.classList.add('out', 'up'); [...el.parentNode.children].forEach((e, n) => e.style.setProperty('--go', `${n === at ? 0 : r.go[n].toFixed(1)}px`)); el.parentNode.classList.add('apart');
    const o = up = { el, s, cv, t, h, w, W: W_, H: H_, x: r.x, big: r.big, low: r.low, home, hinge: line[at].x + t, a: 0, va: 0, u: 0, vu: 0, turn: REST, at: performance.now(), front: null }; all.add(o); el.querySelector('.sp').setAttribute('aria-expanded', true);
    if (quiet) { o.a = REST; o.u = 1; o.at = -1e9; } make(o); words(o); place(o, quiet); remember(s.key); go(); if (focus) open.focus({ preventScroll: true });
  }
  async function make(o) {
    const kind = kindOf(o.s), face = o.cv.firstChild; let kit; try { [kit] = await Promise.all([need(kind), o.s.load?.(o.s)]); } catch { return; } if (o.dead || kind === 'tiles' && !o.s.of) return; const [m, file] = kit, again = () => { if (!o.dead) go(); };
    o.front = m.build({ face, w: o.W, h: o.H, s: o.s, tone: file?.[o.s.key.slice(4)], data: file, picture: base.picture, owned: data.owned, faces, calm: calm.matches, again, phone: finger.matches && innerWidth < 900 }); if (kind === 'stamp') strip(o); o.cv.classList.add('made'); again(); go();
  }
  // The art on the spine goes a little way around the edge, in the same colors: the spine's own layers once more, moved by its width.
  function strip(o) {
    const wide = Math.round(o.w * .13), sp = o.el.querySelector('.sp'), e = document.createElement('span'); o.cv.querySelector('.strip')?.remove(); e.className = 'strip'; e.style.cssText = `width:${wide}px;height:${o.h}px;transform:scale(${(o.W / o.w).toFixed(5)},${(o.H / o.h).toFixed(5)})`; e.append(...['.duo', '.real', '.veil'].map(q => sp.querySelector(q).cloneNode(true)));
    for (const a of e.querySelectorAll('.art')) { const [x, y] = a.style.backgroundPosition.split(' ').map(parseFloat); if (Number.isFinite(x)) a.style.backgroundPosition = `${Math.max(x - o.t, o.s.right ? wide - o.s.right : -1e9)}px ${y}px`; } o.cv.append(e);
  }
  function back(o, all_ = true) { if (!o) return; if (o === up) up = null; o.el.classList.remove('up'); o.held = false; o.el.querySelector('.sp').setAttribute('aria-expanded', false); if (all_) { o.el.parentNode.classList.remove('apart'); for (const e of o.el.parentNode.children) e.style.removeProperty('--go'); } go(); }
  function close(focus) { const o = up; if (!o) return false; back(o); cap.hidden = true; box.style.removeProperty('--room'); remember(null); if (focus) o.el.querySelector('.sp').focus({ preventScroll: true }); return true; }

  // ── under it ──
  function words({ s }) { num.innerHTML = `<b>${count(s.got)} of ${count(s.all)}</b><span>${s.p === 1 ? `Complete, ${s.cols}×${s.rows}` : `cards, ${s.cols}×${s.rows} pages`}</span>`; open.href = s.href; open.setAttribute('aria-label', `Open ${s.name}`); }
  function place(o, quiet) {
    cap.hidden = false; const at = box.getBoundingClientRect(), b = o.el.parentNode.getBoundingClientRect(), W = box.clientWidth, c = cap.offsetWidth, x = b.left - at.left + o.x, y = b.top - at.top + o.el.offsetTop + o.h + o.low + 14; cap.style.left = `${Math.round(clamp(x - c / 2, 0, Math.max(0, W - c)))}px`; cap.style.top = `${Math.round(y)}px`; box.style.setProperty('--room', `${Math.max(0, Math.round(y + cap.offsetHeight + 14 - (board.getBoundingClientRect().bottom - at.top)))}px`); /* what's below the shelf makes room, too */ if (!quiet && !calm.matches) cap.animate([{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
    // All of it in the window: from its top edge down to what's under it. Not when the shelf was only laid out anew: someone may be further down the page.
    if (quiet) return; const z = at.top + y, top = z - 14 - o.h * o.big, foot = innerHeight - low(), end_ = z + cap.offsetHeight + 12, by = end_ > foot ? end_ - foot : top < head() ? top - head() : 0; if (Math.abs(by) > 2) scrollBy({ top: by > 0 ? Math.min(by, Math.max(0, top - head())) : by, behavior: calm.matches ? 'instant' : 'smooth' });
  }
  // What the page has fixed at the top and at the bottom of the window.
  const fixed = y => { for (let e = document.elementFromPoint(innerWidth / 2, y); e && e !== document.body; e = e.parentElement) if (/fixed|sticky/.test(getComputedStyle(e).position)) return e.getBoundingClientRect(); return null; }, head = () => (fixed(6)?.bottom ?? 0) + 8, low = () => { const r = fixed(innerHeight - 44) ?? fixed(innerHeight - 6); return r ? innerHeight - r.top : 0; };
  // Which one is out is part of this place in the browser's history, so Back brings the shelf as it was.
  const remember = key => { try { history.replaceState({ ...history.state, out: key ?? undefined }, ''); } catch {} };
  const next = d => { const l = els(); put(l[(l.indexOf(up?.el) + d + l.length) % l.length]); }; cap.querySelectorAll('.step button').forEach((b, i) => b.addEventListener('click', () => next(i ? 1 : -1)));

  // ── hands ── A press opens it, a drag turns it.
  lazy(() => import('./app/base.js')).then(m => m.ownSwipe(board)).catch(() => {}); board.addEventListener('pointerdown', e => { const el = e.target.closest?.('.bk'); if (!up || el !== up.el || e.button || held) return; held = { id: e.pointerId, x: e.clientX, last: e.clientX, a: up.turn, v: 0, moved: false, o: up }; });
  addEventListener('pointermove', e => { if (!held || e.pointerId !== held.id || held.o !== up) return; const d = e.clientX - held.x; if (!held.moved && Math.abs(d) > 6) { held.moved = up.held = true; box.classList.add('turning'); } if (held.moved) { held.v = e.clientX - held.last; held.last = e.clientX; up.turn = clamp(held.a - d * (e.pointerType === 'mouse' ? .26 : .42), 8, 90); go(); } }, { passive: true });
  const let_ = e => { if (!held || e.pointerId !== held.id) return; const h = held; if (h.moved) { h.o.turn = clamp(h.o.turn - h.v * (e.pointerType === 'mouse' ? .9 : 1.6), 20, 90); h.o.held = false; h.o.at = -1e9; go(); } box.classList.remove('turning'); setTimeout(() => { if (held === h) held = null; }, 0); }; addEventListener('pointerup', let_); addEventListener('pointercancel', let_);
  board.addEventListener('click', e => { if (held?.moved) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  if (matchMedia('(hover: hover)').matches) { box.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !up || held || calm.matches) return; const r = board.getBoundingClientRect(); mx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); my = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1); go(); }, { passive: true }); box.addEventListener('pointerleave', () => { mx = my = 0; if (up) go(); }); }
  box.addEventListener('keydown', e => { if (!up || !/^Arrow(Left|Right)$/.test(e.key) || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || !(up.el.contains(e.target) || cap.contains(e.target))) return; e.preventDefault(); up.turn = clamp(up.turn + (e.key === 'ArrowLeft' ? 9 : -9), 20, 90); up.at = -1e9; go(); });
  addEventListener('pagehide', () => { for (const o of [...all]) if (o !== up) away(o); });

  return {
    // A press on a spine: out with it; once more opens it. With a key once more puts it back.
    press(el, key) { if (up?.el !== el) put(el, { focus: key }); else if (key) close(true); else up.cv.click(); }, close, inside: t => cap.contains(t),
    // The shelf has been laid out anew: the same one stands out again. The first time: the one that was out when someone left.
    laid() { const key = up?.s.key ?? (first ? history.state?.out : null); first = false; for (const o of [...all]) away(o); up = null; cap.hidden = true; box.style.removeProperty('--room'); const el = key && els().find(e => e.dataset.key === key); if (el) put(el, { quiet: true }); },
    art(el) { if (up?.el === el && up.front && kindOf(up.s) === 'stamp') strip(up); },
  };
}
