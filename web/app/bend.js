// How a page bends while it turns. u runs from 0 (lying on the right) to 1 (lying on the left).
// Returns the sheet's angle at the spine and at its free edge, in radians: 0 is flat on the right, π flat on the left.
//
// The free edge leads at first and follows at the end. BEND has to stay below 1: then every part of the sheet stands upright at the
// same moment, u = .5. With more, one part already lies flat while another still stands, and the cards on it look cut in half.
export const BEND = .8;
const keep = x => Math.min(Math.PI - .001, Math.max(.001, x)); // as good as flat: with .005 all on the page moved by half a pixel when it began to turn
export function bendAt(u) {
  const c = Math.min(1, Math.max(0, u)), lead = BEND * Math.sin(c * 2 * Math.PI) / 2;
  return [keep(u * Math.PI - lead), keep(u * Math.PI + lead)];
}

// How far such a sheet covers the pages under it, seen from the eye at (ex, ez): [on the left, on the right], measured from the spine.
// a and z are its angles at the spine and at the free edge, long is its length, sx and sz how far it has slid along the rings (rings.js). The covered part ends in a straight line, because the sheet only bends one way.
export function covers(a, z, long, ex, ez, sx = 0, sz = 0) {
  const k = z - a; let left = 0, right = 0;
  for (let i = 1; i <= 16; i++) {
    const s = i / 16, x = Math.abs(k) < .002 ? s * Math.cos(a) : (Math.sin(a + k * s) - Math.sin(a)) / k, y = Math.abs(k) < .002 ? s * Math.sin(a) : (Math.cos(a) - Math.cos(a + k * s)) / k;
    const at = ex + (x * long + sx - ex) * ez / Math.max(1, ez - y * long - sz); left = Math.max(left, -at); right = Math.max(right, at);
  }
  return [left, right];
}
