// The outlines of what's printed in the picture, for foil that only shines around it, or only on it (web/foil.js says which; web/app/foilfx.js draws it).
// site/masks.json has one for each card that was looked at, by product number: "W…" for the picture alone, 192 × 128 points, "T…" for the whole card, 128 × 180, or "=…", the same as that card's. ("w…" and "t…" are half as large.)
// They were found once, with a small model and by looking for the foil's own dots in the scans, then made exact along the picture's own edges (refine.js), and every one was looked at. The ones that were wrong are drawn by hand. A card that isn't in it shines all over, as before.
import { foilOf } from '../web/foil.js';
import { chance, near, outlineOf } from '../web/app/foilfx.js';

// Stamped versions and the like have the picture of a card that was looked at: they get its outline, if their foil is in the same place. → all outlines, with those
export function withTwins({ pockets, masks }) {
  const seen = new Map(), out = { ...masks }, place = p => { const { subject, at } = foilOf(p); return p.img && subject && `${p.img} ${at}`; };
  for (const p of pockets) { const t = masks[p.pid], k = t && place(p); if (k && !seen.has(k)) seen.set(k, t[0] === '=' ? t : `=${p.pid}`); }
  for (const p of pockets) if (!(p.pid in out)) { const t = seen.get(place(p)); if (t) out[p.pid] = t; }
  return out;
}

// data/masks/<group>.json, one for every group with such cards, also when it has no outline yet: then nobody asks for a file that isn't there.
export function maskFiles({ pockets, masks }) {
  const files = {};
  for (const p of pockets) { if (!p.gid || !foilOf(p).subject) continue; const f = files[p.gid] ??= {}, t = masks[p.pid]; if (t) f[p.pid] = t[0] === '=' ? masks[t.slice(1)] : t; }
  return files;
}

// Points of 0 and 1, row by row → text. The other way round is outlineOf in web/app/foilfx.js.
export function encode(a, w, h) {
  const out = []; let lo = 0, hi = 0xffffffff; const push = () => { out.push(Math.floor(lo / 0x1000000)); lo = lo * 256 % 0x100000000; hi = (hi * 256 + 255) % 0x100000000; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const mid = lo + Math.floor((hi - lo) * chance(near(a, w, x, y))); if (a[y * w + x]) hi = mid; else lo = mid + 1; while (Math.floor(lo / 0x1000000) === Math.floor(hi / 0x1000000)) push(); }
  // As few last bytes as will do: what's missing counts as 0.
  for (let n = 0; n <= 4; n++) { const unit = 2 ** (32 - 8 * n), v = Math.ceil(lo / unit) * unit; if (v <= hi) { for (let i = 0; i < n; i++) out.push(Math.floor(v / 2 ** (24 - 8 * i)) % 256); break; } }
  while (out.length && !out.at(-1)) out.pop();
  return btoa(String.fromCharCode(...out)).replace(/=+$/, '');
}
export const SIZE = { w: [96, 64], t: [64, 90], W: [192, 128], T: [128, 180] };
export const pack = (a, shape) => shape + encode(a, ...SIZE[shape]);
export const unpack = t => outlineOf(t.slice(1), ...SIZE[t[0]]);
