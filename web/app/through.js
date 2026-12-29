// What shows through an empty pocket while its page turns. The card behind it lies on the page underneath and stays there; the pocket moves over it like a window:
// first the same card, then its neighbor, then the edge. Here for the turn without 3D; in 3D the pocket's own shader looks it up (glass.js).
import { $, $$, clamp } from './base.js';

// How much a pocket still shows what it shows at rest: 1 while its page lies, 0 as soon as it's clearly on its way. That's nearly always the card that really lies there.
// Not when someone goes ten pages on, and not over a first page: then what a page shows at rest gives way to what's really under it. away: how much of the turn it's away from lying.
export const resting = away => { const x = clamp(away / .12); return 1 - x * x * (3 - 2 * x); };

const EYE = 1700, REACH = 14; // the leaf's perspective (look.js); how far the blur of a card reaches over its edge
const el = cls => Object.assign(document.createElement('div'), { className: cls });

// front: a page on the leaf, a copy of page. below: the page it leaves or comes to lie on. right: which side it lies on. hinge, mid: what the leaf turns around, on the screen. place: where a pocket's card sits (look.js).
// slid(angle): how far the leaf has slid along the rings (rings.js), [right, up, toward the eye]. Everything is measured while the book lies flat. Returns set(away), 0 to 1 of the whole turn.
export function through({ front, page, below, right, hinge, mid, place, slid }) {
  const copies = $$('.pocket', front), side = right ? 1 : -1, moved = a => slid(right ? a : Math.PI - a), moves = [], tray = $('.trio', below); // tray: the three cards on a first page
  let cards; // the page's cards and where they lie; measured only if there's a pocket to look through
  for (const [i, pocket] of $$('.pocket', page).entries()) if (pocket.matches('.empty')) {
    cards ??= $$('.pocket[data-card],.pocket.gap', below).filter(p => $('img', p)).map(p => ({ ...place(p), img: $('img', p), id: p.dataset.paper ?? p.dataset.card ?? p.dataset.behind }));
    const box = pocket.getBoundingClientRect(), hole = place(pocket), own = $('img', copies[i]), mine = cards.find(c => Math.abs(c.left - hole.left) + Math.abs(c.top - hole.top) < 4), same = !!own && mine?.id === pocket.dataset.behind;
    const edge = more => `inset(${[hole.top - box.top, box.right - hole.left - hole.width, box.bottom - hole.top - hole.height, hole.left - box.left].map(x => (x - more).toFixed(1) + 'px').join(' ')} round ${(hole.width * .045 + more).toFixed(1)}px)`;
    // A window, and in it a sheet that's moved against the leaf so it stands still.
    const pane = more => { const see = el('see'), still = el('still' + more); still.style.transformOrigin = `${(hinge - box.left).toFixed(2)}px ${(mid - box.top).toFixed(2)}px`; see.append(still); copies[i].append(see); moves.push({ see, still, own: false, same }); return moves.at(-1); };
    if (own) { const m = pane(''); m.still.append(own); m.own = true; m.edge = edge; }
    // The other cards it comes over.
    const seen = cards.filter(c => !(same && c === mine) && passes(hole, c, side, hinge, mid, moved)), lies = tray?.getBoundingClientRect(), fan = !!lies && passes(hole, lies, side, hinge, mid, moved); if (!seen.length && !fan) continue;
    const m = pane(' near'), put = (x, r) => { Object.assign(x.style, { left: r.left - box.left + 'px', top: r.top - box.top + 'px', width: r.width + 'px', height: r.height + 'px' }); m.still.append(x); }; m.see.style.clipPath = edge(0);
    if (fan) put(tray.cloneNode(true), lies);
    for (const c of seen) { const img = c.img.cloneNode(); img.alt = ''; if (c.img.closest('.gap')) img.style.opacity = .2; put(img, c); } // seen through two pockets, it's fainter still
  }
  return away => {
    const a = clamp(away) * Math.PI, c = Math.cos(a); if (!moves.length || c < .01) return; // upright, or seen from behind
    // The leaf slides, turns and is seen in perspective; this is exactly the opposite.
    const [x, y, z] = moved(a), d = 1 - z / EYE, t = side * Math.tan(a) / EYE, back = `matrix3d(${(d / c).toFixed(6)},${(y * t).toFixed(9)},0,${t.toFixed(9)},0,${(d + t * x).toFixed(6)},0,0,0,0,1,0,${(-x / c).toFixed(3)},${y.toFixed(3)},0,1)`, rest = resting(away);
    for (const m of moves) {
      m.still.style.transform = back; if (!m.same) m.see.style.opacity = (m.own ? rest : 1 - rest).toFixed(3);
      // At rest the blur reaches over the pocket's edge. On the way nothing does.
      if (m.own && m.rest !== rest) { m.rest = rest; m.see.style.clipPath = m.edge(REACH * rest); }
    }
  };
}

// Does a pocket ever come over that card on its way?
function passes(hole, card, side, hinge, mid, moved) {
  for (let i = 0; i < 12; i++) {
    const a = i / 24 * Math.PI, xs = [], ys = [], [sx, sy, sz] = moved(a);
    for (const x of [hole.left, hole.left + hole.width]) for (const y of [hole.top, hole.top + hole.height]) { const s = (x - hinge) * side, k = EYE / (EYE - s * Math.sin(a) - sz); xs.push(hinge + (side * s * Math.cos(a) + sx) * k); ys.push(mid + (y - mid - sy) * k); }
    if (Math.min(...xs) < card.left + card.width + REACH && Math.max(...xs) > card.left - REACH && Math.min(...ys) < card.top + card.height + REACH && Math.max(...ys) > card.top - REACH) return true;
  }
  return false;
}
