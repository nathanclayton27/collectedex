// How the site gets its own files while it's open. A phone's line loses a request now and then, so nothing is given up after the first try.
const AGAIN = [700, 2500], rest = ms => new Promise(r => setTimeout(r, ms)), away = () => globalThis.navigator?.onLine === false;

// A file, and what read(response) makes of it. It's asked for again, twice at most, when the line or the server failed: not after the whole wait (ms), not for a file that isn't there, and not without internet.
export async function getFile(url, read, ms = 30_000, o = {}) {
  for (let n = 0; ; n++) {
    let bad, over = false;
    try { const res = await fetch(url, { ...o, signal: AbortSignal.timeout(ms) }); if (res.ok) return await read(res); bad = new Error(`${url}: HTTP ${res.status}`); over = res.status < 500 && res.status !== 429; } catch (e) { bad = e; over = ['TimeoutError', 'AbortError', 'SyntaxError'].includes(e?.name); }
    if (over || n === AGAIN.length || away()) throw bad;
    await rest(AGAIN[n]);
  }
}

// A part of the site that comes when it's asked for: lazy(() => import(…)). If it doesn't come, it's asked for once more.
// pressed: somebody wants it. Safari never asks again for a file that such a part needs (tried with WebKit, December 2026), so when they press once more, only loading the page again helps. It opens where it was.
const missed = new Set();
export async function lazy(load, pressed = false) {
  try { return await load(); } catch (e) { if (away()) throw e; }
  await rest(AGAIN[0]);
  try { return await load(); } catch (e) { const name = String(load); if (pressed && missed.has(name) && !away()) location.reload(); missed.add(name); throw e; }
}

const added = (tag, o) => lazy(() => new Promise((ok, no) => { const e = Object.assign(document.createElement(tag), { ...o, onload: ok, onerror: () => { e.remove(); no(new Error(`${o.href ?? o.src} didn’t load`)); } }); document.body.append(e); }));
// The style sheet of such a part, at the end of the page: after the main ones, and never before the loading screen (test/first.test.js).
export const style = url => added('link', { rel: 'stylesheet', href: String(url) });
// A library that isn't a module.
export const script = url => added('script', { src: String(url) });
// Something is about to happen on the front page: the card of the day, which may lie over it (step.js), goes. Whether it was there.
export const uncover = () => !dispatchEvent(new Event('uncover', { cancelable: true }));
