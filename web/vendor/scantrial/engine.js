// The page's side of worker.js
import * as cards from './cards.js';
async function bring(url) { const m = new Image(); m.crossOrigin = 'anonymous'; m.src = url; try { await m.decode(); return await createImageBitmap(m); } catch { return null; } }
export async function load(tell) {
  const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), open = new Map(); let n = 0, ok, no; const ready = new Promise((a, b) => { ok = a; no = b; });
  w.onerror = e => no(new Error(e.message || 'worker')); w.onmessage = e => { const m = e.data; if (m.part !== undefined) return tell(m.part); if (m.want) { bring(m.want).then(b => w.postMessage({ n: m.n, bitmap: b }, b ? [b] : [])); return; } if (m.ready) { cards.set(m.ready); return ok(); } if (m.id === undefined) return no(new Error(m.error)); const p = open.get(m.id); open.delete(m.id); m.error ? p[1](new Error(m.error)) : p[0](m.r); };
  const ask = o => new Promise((a, b) => { open.set(++n, [a, b]); w.postMessage({ id: n, ...o }, [o.pic.data.buffer]); }); w.postMessage({ kind: 'begin' }); await ready;
  return { look: (pic, area) => ask({ kind: 'look', pic, area }), photo: pic => ask({ kind: 'photo', pic }), card: cards.card, name: cards.name, small: cards.small, equal: cards.equal };
}
