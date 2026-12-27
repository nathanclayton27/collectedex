// How a page bends while it turns. u runs from 0 (lying on the right) to 1 (lying on the left).
// Returns the sheet's angle at the spine and at its free edge, in radians: 0 is flat on the right, π flat on the left.
//
// The free edge leads at first and follows at the end. BEND has to stay below 1: then every part of the sheet stands upright at the
// same moment, u = .5. With more, one part already lies flat while another still stands, and the cards on it look cut in half.
export const BEND = .8;
const keep = x => Math.min(Math.PI - .005, Math.max(.005, x));
export function bendAt(u) {
  const c = Math.min(1, Math.max(0, u)), lead = BEND * Math.sin(c * 2 * Math.PI) / 2;
  return [keep(u * Math.PI - lead), keep(u * Math.PI + lead)];
}
