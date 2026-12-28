// How many pixels the 3D pages are drawn with. What lies still always gets all of them; only while something moves may there be fewer, and only if that makes it faster.
// saw(dt, moving) hears how long each drawn picture took. A few slow ones in a row (pictures arriving, a program being built) say nothing: the middle one of many counts.
const SMOOTH = .024, SLOW = .036, MANY = 24, middle = a => [...a].sort((x, y) => x - y)[a.length >> 1];
export const fullOf = (density, w, h) => Math.max(1, Math.min(density || 1, 3, Math.max(2, Math.sqrt(4e6 / (w * h || 1))))); // big windows get by with 2
export function pacer(full) {
  const top = Math.min(full, 2), steps = [...new Set([top, top * .75, top * .5].map(r => Math.max(1, r)))];
  let at = 0, moves = [], stills = [], first = 0, settled = steps.length < 2, still = false, late = 0;
  return {
    full,
    ratio: moving => moving ? steps[at] : full,
    get weak() { return still || at > 0; }, // the light that wanders by itself stays off then
    get hopeless() { return late > 2.5; }, // seconds of stuttering that fewer pixels didn't cure
    saw(dt, moving) {
      const list = moving ? moves : stills; list.push(dt); if (list.length < MANY) return;
      const m = middle(list), took = list.reduce((a, b) => a + b); list.length = 0;
      if (!moving) { if (m > .026) still = true; return; }
      if (!settled) {
        if (!at) { if (m > SMOOTH) { first = m; at = 1; } }
        else if (m <= SMOOTH) settled = true;
        else if (at < steps.length - 1) at++;
        else { settled = true; if (m > first * .85) at = 0; } // it was never the pixels: a phone saving power, or a busy one
      }
      late = settled && m > SLOW ? late + took : Math.max(0, late - took);
    },
  };
}
