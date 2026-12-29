// The binder's rings: matte black D-rings on a brushed rail with a lever at each end. Here is their shape, the way a page takes along them, and their picture.
// The picture is drawn from the shape (SVG, no file to load). look.js lays it under and over the pages, glass.js puts the same one into the 3D scene: so nothing changes when one view takes over from the other.
//
// Measures are in pixels from the spine's middle: x to the right, y up from the middle of the page, z toward the eye. The rings lean, so that one sees their curve from above.
// While a page turns, its holes have to stay on the rings: so it isn't only turned, it also slides along them (slide).
export const SPINE = 10; // half the space between two pages, --spine in app.css
export const EYE = 1700; // the eye's height over the pages
const LEAN = 37 * Math.PI / 180;
export const SIN = Math.sin(LEAN);
export const COS = Math.cos(LEAN);
export const AT = [.36, 0, -.36]; // the three rings, in parts of the page's height
export const FOOT = -1.04; // how far down they stand on the rail

// ── the shape ──
// A D for a ring of size 1: x across the spine, h up along the lean. Straight up on the right, then around to the left; the page's holes rest at (1, 0) and (-1, 0).
const D = [[1, -.96], [1, -.48], [1, 0], [1, .52], [.86, .98], [.42, 1.16], [-.16, 1.08], [-.66, .74], [-.96, .28], [-1, 0], [-.97, -.42], [-.74, -.8], [-.3, -1], [.4, -1.04], [.84, -1.04]], N = D.length, REST = 2, OVER = 9;
const curve = f => { const i = Math.floor(f), t = f - i, [a, b, c, d] = [-1, 0, 1, 2].map(k => D[(i + k + N) % N]); return [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); };
// Points at even distances from one hole over the top to the other, and from there below back to the first.
function even(from, to, n) {
  const fine = Array.from({ length: 401 }, (_, i) => curve((from + (to - from) * i / 400) % N)), far = [0]; for (let i = 1; i <= 400; i++) far.push(far[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  let k = 1; return Array.from({ length: n + 1 }, (_, i) => { const s = far[400] * i / n; while (k < 400 && far[k] < s) k++; const t = (s - far[k - 1]) / (far[k] - far[k - 1]); return [0, 1].map(j => fine[k - 1][j] + (fine[k][j] - fine[k - 1][j]) * t); });
}
const STEPS = 48, above = even(REST, OVER, STEPS), top = even(REST + N - .22, OVER + N + .22, STEPS), below = even(OVER, REST + N, 36); // top: what's drawn over the pages, from inside one hole into the other
// Where the hole sits when the page there stands at the angle a (0 lies right, π lies left), and which way the ring goes on from there.
function holeAt(a) { const f = Math.min(1, Math.max(0, a / Math.PI)) * STEPS, i = Math.min(STEPS - 1, Math.floor(f)), t = f - i, [p, q] = [above[i], above[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return { x: p[0] + (q[0] - p[0]) * t, h: p[1] + (q[1] - p[1]) * t, dx: (q[0] - p[0]) / l, dh: (q[1] - p[1]) / l }; }

// w, h: one page. two: an open binder; otherwise one page alone, which hangs on its left edge. app.css has the same measures for the holes (--hole and the place in .page::before).
export function shape(w, h, two) {
  const gap = two ? SPINE : 0, hole = Math.min(20, w * .032), m = Math.min(34, w * .052), R = gap + m; // m: from the page's edge to the middle of a hole
  return { w, h, two, gap, hole, m, R, wire: hole * .27, off: two ? 0 : -w / 2, side: Math.ceil(R * 1.5 + 5), rise: 4 }; // off: from the middle of the book to the spine; side, rise: how far the picture reaches to the sides and past the page's ends
}
// How a page has to slide so that its holes are on the rings. a: its angle at the hole; at: where the hole would be without sliding, [x, z]. flat: without 3D the eye stands over the spine and not over the middle of the book.
export function slide(s, a, at, flat) {
  if (a <= .001 || a >= Math.PI - .001) return [0, 0, 0];
  const p = holeAt(a), z = p.h * s.R * COS; return [p.x * s.R - at[0] + (flat ? s.off * z / EYE : 0), p.h * s.R * SIN, z - at[1]];
}
// What of the rings lies behind a page at the angle a: everything beyond this line through the hole, on the hole's side. [x, h, direction x, direction h] in parts of R, and +1 or -1 for the side.
export function cutAt(a) { const p = holeAt(a), k = a < Math.PI / 2 ? 1 : -1; return { x: p.x, h: p.h, dx: p.dx * k, dh: p.dh * k, side: k }; }

// Where the holes of a bent page are (bend.js: a and z are its angles at the spine and at its free edge, long is its length from the spine), and how it has to slide for that. angle: how far around the ring that is: a page that lies is at .001 or π - .001 there (bend.js), and has to be at the very start or end of its way.
export function onRing(s, a, z, long) {
  const k = z - a, f = s.R / long, th = a + k * f, angle = Math.min(1, Math.max(0, (th - .001) / (Math.PI - .002))) * Math.PI, at = Math.abs(k) < .002 ? [s.R * Math.cos(a), s.R * Math.sin(a)] : [long / k * (Math.sin(th) - Math.sin(a)), long / k * (Math.cos(a) - Math.cos(th))];
  return { angle, by: slide(s, angle, at) };
}

// ── on the screen ── As the eye sees a point of the ring at height y0, from the spine's middle, y down as in a picture.
const seen = (s, x, h, y0) => { const k = EYE / (EYE - h * s.R * COS); return [(x * s.R + s.off) * k - s.off, -(y0 + h * s.R * SIN) * k]; };
// The same cut as outlines on the picture: for each ring what lies behind the page. In the picture's own pixels, for clip-path.
// more: how much further than the line, so that no seam shows between the two parts.
export function behind(s, a, more = 0) {
  const c = cutAt(a), X = s.side, Y = s.h / 2 + s.rise, far = s.R * 1.6, guard = -.3 * s.R * c.side, out = [];
  for (const q of AT) {
    const y0 = q * s.h, [hx, hy] = seen(s, c.x, c.h, y0), e = seen(s, c.x + c.dx * .02, c.h + c.dh * .02, y0), l = Math.hypot(e[0] - hx, e[1] - hy) || 1, tx = (e[0] - hx) / l, ty = (e[1] - hy) / l;
    // A box around this ring's half on the hole's side, cut by the line.
    const x0 = c.side > 0 ? guard : -X, x1 = c.side > 0 ? X : guard, top = -y0 - far, low = -y0 + s.R * .5; let poly = [[x0, top], [x1, top], [x1, low], [x0, low]];
    const d = p => (p[0] - hx) * tx + (p[1] - hy) * ty - more; poly = poly.flatMap((p, i) => { const n = poly[(i + 1) % 4], a = d(p), b = d(n); return [...(a <= 0 ? [p] : []), ...(a <= 0 !== b <= 0 ? [[p[0] + (n[0] - p[0]) * a / (a - b), p[1] + (n[1] - p[1]) * a / (a - b)]] : [])]; });
    if (poly.length > 2) out.push('M' + poly.map(p => `${(p[0] + X).toFixed(1)} ${(p[1] + Y).toFixed(1)}`).join('L') + 'Z');
  }
  return out.join('');
}

// ── the picture ──
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const LIGHT = unit([-.42, .62, .66]), HALF = unit([LIGHT[0], LIGHT[1], LIGHT[2] + 1]); // the lamp up on the left; halfway between it and the eye
const n1 = v => +v.toFixed(1), n2 = v => +v.toFixed(2), line = P => P.map(p => n1(p[0]) + ' ' + n1(p[1])).join('L');
// A band along a line that's wider where it's stronger and runs out where there's nothing: [x, y, half its width]. Light on a round wire looks like that, and it takes one path without seams.
function band(P, k = 1) {
  let d = '', run = []; const last = P.length - 1, side = (i, s) => { const p = P[i], a = P[Math.max(0, i - 1)], b = P[Math.min(last, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = p[2] * k * s; return [p[0] - (b[1] - a[1]) / l * w, p[1] + (b[0] - a[0]) / l * w]; };
  const close = () => { if (run.length > 1) d += 'M' + line([...run.map(i => side(i, 1)), ...run.reverse().map(i => side(i, -1))]) + 'Z'; run = []; };
  P.forEach((p, i) => { if (p[2] * k > .05) run.push(i); else close(); }); close(); return d;
}
// The three rings, or one half of each: a round matte wire. The light that falls on it, a soft sheen, and along its edge toward the lamp a fine cool line: that's what one sees of black on black.
// dim(i): how much of the light gets there, 0 to 1.
function wires(s, points, dim) {
  const r = s.wire, last = points.length - 1, layers = [], put = (i, d) => { layers[i] = (layers[i] ?? '') + d; };
  const T = points.map((p, i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(last, i + 1)], x = b[0] - a[0], h = b[1] - a[1]; return unit([x, h * SIN, h * COS]); });
  for (const q of AT) {
    const P = points.map(([x, h]) => seen(s, x, h, q * s.h)); put(0, 'M' + line(P));
    // Where across the wire a lamp in that direction is brightest, and how bright it gets there.
    const lit = (dir, reach, power, wide) => P.map((p, i) => { const c = dot(T[i], dir), n = unit(dir.map((v, k) => v - T[i][k] * c)); return [p[0] + n[0] * r * reach, p[1] - n[1] * r * reach, Math.max(0, 1 - c * c) ** (power / 2) * wide * r * dim(i)]; });
    const body = lit(LIGHT, .24, 1.5, .70), sheen = lit(HALF, .5, 9, .36), rim = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(last, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = (a[0] - b[0]) / l, k = nx * -.5 + ny * -.87, w = Math.min(1, Math.max(0, Math.abs(k) - .07) * 1.5) * Math.max(.55, r * .17) * (.45 + dim(i) * .55), e = (r - w * .8) * Math.sign(k); return [p[0] + nx * e, p[1] + ny * e, w, Math.sign(k)]; }).map((p, i, all) => all[i + 1] && all[i + 1][3] !== p[3] ? [p[0], p[1], 0] : p); // it changes over to the other edge where the ring runs toward the lamp
    put(1, band(body)); put(2, band(body, .72)); put(3, band(body, .42)); put(4, band(sheen)); put(5, band(sheen, .5)); put(6, band(rim));
  }
  const fill = [0, ['#2a303a', .8], ['#3c4451', .7], ['#505b6b', .6], ['#8292a8', .4], ['#b9c8de', .5], ['#cbdaf2', .95]];
  return layers.map((d, i) => i ? `<path d="${d}" fill="${fill[i][0]}" fill-opacity="${fill[i][1]}"/>` : `<path d="${d}" stroke="#08090c" stroke-width="${n2(r * 2)}" stroke-linecap="butt"/>`).join('');
}
// size: where and how large it's drawn, if not as large as it is.
const frame = (s, body, size = '') => `<svg xmlns="http://www.w3.org/2000/svg" ${size || `width="${s.side * 2}" height="${n1(s.h + s.rise * 2)}"`} viewBox="${-s.side} ${n1(-s.h / 2 - s.rise)} ${s.side * 2} ${n1(s.h + s.rise * 2)}" fill="none" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
// What the wire throws on a surface at the depth z: soft, softer the higher the wire is over it, close around the holes.
function shadow(s, z, points, dark = 1) {
  const r = s.wire, P = AT.map(q => points.map(([x, h]) => { const up = h * s.R * COS - z; return [x * s.R + up * .4 + r * .25, -(q * s.h + h * s.R * SIN) + up * 1.05 + r * .5]; }));
  return [[3.4, .07], [2.6, .09], [1.8, .12], [1.1, .14]].map(([w, a]) => `<path d="M${P.map(line).join('M')}" stroke="#000" stroke-width="${n2(r * w)}" stroke-opacity="${n2(a * dark)}"/>`).join('');
}
const some = above.filter((p, i) => i % 2 === 0), shade = s => shadow(s, 0, some);
// Under the pages: first the rail with its rivets and levers, then the lower halves of the rings and what holds them.
const railAt = s => { const k = EYE / (EYE - FOOT * s.R * COS); return { k, X: x => n1((x + s.off) * k - s.off) }; };
const block = (x, top, bw, bh, r) => `<rect x="${n1(x)}" y="${n1(top)}" width="${n1(bw)}" height="${n1(bh)}" rx="${n1(r)}" fill="url(#ring-rail-dark)" stroke="#07080a"/><path d="M${n1(x + r)} ${n1(top + .9)}h${n1(bw - r * 2)}" stroke="#a9bbd8" stroke-opacity=".75" stroke-width="1.1"/>`;
function rail(s) {
  const R = s.R, w = R * .36, z = FOOT * R * COS, { k, X } = railAt(s), H = s.h / 2 + s.rise - 1;
  // Brushed: fine lines along the rail, some lighter, some darker, over a soft round of light.
  const grain = [0, .5, -.4, .3, .9, -.2, -.7, .4, -.1, .8, .1, -.6, .5, -.3, .7, 0, -.8, .3, .6, -.5, .2, -.2, .5, -.6, 0], n = grain.length - 1;
  const stops = grain.map((g, i) => { const x = i / n, l = 66 + 62 * Math.sin(Math.min(1, x * 1.25) * Math.PI) ** .8 * (x < .8 ? 1 : 0) + (x >= .8 ? 14 : 0) + g * 9; return `<stop offset="${n2(x)}" stop-color="rgb(${Math.round(l * .92)},${Math.round(l)},${Math.round(l * 1.13)})"/>`; }).join('');
  const defs = `<defs><linearGradient id="ring-rail">${stops}</linearGradient><linearGradient id="ring-rail-fall" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".22"/><stop offset=".35" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-opacity=".26"/></linearGradient><linearGradient id="ring-rail-dark" x2="0" y2="1"><stop stop-color="#3a404b"/><stop offset=".3" stop-color="#1b1e25"/><stop offset="1" stop-color="#0c0d11"/></linearGradient><radialGradient id="ring-rail-dot" cx=".38" cy=".3"><stop stop-color="#e6edf8"/><stop offset=".5" stop-color="#8b95a5"/><stop offset="1" stop-color="#2a2e36"/></radialGradient><clipPath id="ring-rail-on"><rect x="${X(-w)}" y="${n1(-H)}" width="${n1(w * 2 * k)}" height="${n1(H * 2)}"/></clipPath></defs>`;
  const plate = (fill, more = '') => `<rect x="${X(-w)}" y="${n1(-H)}" width="${n1(w * 2 * k)}" height="${n1(H * 2)}" rx="${n1(R * .16)}" fill="${fill}"${more}/>`;
  let out = defs + plate('url(#ring-rail)') + plate('url(#ring-rail-fall)', ' stroke="#07080a" stroke-opacity=".8"') + `<path d="M${n1(X(-w) + .9)} ${n1(-H + R * .2)}V${n1(H - R * .2)}" stroke="#d6e2f6" stroke-opacity=".6"/>`;
  for (const v of [-.27, -.09, .09, .27]) { const y = v * s.h * k, c = R * .12; out += `<circle cx="${X(0)}" cy="${n1(y + .7)}" r="${n1(c + .8)}" fill="#000" fill-opacity=".5"/><circle cx="${X(0)}" cy="${n1(y)}" r="${n1(c)}" fill="url(#ring-rail-dot)"/>`; }
  out += `<g clip-path="url(#ring-rail-on)">${shadow(s, z, some, 1.2)}</g>`;
  for (const e of [-1, 1]) { const bh = Math.min(R * .74, Math.max(7, s.h * .14 - R * .9)), top = e < 0 ? -H : H - bh; out += block(X(-R * .45), top, R * .9 * k, bh, R * .2) + `<path d="M${[.42, .6].map(f => `${X(-R * .2)} ${n1(top + bh * f)}H${X(R * .2)}`).join('M')}" stroke="#a9bbd8" stroke-opacity=".5" stroke-width="1.1"/>`; }
  return out;
}
function lower(s) {
  // Less light gets down there, and it's seen through the page; only at the holes it's as bright as above them.
  const m = below.length - 1, R = s.R, { k, X } = railAt(s); let out = wires(s, below, i => .5 + .5 * Math.max(0, 1 - Math.min(i, m - i) / m * 7));
  for (const q of AT) out += block(X(-R * .27), -(q * s.h + FOOT * R * SIN) * k - R * .24, R * .54 * k, R * .48, R * .12);
  return out;
}
// Over the pages: the upper halves.
const upper = s => wires(s, top, () => 1), PARTS = [rail, lower, upper, shade];
// All four next to each other, for the graphics card (rings3d.js): each in a column cw wide, drawn ratio times as large and moved by [x, y] pixels.
export const sheet = (s, ratio, cw, ch, [x, y]) => `<svg xmlns="http://www.w3.org/2000/svg" width="${cw * 4}" height="${ch}">${PARTS.map((f, i) => frame(s, f(s), `x="${i * cw + x}" y="${y}" width="${s.side * 2 * ratio}" height="${(s.h + s.rise * 2) * ratio}"`)).join('')}</svg>`;
// For a picture of the pages (poster.js), ratio times as large: what lies under them, and what lies over them.
export const halves = (s, ratio) => [rail(s) + lower(s), upper(s)].map(body => frame(s, body, `width="${n1(s.side * 2 * ratio)}" height="${n1((s.h + s.rise * 2) * ratio)}"`));
// A picture's address, for CSS and for the graphics card.
export const address = svg => 'data:image/svg+xml,' + encodeURIComponent(svg);

// ── without 3D ── The picture in three layers of the book: rail (under the pages), under and over (over the pages; while one turns, it lies between these two).
const el = (cls, html) => Object.assign(document.createElement('i'), { className: cls, innerHTML: html });
const drawn = new WeakMap(); let kept = null; // the last picture: the next binder has the same size, nearly always
export function lay(book) {
  const base = el('rail', ''), under = el('rings under', ''), over = el('rings', ''), layers = [base, under, over]; for (const l of layers) l.setAttribute('aria-hidden', 'true'); book.prepend(base); book.append(under, over);
  // Drawn for exactly the size the page has, whatever changes it (window, pockets, bars that come and go), before anything of it is on the screen.
  new ResizeObserver(([e], watch) => {
    if (!book.isConnected) { watch.disconnect(); return; } // another page has taken its place
    const { width: W, height: h } = e.contentRect; if (!W || !h) return; const two = +book.style.getPropertyValue('--sides') !== 1, w = two ? W / 2 - SPINE : W, was = drawn.get(book); if (was && Math.abs(was.w - w) < .05 && Math.abs(was.h - h) < .05 && was.two === two) return;
    if (!kept || kept.s.w !== w || kept.s.h !== h || kept.s.two !== two) { const s = shape(w, h, two); kept = { s, low: frame(s, rail(s) + lower(s)), high: frame(s, upper(s)), shade: `url("${address(frame(s, shade(s)))}")` }; }
    const { s } = kept; drawn.set(book, s); base.innerHTML = kept.low; under.innerHTML = over.innerHTML = kept.high; for (const l of layers) Object.assign(l.style, { left: `calc(${two ? '50%' : '0px'} - ${s.side}px)`, top: -s.rise + 'px', width: s.side * 2 + 'px', height: h + s.rise * 2 + 'px' });
    book.style.setProperty('--shade', kept.shade); book.style.setProperty('--shade-at', -s.side - s.gap + 'px'); book.style.setProperty('--shade-wide', s.side * 2 + 'px');
  }).observe(book);
}
// A page turns: angle a. Its hole cuts the rings in two. null: it lies again.
export function part(book, a) {
  const s = drawn.get(book), under = book.querySelector(':scope > .rings.under'), over = book.querySelector(':scope > .rings:not(.under)'); if (!s || !over) return;
  if (a === null) { under.style.clipPath = over.style.clipPath = ''; return; }
  under.style.clipPath = `path("${behind(s, a, 1.2)}")`; over.style.clipPath = `path(evenodd,"M0 0H${s.side * 2}V${n1(s.h + s.rise * 2)}H0Z${behind(s, a)}")`;
}
