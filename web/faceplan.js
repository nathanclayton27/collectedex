// What "One face" (face.js) has to work out: where a card lies so that its two eyes are on the same two points as those of every other card, how long each one stays, which cards the video takes. Nothing in here needs a page: the build uses it too (build/face.js), and test/face.test.js checks it.
export const HIGH = 88 / 63, LEAST = 15; // a card's height, as a part of its width; and how many cards a face needs to have a page
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };

// e: the eyes on the card, [left x, y, right x, y] in thousandths of its width and height (site/eyes.json), and for a face from the side by how many degrees the line between the two points leans. → the card's width, its turn, and where its upper left corner is when the eyes lie `apart` from each other around (cx, cy).
export function pinned(e, cx, cy, apart) {
  const dx = (e[2] - e[0]) / 1000, dy = (e[3] - e[1]) / 1000 * HIGH, lean = (e[4] ?? 0) * Math.PI / 180, w = apart / Math.cos(lean) / Math.hypot(dx, dy), turn = lean - Math.atan2(dy, dx);
  return from({ w, turn }, e, cx, cy);
}
// The same card lying upright, w wide, its middle at (x, y). And something between the two: the eyes' middle goes straight there, so nothing swings around.
const mids = e => [(e[0] + e[2]) / 2000, (e[1] + e[3]) / 2000 * HIGH];
export const upright = (e, x, y, w) => { const [mx, my] = mids(e); return { w, turn: 0, mx: x + (mx - .5) * w, my: y + (my - HIGH / 2) * w, x: x - w / 2, y: y - w * HIGH / 2 }; };
export function between(e, a, b, t) { return from({ w: a.w * (b.w / a.w) ** t, turn: mix(a.turn, b.turn, t) }, e, mix(a.mx, b.mx, t), mix(a.my, b.my, t)); }
function from({ w, turn }, e, cx, cy) { const [mx, my] = mids(e), c = Math.cos(turn), s = Math.sin(turn); return { w, turn, mx: cx, my: cy, x: cx - (mx * c - my * s) * w, y: cy - (mx * s + my * c) * w }; }
// A little larger or smaller around the eyes, which stay where they are.
export const grown = (e, p, k) => from({ w: p.w * k, turn: p.turn }, e, p.mx, p.my);
// Where a point of the card is then (0 to 1 across, 0 to 1 down).
export const spot = (p, u, v) => { const c = Math.cos(p.turn), s = Math.sin(p.turn), x = u * p.w, y = v * HIGH * p.w; return [p.x + x * c - y * s, p.y + x * s + y * c]; };

// How long card i of n stays, in ms, and how long the next one takes to lie down: slower at both ends, so one sees where it starts and what it looks like today. Light and dark cards can take turns, so there are never more than five changes a second (three flashes, each there and back, are the limit for people with epilepsy).
export const STEP = 130, pause = (i, n) => i === 0 ? 900 : i < 3 ? 520 : i === n - 1 ? 1900 : Math.round(clamp(310 - (n - 40) * 2, 210, 310));

// ── the video ── Seven seconds. With more cards than fit in there at that pace it takes some of them (picked). → { list: which cards, holds: how long each one stays }
export const FILM = 7000, FIRST = 700, LAST = 1300, QUICK = 190, SLOW = 620;
// One card of every year first, the first and the last card among them. What room is left goes to the years with the most cards. (Evenly by number, Pikachu's 35 cards of 2026 took the places of ten years.)
function picked(years, m) {
  const n = years.length, spread = (from, count, k) => Array.from({ length: k }, (_, i) => from + (k === count ? i : Math.floor((i + .5) * count / k))), by = []; years.forEach((y, i) => { if (i && years[i - 1] === y) by.at(-1).n++; else by.push({ at: i, n: 1, k: 1 }); });
  if (by.length > m) return Array.from({ length: m }, (_, i) => i === m - 1 ? n - 1 : by[Math.round(i * (by.length - 1) / (m - 1))].at);
  for (let left = m - by.length; left > 0; left--) by.reduce((a, b) => b.k < b.n && (a.k >= a.n || b.n / (b.k + 1) > a.n / (a.k + 1)) ? b : a).k++;
  const list = by.flatMap(y => spread(y.at, y.n, y.k)); list[0] = 0; list[m - 1] = n - 1; return list;
}
export function film(n, years = null) {
  const most = Math.floor((FILM - FIRST - LAST) / QUICK) + 2, m = Math.min(n, most), list = m < 2 ? [0] : years && n > m ? picked(years, m) : Array.from({ length: m }, (_, i) => Math.round(i * (n - 1) / (m - 1))), each = m > 2 ? Math.min(SLOW, (FILM - FIRST - LAST) / (m - 2)) : 0;
  return { list, holds: list.map((_, i) => (i === 0 ? FIRST : i === m - 1 ? LAST : each) - STEP) };
}
// The same film faster or slower: half to twice the speed. What flickers has its limit: three flashes a second, each there and back. Where a quarter of the picture would do that more often, the film slows down.
export const SPEEDS = [.5, .75, 1, 1.25, 1.5, 1.75, 2];
export function paced(holds, speed = 1, turns = []) {
  const step = STEP / speed, each = holds.map(h => (h + STEP) / speed), parts = turns[0]?.length ?? 0;
  if (speed > 1 && parts) for (let calm = false, n = 0; !calm && n < 200; n++) { calm = true;
    for (let i = 1; i < each.length; i++) { const often = Array(parts).fill(0); let j = i, t = 0; for (; j > 0 && t < 1000; t += each[--j]) turns[j].forEach((on, k) => { if (on) often[k]++; }); if (often.filter(k => k > 6).length >= parts / 4) { calm = false; for (let k = j; k < i; k++) each[k] *= 1.04; } } }
  return { step, holds: each.map(x => x - step) };
}
// Which parts of the picture turn with each card. lights: for each card how light they are, 0 to 1. A part turns when it goes the other way than the last time by a tenth or more, and not between two light ones.
export function flips(lights) {
  const last = [...(lights[0] ?? [])], way = last.map(() => 0);
  return lights.map((l, i) => l.map((x, k) => { if (!i) return false; const d = x - last[k], to = Math.sign(d); if (to === way[k]) { last[k] = x; return false; } if (Math.abs(d) < .1 || Math.min(x, last[k]) >= .8) return false; const turned = way[k] !== 0; way[k] = to; last[k] = x; return turned; }));
}
// Where the film is after t ms: which card, with parts for the way to the next.
export function at(holds, t, step = STEP) { let k = 0; while (k < holds.length - 1 && t >= holds[k] + step) t -= holds[k++] + step; return k === holds.length - 1 ? k : k + clamp((t - holds[k]) / step); }
export const long = (holds, step = STEP) => holds.reduce((a, h) => a + h + step, 0);

// ── what to load ── The pictures somebody is about to see, the most important first: [place, large]. at: where they are, to: where they're going, dir: which way, sweep: the finger is on the years, so any card can be next.
// Going slowly, all in full: this one, the next ones, and what lies below it. Sweeping, the small ones, from coarse to fine around the finger. loop: after the last one it begins again.
export function wanted({ at, n, dir = 1, sweep = false, loop = false, ahead = 5, below = 6 }) {
  const t = clamp(Math.round(at), 0, n - 1), out = [], put = (i, big) => { if (i >= 0 && i < n && !out.some(x => x[0] === i && x[1] === big)) out.push([i, big]); }; put(t, false); put(t, true);
  if (sweep) { const near = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(a - t) - Math.abs(b - t)); for (const step of [8, 4, 2, 1]) for (const i of near) if (i % step === 0) put(i, false); return out; }
  const on = i => loop ? (t + dir * i + n) % n : t + dir * i; put(on(1), true); if (!loop) put(t - dir, true); for (let i = 2; i <= ahead; i++) put(on(i), true); for (let i = 1; i <= below; i++) put(t - i, true); return out;
}
// The year under the ticks: each stands at its first card, unless the one before it is too close. → [[i, year]]
export function yearMarks(years, width, least = 42) {
  const all = years.flatMap((y, i) => i && years[i - 1] === y ? [] : [{ i, y, x: clamp((i + .5) / years.length * width, 18, Math.max(18, width - 18)), n: years.filter(z => z === y).length }]), here = [];
  for (const m of all.slice(0, 1).concat(all.slice(1).sort((a, b) => (b === all.at(-1)) - (a === all.at(-1)) || b.n - a.n || a.i - b.i))) if (here.every(o => Math.abs(o.x - m.x) >= least)) here.push(m);
  return here.sort((a, b) => a.i - b.i).map(m => [m.i, m.y, m.x]);
}
