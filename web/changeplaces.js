// Things in a row that change places: the pinned names on the front page (app/pinrow.js) and the spines on the shelf (shelfmove.js).
// The order after one of n goes from place `from` to place `to`, as a list of the old places, for all of them.
export const moved = (all, from, to) => { const l = Array.from({ length: all }, (_, i) => i); l.splice(to, 0, ...l.splice(from, 1)); return l; };
// Where it lands: as many places over as things whose middle it has passed. mid: the middles of all that can move, at: the middle of the one on its way, now.
export const place = (mid, from, at) => { let to = from; while (to < mid.length - 1 && at > mid[to + 1]) to++; while (to > 0 && at < mid[to - 1]) to--; return to; };
