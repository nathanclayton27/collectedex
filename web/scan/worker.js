// The heavy part of recognizing a card, beside the page so that stays quick: outline, numbers, pictures of likely cards. Plain JavaScript, no network but for the file with the numbers.
import { cardsOf } from './cards.js';
import { parts, unpack } from './pack.js';
import { recognizer } from './recognize.js';

let rec, asked = 0; const open = new Map();
async function get(url, bytes) {
  const r = await fetch(url); if (!r.ok) throw Object.assign(new Error(`${url}: HTTP ${r.status}`), { gone: r.status === 404 });
  const l = [], from = r.body.getReader(); let sum = 0, said = 0; for (;;) { const { done, value } = await from.read(); if (done) break; l.push(value); sum += value.length; const p = Math.min(.99, sum / bytes); if (p - said > .01) postMessage({ part: said = p }); }
  return new Blob(l).arrayBuffer();
}
// Pictures come from the page: only there the browser keeps them with all the others, and has a second place for them.
const picture = (i, big) => new Promise(r => { open.set(++asked, r); postMessage({ want: i, big, n: asked }); });
function arrived(p) { if (!p) return null; const { data: d, w, h } = p, o = new Uint8ClampedArray(w * h * 3); for (let a = 0, j = 0; j < o.length; a += 4, j += 3) { o[j] = d[a]; o[j + 1] = d[a + 1]; o[j + 2] = d[a + 2]; } return { data: o, w, h }; }
async function begin({ url, bytes, match, sizes, list }) { const { twins, equal } = cardsOf(list); rec = recognizer({ ...parts(unpack(await get(url, bytes), match), sizes), twins, equal, picture }); postMessage({ ready: true }); }
onmessage = async ({ data: m }) => {
  if (m.n) { open.get(m.n)?.(arrived(m.p)); open.delete(m.n); return; }
  try { if (m.kind === 'begin') return await begin(m); const pic = arrived(m.pic); postMessage({ id: m.id, r: m.kind === 'photo' ? await rec.photo(pic) : await rec.look(pic, m.area) }); } catch (e) { postMessage({ id: m.id, error: String(e?.stack ?? e), gone: e?.gone }); }
};
