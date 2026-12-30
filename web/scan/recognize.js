// Which card is in this picture? The same code runs in the page and in the tests (tools/exam.mjs).
import { straighten, rect, homography, at } from './geom.js';
import { plain, edges, W, H, PLAIN, EDGES } from './desc.js';
import { template, align, grey, local, tell, over, flat, tint, shade } from './align.js';
const TW = 60, TH = 84, FW = 400, FH = 560;
// How sure is sure (chosen on the practice photos, tools/exam.mjs)
// score: how well the whole card agrees with the picture, art: its drawing alone, plain and ahead: enough without the drawing if it's this good and this far ahead of every other drawing, close: others within this are compared where they differ, lean: how much clearer one of those must be, there: is a card there at all, like: a fingerprint this near is nearly always the right drawing, least: under this it's no card at all but a table or a carpet (.06 on boards; the vaguest of 630 photos of cards had .10)
export const SURE = { score: .36, art: .42, plain: .5, ahead: .14, close: .15, lean: .15, against: .3, there: .4, like: .75, least: .09 };
// net: only for comparing (tests): a network's values instead of the plain ones, { frame, card } → values
export function recognizer({ net, base, corners, picture, twins = () => [], equal = (a, b) => a === b }) {
  // base: { n, k, P (values × k), off (k), D (n × k, 8 bits), twins (i → those with the same art) }
  const fe = new Float32Array(EDGES), fp = new Float32Array(PLAIN), templates = new Map();
  const frameValues = net?.frame ?? (s => edges(s, fe)), cardValues = net?.card ?? (s => plain(s, fp));
  // Where are the corners? In shares of what the network was shown; last number: is there a card at all
  function guess(c, v) { const { A, B, m, h, o } = c, z = new Float32Array(h), r = new Float32Array(9); for (let j = 0; j < h; j++) z[j] = c.a[j]; for (let i = 0; i < v.length; i++) { const u = v[i]; if (u) for (let j = 0, q = i * h; j < h; j++, q++) z[j] += u * A[q]; }
    // z: the principal values; then one hidden layer
    const y = new Float32Array(m); for (let i = 0; i < m; i++) { let s = c.b1[i]; for (let j = 0, q = i * h; j < h; j++, q++) s += z[j] * B[q]; y[i] = s > 0 ? s : 0; } for (let i = 0; i < 9; i++) { let s = c.b2[i]; for (let j = 0, q = i * m; j < m; j++, q++) s += y[j] * o[q]; for (let j = 0, q = i * h; j < h; j++, q++) s += z[j] * c.S[q]; r[i] = s; } return r; }
  const wider = (q, by) => { const m = homography([[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]], q); return m ? [[-by, -by], [by, -by], [by, by], [-by, by]].map(p => at(m, p[0], p[1])) : q; };
  const back = (area, r) => { const m = homography(rect(1, 1), area); return [0, 1, 2, 3].map(j => at(m, r[j * 2], r[j * 2 + 1])); };
  // From an area (four corners) of the picture to the corners of the card in it
  async function find(s, area, rounds = 1, close = false) {
    let r = guess(corners[close || 'coarse'] ?? corners.coarse, await frameValues(straighten(s, area, W, H))), q = back(area, r), there = r[8];
    for (let i = 0; i < rounds; i++) { const a = wider(q, .5 / .81); r = guess(corners.fine, await frameValues(straighten(s, a, W, H))); q = back(a, r); there = Math.min(there, r[8]); } return { q, there };
  }
  async function nearest(s, q, count = 12) {
    const v = await cardValues(straighten(s, q, W, H)), { k, P, D, n, off } = base, y = new Float32Array(k); for (let j = 0; j < k; j++) y[j] = -off[j]; for (let i = 0; i < v.length; i++) { const u = v[i]; if (u) for (let j = 0, p = i * k; j < k; j++, p++) y[j] += u * P[p]; }
    let l = 0; for (const u of y) l += u * u; l = 1 / Math.sqrt(l) / 127 / (base.gain ?? 1); for (let j = 0; j < k; j++) y[j] *= l;
    const best = []; for (let i = 0, p = 0; i < n; i++, p += k) { let t = 0; for (let j = 0; j < k; j++) t += y[j] * D[p + j]; if (best.length < count || t > best[best.length - 1][1]) { let b = best.length; while (b && best[b - 1][1] < t) b--; best.splice(b, 0, [i, t]); if (best.length > count) best.pop(); } } return best;
  }
  const few = (m, n) => { while (m.size >= n) m.delete(m.keys().next().value); }; // the oldest go: an evening of scanning must not fill a phone's memory
  const model = async i => { if (!templates.has(i)) few(templates, 600), templates.set(i, picture(i, false).then(p => { if (!p) return null; const f = (w, h) => template(straighten(p, rect(p.w, p.h), w, h)), t = f(TW, TH); t.small = f(TW / 2, TH / 2); return t; }).catch(() => null)); return templates.get(i); };
  // The nearest ones laid over the photo → sorted by how well they agree
  async function check(s, q, list) { const t = await Promise.all(list.map(i => model(i))); const o = []; list.forEach((i, j) => { if (!t[j]) return; const a = align(s, q, t[j].small, 8), b = align(s, a.score > .3 ? a.q : q, t[j]); o.push({ i, ...b }); }); return o.sort((a, b) => b.score - a.score); }
  // Cards with the same drawing as the best one: which of them is it? list: [{ i, score }], best first → the list in a new order, and whether it's clear
  const pics = new Map(), pic = i => { if (!pics.has(i)) few(pics, 21), pics.set(i, picture(i, true).catch(() => null)); return pics.get(i); };
  async function among(s, q, list, log) {
    list = list.filter(x => x.score > list[0].score - .15).slice(0, 7); const P = await Promise.all(list.map(x => pic(x.i))), ok = list.map((x, n) => ({ ...x, p: P[n], worst: 9, sum: 0 })).filter(x => x.p); if (!ok.length) return { list, clear: false };
    // the photo in the place of the best one's picture, laid exactly; the others laid over that
    const A = ok[0].p, z = align(s, q, A.tm ??= template(straighten(A, rect(A.w, A.h), 150, 210)), 10), I = local(grey(straighten(s, z.q, FW, FH)), FW, FH, Math.round(FW / 40), 12); const C = tint(s, z.q); ok[0].v = flat(A, FW, FH); for (const x of ok) x.c = x.p.tint ??= tint(x.p, rect(x.p.w, x.p.h)); for (const x of ok.slice(1)) x.v = over(A, x.p, FW, FH);
    for (let m = 0; m < ok.length; m++) for (let n = m + 1; n < ok.length; n++) { const x = ok[m], y = ok[n]; if (equal(x.i, y.i)) continue; let d;
      if (x.v && y.v) { const r = tell(x.v, y.v, I, FW, FH); log?.(x.i, y.i, r); d = Math.abs(r.d) > SURE.lean && r.against < Math.max(SURE.against, Math.abs(r.d) * .8) ? r.d : r.whole * SURE.lean * .4; } else d = (x.score - y.score) * 2; const c = shade(x.c, y.c, C); if (c.size > .3) { log?.(x.i, y.i, { d: c.d, against: 0, size: c.size }); d = Math.abs(c.d) < .25 ? d / 4 : c.d * d > 0 || Math.abs(c.d) > .5 ? c.d : 0; }
      x.worst = Math.min(x.worst, d); y.worst = Math.min(y.worst, -d); x.sum += d; y.sum -= d; }
    ok.sort((x, y) => y.worst - x.worst || y.sum - x.sum); return { list: ok, clear: ok[0].worst > SURE.lean, worst: ok[0].worst, q: z.q };
  }
  const agrees = x => x.score >= SURE.score && x.art >= SURE.art;
  async function decide(s, q, near) {
    near ??= await nearest(s, q); let l = await check(s, q, near.slice(0, 5).map(x => x[0]));
    // found but not quite in place: look once more from there
    if (l.length && l[0].score > .25 && l[0].score < .5) { const more = (await nearest(s, l[0].q)).slice(0, 5).map(x => x[0]).filter(i => !l.some(x => x.i === i)); if (more.length) l = [...l, ...await check(s, l[0].q, more)].sort((a, b) => b.score - a.score); }
    if (!l.length) return { state: 'unsure', q, list: near.slice(0, 4).map(([i]) => ({ i, score: 0 })), key: 'u' };
    const best = l[0], other = l.find(x => x !== best && !twins(best.i).includes(x.i) && !equal(x.i, best.i)); if (!agrees(best) && !(best.score > SURE.plain && best.art > .3 && best.score - (other?.score ?? 0) > SURE.ahead)) return { state: 'unsure', q: best.q, list: l.slice(0, 4), key: 'u' };
    // everything with the same drawing, and everything else that agrees nearly as well
    const same = twins(best.i), rest = same.filter(i => !l.some(x => x.i === i)).slice(0, 12), more = rest.length ? await check(s, best.q, rest) : []; let group = [...l.filter(x => x === best || same.includes(x.i) || (agrees(x) && x.score > best.score - SURE.close)), ...more].sort((a, b) => b.score - a.score);
    // one of those is even nearer (a foil Energy looks like another color at first): what has its drawing counts too
    if (group[0].i !== best.i) { const top = group[0], next = twins(top.i).filter(i => !l.some(x => x.i === i) && !rest.includes(i)).slice(0, 12); if (next.length) group = [...group, ...await check(s, top.q, next)].sort((a, b) => b.score - a.score); }
    if (group.every(x => equal(x.i, best.i))) return { state: 'sure', q: best.q, list: l.slice(0, 4), key: 'c' + best.i };
    const r = await among(s, best.q, group), list = r.list; return { state: r.clear ? 'sure' : 'which', q: best.q, list, worst: r.worst, key: r.clear ? 'c' + list[0].i : 'g' + Math.min(...group.map(x => x.i)) };
  }
  // Several ways to find the outline, until one leads to a picture that's very like it; otherwise the two likeliest are looked at closely
  const STARTS = [[.92, 1, 'held'], [1, 2, 'held'], [.97, 1, 'fine'], [1, 1, 'coarse'], [.82, 1, 'held']];
  async function look(s, area, starts = STARTS) {
    const l = []; let there = 0, seen = 0; for (const [z, rounds, kind] of starts) { const f = await find(s, wider(area, z / 2), rounds, kind); seen++; there = Math.max(there, f.there); if (f.there < SURE.there) { if (seen > 1 && !l.length) break; continue; } const near = await nearest(s, f.q); l.push({ ...f, near }); if (near[0][1] > SURE.like) break; }
    const none = { state: 'none', q: null, list: [], there }, card = r => r.state === 'unsure' && r.list[0].score && r.list[0].score < SURE.least ? none : { ...r, there }; if (!l.length) return none; l.sort((a, b) => b.near[0][1] - a.near[0][1]); const r = await decide(s, l[0].q, l[0].near); if (r.state !== 'unsure' || l.length < 2) return card(r);
    const t = await decide(s, l[1].q, l[1].near); return card(t.state !== 'unsure' || t.list[0].score > r.list[0].score ? t : r);
  }
  // A whole photo: the card can be anywhere, and on its side. Large windows first, then smaller ones.
  function windows(w, h) { const o = [], A = W / H, add = (cx, cy, hh, turn) => { const c = turn * Math.PI / 2, ww = hh * A; o.push({ size: hh, turn, q: [[-ww / 2, -hh / 2], [ww / 2, -hh / 2], [ww / 2, hh / 2], [-ww / 2, hh / 2]].map(([x, y]) => [cx + x * Math.cos(c) - y * Math.sin(c), cy + x * Math.sin(c) + y * Math.cos(c)]) }); };
    const all = Math.max(h, w / A), tight = Math.min(h, w / A); for (const turn of [0, 1, 3]) { const big = turn ? Math.max(w, h / A) : all, small = turn ? Math.min(w, h / A) : tight; for (const z of new Set([big, (big + small) / 2, small, small * .72])) { const ww = turn ? z : z * A, hh = turn ? z * A : z, nx = Math.max(1, Math.ceil((w - ww) / ww / .45) + 1), ny = Math.max(1, Math.ceil((h - hh) / hh / .45) + 1); if (nx * ny > 12) continue; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) add(nx > 1 ? ww / 2 + (w - ww) * i / (nx - 1) : w / 2, ny > 1 ? hh / 2 + (h - hh) * j / (ny - 1) : h / 2, z, turn); } } return o; }
  async function photo(s, all = false) {
    const seen = []; let best = null; const better = (a, b) => !b || (rank[a.state] - rank[b.state] || (a.list[0]?.score ?? 0) - (b.list[0]?.score ?? 0)) > 0, rank = { none: 0, unsure: 1, which: 2, sure: 3 };
    for (const turn of [0, 1, 3]) { const l = []; for (const a of windows(s.w, s.h).filter(x => x.turn === turn)) { const g = guess(corners.coarse, await frameValues(straighten(s, a.q, W, H))); if (g[8] > .3) l.push({ q: back(a.q, g), there: g[8] }); } l.sort((a, b) => b.there - a.there);
      for (const c of l.slice(0, 6)) { const f = await find(s, wider(c.q, .5 / .81), 1, 'fine'), mid = f.q.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]), d = Math.hypot(f.q[0][0] - f.q[3][0], f.q[0][1] - f.q[3][1]); if (seen.some(x => Math.hypot(x.mid[0] - mid[0], x.mid[1] - mid[1]) < .03 * d && Math.abs(x.d / d - 1) < .05)) continue; seen.push({ mid, d }); const r = { ...await decide(s, f.q), there: f.there }; if (better(r, best)) best = r; if (!all && best.state === 'sure') return best; }
      if (best && best.state !== 'unsure' && !all) break; }
    return best ?? { state: 'none', q: null, list: [] };
  }
  return { find, nearest, check, among, decide, look, photo, model, wider, back };
}
