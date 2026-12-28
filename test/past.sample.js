// Made-up price history, for tests and for looking at the pages before there's a real one. Never part of the site: nothing in build/ or web/ reads this.
// It ends at the prices given and goes back week by week. How often and how far a price moves was measured between two real days a week apart.
import { FIRST, WEEK, weekOf } from '../build/past.js';
import { cents } from '../web/past.js';

// Up to which price: how often it stays the same for a week, and how far half of the moves go.
const MOVES = [[0.5, 0.36, 0.074, 0.9], [2, 0.38, 0.03, 1.05], [10, 0.33, 0.021, 1.15], [50, 0.45, 0.015, 1.25], [200, 0.58, 0.013, 1.5], [Infinity, 0.69, 0.013, 1.5]];
export const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };

// prices: [[id, dollars, the day it came out]]. → [{ day, of: Map of id → cents }], oldest first
export function sample(prices, { to, weeks = weekOf(to) + 1, seed = 7, gaps = 0.004, missing = [] }) {
  const roll = dice(seed), bell = () => Math.sqrt(-2 * Math.log(1 - roll())) * Math.cos(2 * Math.PI * roll()), last = weekOf(to);
  const points = Array.from({ length: weeks }, (_, i) => ({ day: new Date(Date.parse(FIRST) + (last - weeks + 1 + i) * WEEK).toISOString().slice(0, 10), of: new Map() }));
  // Everything together goes up and down a little too.
  const tide = points.map((_, i) => 0.0016 * Math.sin(i / 9) + 0.003 * Math.sin(i / 23 + 1));
  for (const [id, now, out = '1999-01-01'] of prices) {
    let v = now, quiet = roll() < 0.12 ? 0.9 : 0; const drift = bell() * 0.004, first = weekOf(out) - 2;
    for (let i = weeks - 1; i >= 0 && last - weeks + 1 + i >= first; i--) {
      if (roll() >= gaps) points[i].of.set(id, Math.max(1, cents(v)));
      const [, same, half, wide] = MOVES.find(m => v < m[0]);
      if (roll() < Math.max(same, quiet)) continue;
      // New cards start dear and settle.
      const settling = Math.max(0, 0.09 - 0.012 * (last - weeks + 1 + i - first));
      v *= Math.exp(Math.sign(roll() - 0.5) * Math.min(0.9, half * Math.exp(wide * bell())) - drift - tide[i] + settling);
      v = Math.max(0.01, v);
    }
  }
  return points.filter(p => !missing.includes(p.day));
}
