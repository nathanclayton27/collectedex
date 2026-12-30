// The page's side of worker.js: gets the list of cards, brings the pictures it asks for, and hands it what the camera sees. Nothing of that leaves the device.
import { getFile } from '../get.js';
import { address, large, other } from '../pictures.js';
import { cardsOf } from './cards.js';

const DATA = new URL('../../data/scan/', import.meta.url).href;
// A picture as every other one on the site: at the usual place, and at the second one if that fails or takes long.
const image = url => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => no(new Error(url)); i.src = url; setTimeout(() => no(new Error(`late: ${url}`)), 9000); });
async function bring(url) { const twin = other(url), late = new Promise((_, no) => { if (twin) setTimeout(no, 2500); }); try { return await Promise.race([image(url), late]); } catch { return twin ? image(twin) : null; } }
const canvas = document.createElement('canvas'), pen = canvas.getContext('2d', { willReadFrequently: true });
function pixels(img, most) {
  const k = Math.min(1, most / img.naturalWidth), w = canvas.width = Math.round(img.naturalWidth * k), h = canvas.height = Math.round(img.naturalHeight * k);
  pen.imageSmoothingQuality = 'high'; pen.fillStyle = '#777'; pen.fillRect(0, 0, w, h); pen.drawImage(img, 0, 0, w, h); return { data: pen.getImageData(0, 0, w, h).data, w, h }; // gray behind clear corners, as in the build
}
async function picture(src, big) { for (const [url, most] of big ? [[large(src), 600], [address(src), 350]] : [[address(src), 350]]) try { const i = await bring(url); if (i) return pixels(i, most); } catch {} return null; }

// tell(share): how much of it is here
export async function load(tell) {
  const get = again => getFile(`${DATA}cards.json`, r => r.json(), 60_000, again), begin = list => new Promise((ok, no) => {
    const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), open = new Map(); let n = 0;
    w.onerror = e => { w.terminate(); no(new Error(e.message || 'the worker didn’t start')); };
    w.onmessage = ({ data: m }) => {
      if (m.part !== undefined) return tell(m.part);
      if (m.want !== undefined) return void picture(cards.card(m.want).src, m.big).then(p => w.postMessage({ n: m.n, p }, p ? [p.data.buffer] : []));
      if (m.ready) return ok({ ...cards, look: (pic, area) => ask({ kind: 'look', pic, area }), photo: pic => ask({ kind: 'photo', pic }) });
      if (m.id === undefined) { w.terminate(); return no(Object.assign(new Error(m.error), { gone: m.gone })); }
      const [good, bad] = open.get(m.id); open.delete(m.id); m.error ? bad(new Error(m.error)) : good(m.r);
    };
    const cards = cardsOf(list), ask = o => new Promise((good, bad) => { open.set(++n, [good, bad]); w.postMessage({ id: n, ...o }, [o.pic.data.buffer]); });
    w.postMessage({ kind: 'begin', url: DATA + list.file, bytes: list.bytes, match: list.match, sizes: list.sizes, list: { name: list.name, set: list.set, no: list.no, twins: list.twins } });
  });
  // The list and the numbers belong together. A browser that still has yesterday's list doesn't find its numbers any more, and gets today's.
  const cents = getFile(`${DATA}cents.json`, r => r.json(), 20_000).catch(e => { console.warn(e); }), priced = list => { cents.then(c => { if (c?.file === list.file) list.cents = c.cents; }); return list; }; // nothing waits for it, and it works without
  try { return await begin(priced(await get())); } catch (e) { if (!e.gone) throw e; return begin(priced(await get({ cache: 'reload' }))); }
}
