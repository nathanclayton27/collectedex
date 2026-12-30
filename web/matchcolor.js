// Which cards look good next to each other, by the colors of their pictures. The build works those out (build/match.js) and web/match.js makes pages of nine from them.
// A card's colors: 12 fields of its picture, 3 across and 4 down, and how much of it is of one color. They're compared as people see them (CIELAB).
export const ACROSS = 3, DOWN = 4, FIELDS = 12;

// ── one card in 15 bytes ── who: the Pokémon, or a number made from the title, so nobody is on a page twice; prize: one of the cards that are left out of the binders unless somebody wants them; open: its picture fills the card; pure: how much is of one color, 0 to 15.
// Light and dark in 8 steps for each field, the two halves of color for every two fields, each between the least and the most this card has.
export const SIZE = 15;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, YS = [0, 255], AS = [-128, 192], BS = [-128, 128];
export function pack({ who = 0, prize = 0, open = 0, pure = 0, rgb }) {
  const out = new Uint8Array(SIZE); let at = 0; const put = (v, bits) => { for (let i = bits - 1; i >= 0; i--, at++) if (v >> i & 1) out[at >> 3] |= 128 >> (at & 7); }, step = (v, bits, lo, hi) => Math.round(clamp((v - lo) / (hi - lo), 0, 1) * ((1 << bits) - 1));
  const Y = [], A = [], B = []; for (let i = 0; i < FIELDS; i++) { const r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2]; Y.push(r / 4 + g / 2 + b / 4); A.push(r - b); B.push(g - (r + b) / 2); }
  const half = l => [0, 1, 2, 3, 4, 5].map(i => { const at = (i > 2 ? 6 : 0) + i % 3; return (l[at] + l[at + 3]) / 2; });
  put(who, 12); put(prize ? 1 : 0, 1); put(open ? 1 : 0, 1); put(pure, 4);
  for (const [l, [lo, hi]] of [[Y, YS], [half(A), AS], [half(B), BS]]) { const a = step(Math.min(...l), 5, lo, hi), z = step(Math.max(...l), 5, lo, hi), from = lo + (hi - lo) * a / 31, to = Math.max(from + 1, lo + (hi - lo) * z / 31); put(a, 5); put(z, 5); for (const v of l) put(step(v, 3, from, to), 3); }
  return out;
}
// The same colors with what the catalog says about the card.
export function stamp(bytes, { who = 0, prize, open }) { const out = Uint8Array.from(bytes); out[0] = who >> 4; out[1] = (who & 15) << 4 | (prize ? 8 : 0) | (open ? 4 : 0) | out[1] & 3; return out; }
export function unpack(bytes, start = 0) {
  let at = start * 8; const get = bits => { let v = 0; for (let i = 0; i < bits; i++, at++) v = v << 1 | bytes[at >> 3] >> (7 - (at & 7)) & 1; return v; };
  const who = get(12), prize = get(1), open = get(1), pure = get(4), part = (n, [lo, hi]) => { const from = lo + (hi - lo) * get(5) / 31, to = Math.max(from + 1, lo + (hi - lo) * get(5) / 31); return Array.from({ length: n }, () => from + (to - from) * get(3) / 7); };
  const Y = part(12, YS), A = part(6, AS), B = part(6, BS), rgb = new Array(36);
  for (let i = 0; i < FIELDS; i++) { const h = (i > 5 ? 3 : 0) + i % 3, g = Y[i] + B[h] / 2, m = Y[i] - B[h] / 2; rgb[i * 3] = clamp(Math.round(m + A[h] / 2), 0, 255); rgb[i * 3 + 1] = clamp(Math.round(g), 0, 255); rgb[i * 3 + 2] = clamp(Math.round(m - A[h] / 2), 0, 255); }
  return { who, prize, open, pure, rgb };
}
// The colors of a picture from its points, 18 across and 24 down, three numbers each, without the card's edge (EDGE).
export const EDGE = [.04, .03, .96, .97], POINTS = [18, 24];
export function measure(px) {
  const [W, H] = POINTS, rgb = [], n = W / ACROSS * (H / DOWN); let sx = 0, sy = 0, all = 0;
  for (let y = 0; y < DOWN; y++) for (let x = 0; x < ACROSS; x++) { const s = [0, 0, 0]; for (let j = 0; j < H / DOWN; j++) for (let k = 0; k < W / ACROSS; k++) for (let c = 0; c < 3; c++) s[c] += px[((y * H / DOWN + j) * W + x * W / ACROSS + k) * 3 + c]; for (const v of s) rgb.push(Math.round(v / n)); }
  for (let q = 0; q < W * H * 3; q += 3) { const r = px[q] / 255, g = px[q + 1] / 255, b = px[q + 2] / 255, most = Math.max(r, g, b), c = most - Math.min(r, g, b); if (c < .06) continue; const h = (most === r ? (g - b) / c : most === g ? (b - r) / c + 2 : (r - g) / c + 4) * Math.PI / 3; sx += Math.cos(h) * c; sy += Math.sin(h) * c; all += c; }
  return { rgb, pure: all ? Math.round(Math.hypot(sx, sy) / all * 15) : 0 };
}

// ── all of them, as data/match.bin has them ── how many numbers, then how far each is from the one before, twice that and one more for a number that's another print of a card that's in here; seven bits to a byte. Then for each of those how far the number is that has its colors, and then the colors of the others.
export function write(cards, same = {}) {
  const l = [...Object.keys(cards), ...Object.keys(same)].map(Number).sort((a, b) => a - b), steps = [], far = [], put = (to, n) => { while (n > 127) { to.push(n & 127 | 128); n = Math.floor(n / 128); } to.push(n); }; let last = 0;
  for (const pid of l) { const is = same[pid]; put(steps, (pid - last) * 2 + (is ? 1 : 0)); last = pid; if (is) { const d = is - pid; put(far, d < 0 ? -d * 2 + 1 : d * 2); } }
  const main = l.filter(p => !same[p]), out = new Uint8Array(4 + steps.length + far.length + main.length * SIZE); new DataView(out.buffer).setUint32(0, l.length, true); out.set(steps, 4); out.set(far, 4 + steps.length); main.forEach((p, i) => out.set(cards[p], 4 + steps.length + far.length + i * SIZE)); return out;
}
export function open(bytes) {
  let at = 4; const all = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true), get = () => { let n = 0, by = 1, b; do { b = bytes[at++]; n += (b & 127) * by; by *= 128; } while (b & 128); return n; };
  const pids = [], twins = []; let last = 0; for (let i = 0; i < all; i++) { const v = get(); last += v >> 1; (v & 1 ? twins : pids).push(last); }
  const same = new Map(twins.map(p => { const d = get(); return [p, p + (d & 1 ? -(d >> 1) : d >> 1)]; }));
  return { pids, same, at, bytes, of: new Map(pids.map((p, i) => [p, i])) };
}

// ── as people see it ──
const LIN = Float32Array.from({ length: 256 }, (_, v) => (v /= 255) > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92), f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
export function lab(r, g, b) { const R = LIN[r], G = LIN[g], B = LIN[b], x = f((R * .4124 + G * .3576 + B * .1805) / .9505), y = f(R * .2126 + G * .7152 + B * .0722), z = f((R * .0193 + G * .1192 + B * .9505) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; }

// What's compared of every card, in long rows of numbers: twenty thousand small objects would take a phone too much room. more: how many can be added later, cards the build hasn't seen yet.
export function shelf(n, more = 8) {
  const K = { n: 0, pid: new Int32Array(n + more), who: new Int16Array(n + more), bits: new Uint8Array(n + more), pure: new Float32Array(n + more), cells: new Float32Array((n + more) * 36), steps: new Float32Array((n + more) * 36), mean: new Float32Array((n + more) * 5), rgb: new Uint8Array((n + more) * 36) }; const order = new Array(FIELDS);
  K.add = (pid, { who, prize, open, pure, rgb }) => {
    const i = K.n++, o = i * 36, m = i * 5; K.pid[i] = pid; K.who[i] = who; K.bits[i] = (prize ? 1 : 0) | (open ? 2 : 0); K.pure[i] = pure / 15 * 100; K.rgb.set(rgb, o); let L = 0, a = 0, b = 0;
    for (let c = 0; c < FIELDS; c++) { const v = lab(rgb[c * 3], rgb[c * 3 + 1], rgb[c * 3 + 2]); K.cells.set(v, o + c * 3); L += v[0]; a += v[1]; b += v[2]; order[c] = c; }
    order.sort((x, y) => K.cells[o + x * 3] - K.cells[o + y * 3]); for (let c = 0; c < FIELDS; c++) for (let j = 0; j < 3; j++) K.steps[o + c * 3 + j] = K.cells[o + order[c] * 3 + j];
    K.mean.set([L / 12, a / 12, b / 12, Math.hypot(a / 12, b / 12), Math.atan2(b, a)], m); return i;
  };
  return K;
}
const far = (P, p, Q, q) => { const x = (P[p] - Q[q]) * .8, y = P[p + 1] - Q[q + 1], z = P[p + 2] - Q[q + 2]; return Math.sqrt(x * x + y * y + z * z); }; // this runs 300,000 times for a page, and Math.hypot is far slower
// Cards whose picture fills them go with each other, and those with a frame too: a yellow frame beside a painting looks like a mistake.
// An energy is the purest color there is and would be on every page, so it only comes to another energy.
export const ENERGY = 3900; const ODD = 14, frame = (K, a, b) => ((K.bits[a] ^ K.bits[b]) & 2 ? ODD : 0) + (K.who[b] >= ENERGY && K.who[a] < ENERGY ? 60 : 0);
// How different two cards are: dark parts compared with dark ones and light ones with light ones, and both as a whole.
export function apart(K, a, b) { let s = 0; for (let c = 0; c < 36; c += 3) s += far(K.steps, a * 36 + c, K.steps, b * 36 + c); return s / 12 + Math.hypot(K.mean[a * 5 + 1] - K.mean[b * 5 + 1], K.mean[a * 5 + 2] - K.mean[b * 5 + 2]) * 1.5 + (100 - K.pure[b]) * .1 + frame(K, a, b); }
// A pocket that wants a certain color: turn is how far around the color circle from the card in the middle. And how badly a card fits there.
const wants = (K, from, turn) => { const c = Math.max(26, K.mean[from * 5 + 3]), a = K.mean[from * 5 + 4] + turn; return [clamp(K.mean[from * 5], 38, 68), a, c]; };
const round = Math.PI * 2, misfit = (K, i, w) => { const m = i * 5, d = Math.abs(K.mean[m + 4] - w[1]) % round; return Math.min(d, round - d) * 40 + Math.max(0, w[2] * .9 - K.mean[m + 3]) * 1.1 + Math.abs(K.mean[m] - w[0]) * .35 + (100 - K.pure[i]) * .12; };
// The nine pockets, and how far around the circle each is: a slant from the upper left to the lower right, or all the way around the middle.
const TURNS = { fade: [-1, -.55, 0, -.45, 0, .45, 0, .55, 1].map(x => x * 1.25), wheel: [0, 1, 2, 7, 0, 3, 6, 5, 4].map(x => x * Math.PI / 4) };
export const LOOKS = ['one', ...Object.keys(TURNS)];
// How well the edges of neighbors go over into each other.
function seams(K, l) {
  let s = 0; for (let i = 0; i < 9; i++) { const a = l[i]; if (a == null) continue;
    if (i % 3 < 2 && l[i + 1] != null) for (let y = 0; y < 4; y++) s += far(K.cells, a * 36 + (y * 3 + 2) * 3, K.cells, l[i + 1] * 36 + y * 9) / 4;
    if (i < 6 && l[i + 3] != null) for (let x = 0; x < 3; x++) s += far(K.cells, a * 36 + (9 + x) * 3, K.cells, l[i + 3] * 36 + x * 3) / 3; } return s;
}
// Nine cards in their order, the first one in the middle; null where nothing fits any more. look: one, fade or wheel. page: 0 the best ones, 1 the next best … bar(i): leave it out. Only when the middle one is alone there's no page.
export function together(K, first, look, { page = 0, bar = () => false } = {}) {
  const used = new Set([K.who[first]]), taken = new Set([first]), free = i => !taken.has(i) && !used.has(K.who[i]) && !bar(i), take = i => { taken.add(i); used.add(K.who[i]); return i; }, out = Array(9).fill(null); out[4] = first;
  if (look === 'one') {
    const near = new Float32Array(K.n), l = [], all = page * 8 + 8; let got; for (let i = 0; i < K.n; i++) if (i !== first && !bar(i)) { near[i] = apart(K, first, i); l.push(i); }
    // Putting all of them in order takes longest. The nearest few hundred are enough, unless too many of them show the same Pokémon.
    const count = new Uint32Array(400); for (const i of l) count[Math.min(399, Math.floor(near[i]))]++; let to = 0; for (let n = 0; to < 400 && n < 300; to++) n += count[to];
    for (const most of [to, Infinity]) { got = []; for (const i of l.filter(i => near[i] < most).sort((a, b) => near[a] - near[b])) { if (got.length === 8) break; if (!free(i)) continue; take(i); if (taken.size <= all - 7) { used.delete(K.who[i]); continue; } got.push(i); } if (got.length === 8 || most === Infinity) break; taken.clear(); taken.add(first); used.clear(); used.add(K.who[first]); }
    if (!got.length) return null; for (const i of [1, 3, 5, 7, 0, 2, 6, 8]) out[i] = got.shift() ?? null;
    // Two change places as long as that makes the page smoother.
    let now = out, best = seams(K, now); for (let round = 0, better = true; better && round < 12; round++) { better = false; for (let i = 0; i < 9; i++) for (let j = i + 1; j < 9; j++) { if (i === 4 || j === 4 || now[i] == null || now[j] == null) continue; const next = [...now]; [next[i], next[j]] = [next[j], next[i]]; const s = seams(K, next); if (s < best - .01) { now = next; best = s; better = true; } } }
    return now;
  }
  const best = want => { let win = null, low = Infinity; for (let i = 0; i < K.n; i++) { const s = misfit(K, i, want) + frame(K, first, i); if (s < low && free(i)) { low = s; win = i; } } return win; };
  for (let turn = 0; turn <= page; turn++) for (const i of [1, 3, 5, 7, 0, 2, 6, 8]) { const win = best(wants(K, first, TURNS[look][i])); if (win == null) { if (turn) return null; continue; } out[i] = take(win); if (turn < page) used.delete(K.who[win]); }
  return out.some((x, i) => x != null && i !== 4) ? out : null;
}
// Another card for one pocket of a page that's there already.
export function instead(K, first, page, at, look, bar = () => false) {
  const used = new Set(page.filter((x, i) => x != null && i !== at).map(i => K.who[i])), here = new Set(page), want = look === 'one' ? null : wants(K, first, TURNS[look][at]); let win = null, low = Infinity;
  for (let i = 0; i < K.n; i++) { const s = want ? misfit(K, i, want) + frame(K, first, i) : apart(K, first, i); if (s < low && !here.has(i) && !used.has(K.who[i]) && !bar(i)) { low = s; win = i; } } return win;
}
