// The way to the display case on "My collection": a small stage with the cards that are in it, or the best ones someone has.
import { $, esc, picture } from './app/base.js';
import { fewCards } from './app/data.js';
import { kept } from './caselink.js';

const shown = new WeakMap(); // what each way there shows: one is a tile, one is large
// best: ids of someone's best cards, for as long as the case is empty.
export async function door(el, best) {
  const { name, cards } = kept(), ids = (cards.length ? cards : best).slice(0, 5), key = JSON.stringify([name, cards.length, ids]); if (key === shown.get(el)) return; shown.set(el, key);
  $('b', el).textContent = name || 'Display case'; $('small', el).textContent = cards.length ? `${cards.length === 1 ? 'One card' : `${cards.length} cards`} on stage` : el.matches('.door') ? 'Your best cards on a stage, to show with a link' : 'Your best, in the light';
  const got = await fewCards(ids), list = ids.map(id => got.find(c => c.id === id || String(c.pid) === id)).filter(c => c?.img); if (key !== shown.get(el)) return;
  // The first of the best ones stands in the middle; a case keeps its order.
  const order = cards.length ? list : [3, 1, 0, 2, 4].map(i => list[i]).filter(Boolean), mid = (order.length - 1) / 2;
  $('.few', el).innerHTML = order.map((c, i) => `<img crossorigin="anonymous" data-v="${esc(c.img)}" alt="" style="--i:${i - mid};--a:${Math.abs(i - mid)}">`).join(''); for (const i of el.querySelectorAll('[data-v]')) picture(i.dataset.v).then(p => { if (p) i.src = p.src; else i.remove(); });
}
