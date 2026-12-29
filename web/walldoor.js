// The way to the wall on "My collection": the wall itself, small, with someone's own ones in color. Its list is only fetched when the tile is near the window, and the wall uses it again.
import { $, count } from './app/base.js';
import { getJson } from './pages.js';
import { BLOCK, blockOf, CARD, grid, lookOf, TALL } from './walldata.js';

let list = null; const shown = new WeakMap(); // the list being drawn on each way there: one is a tile, one is large
// dex: how many of all Pokémon someone has a card of. own: the addresses of those Pokémon. Neither of them: nobody has cards here yet, so the wall shows in color what it could be.
export function door(el, dex, own) {
  if (dex) { if (el.matches('.door')) $('b', el).textContent = `All ${count(dex.cards)} on one wall`; $('small', el).textContent = !el.matches('.door') && dex.have < dex.cards ? `${count(dex.have)} of ${count(dex.cards)}` : dex.have === dex.cards ? 'You have a card of every one' : `You have a card of ${count(dex.have)}`; } else $('small', el).textContent = 'One card for every Pokémon, yours in color';
  const mine = own && new Set(own), key = own?.join() ?? '-'; if (key === shown.get(el)) return; shown.set(el, key); const near = new IntersectionObserver(async l => { if (!l.some(x => x.isIntersecting)) return; near.disconnect(); try { list ??= (await getJson('data/wall.json')).of; if (key === shown.get(el)) draw($('canvas', el), mine); } catch (e) { console.warn(e); } }, { rootMargin: '300px' }); near.observe(el);
}
function draw(cv, mine) {
  const W = cv.clientWidth, H = cv.clientHeight, r = Math.min(devicePixelRatio || 1, 2), g = cv.getContext('2d'), one = document.createElement('canvas'), { places, w } = grid(list.length, W, H), a = w * CARD, b = a * TALL; cv.width = Math.round(W * r); cv.height = Math.round(H * r); g.scale(r, r);
  const [w0, h0] = [one.width, one.height] = BLOCK, o = one.getContext('2d'); list.forEach((t, i) => { o.putImageData(new ImageData(blockOf(lookOf(t), !!mine && !mine.has(t.slug)), w0, h0), 0, 0); g.drawImage(one, 1, 1, w0 - 2, h0 - 2, places[i].x - a / 2, places[i].y - b / 2, a, b); });
}
