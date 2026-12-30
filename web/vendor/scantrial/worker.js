// The heavy part, beside the page so it stays quick: outline, fingerprints, pictures of likely cards. Plain JavaScript, no network, no WebAssembly.
import { recognizer } from './recognize.js'; import { unpack, parts } from './pack.js'; import * as cards from './cards.js';
let rec; const at = p => new URL(p, import.meta.url).href;
async function get(files, tell) { const got = {}; let sum = 0; const all = Object.values(files).reduce((a, b) => a + b, 0); await Promise.all(Object.keys(files).map(async f => { const r = await fetch(at(f)); if (!r.ok) throw new Error(f + ' ' + r.status); const l = [], rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; l.push(value); sum += value.length; tell(Math.min(.99, sum / all)); } got[f] = await new Blob(l).arrayBuffer(); })); return got; }
// Pictures come from the page as <img crossorigin>: the site's security policy already allows them there, and they are kept like all its pictures
const open = new Map(); let asked = 0; const bring = url => new Promise(r => { open.set(++asked, r); postMessage({ want: url, n: asked }); });
async function picture(i, big) {
  const b = await bring(big ? cards.large(i) : cards.small(i)) ?? (big ? await bring(cards.small(i)) : null); if (!b) return null; const k = Math.min(1, (big ? 600 : 350) / b.width), w = Math.round(b.width * k), h = Math.round(b.height * k), c = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high'; c.fillStyle = '#777'; c.fillRect(0, 0, w, h); c.drawImage(b, 0, 0, w, h); b.close();
  const d = c.getImageData(0, 0, w, h).data, o = new Uint8ClampedArray(w * h * 3); for (let a = 0, j = 0; j < o.length; a += 4, j += 3) { o[j] = d[a]; o[j + 1] = d[a + 1]; o[j + 2] = d[a + 2]; } return { data: o, w, h };
}
async function begin() {
  const s = await (await fetch(at('data/files.json'))).json(), got = await get(s.files, p => postMessage({ part: p })), list = JSON.parse(new TextDecoder().decode(got['data/cards.json'])); cards.set(list);
  rec = recognizer({ ...parts(unpack(got['data/match.bin'], s.match), s.sizes), twins: cards.twins, equal: cards.equal, picture }); postMessage({ ready: list });
}
onmessage = async e => { const { id, kind, pic, area, n, bitmap } = e.data; if (n) { open.get(n)?.(bitmap); open.delete(n); return; } try { if (kind === 'begin') return await begin(); postMessage({ id, r: kind === 'photo' ? await rec.photo(pic) : await rec.look(pic, area) }); } catch (x) { postMessage({ id, error: String(x?.stack ?? x) }); } };
