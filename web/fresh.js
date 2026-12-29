// A tab that's open while the site gets an update has the old scripts in memory, and gets the new ones for whatever it opens later. They may not fit together: a button does nothing, or something doesn't load.
// So the tab asks after a while, when someone comes back to it or goes on, whether the site is still the one it came from (data/version.json, a few bytes). If it isn't, it gets the new files and opens again at the same address and place when that's in nobody's way: right as someone comes back, when the tab is left, or with the next link.
const PAUSE = 5 * 60_000, KEY = 'binder-fresh', mine = document.querySelector('meta[name=version]')?.content, home = new URL('..', import.meta.url).href;
const TEXT = 'input:not([type=checkbox],[type=radio],[type=range],[type=file],[type=button],[type=submit]),textarea';
let asked = Date.now(), newer = null, typed = null, touched = false, going = false;

// In the middle of something: words are typed, or something is open over the page, a card for example.
const busy = () => { const s = history.state ?? {}; return !!(typed?.isConnected && typed.value || document.activeElement?.matches(TEXT) || s.paper || s.add || typeof s.seek === 'string' || document.querySelector('dialog[open]') || document.fullscreenElement); };
const files = () => [...new Set([...[...document.querySelectorAll('link[rel=modulepreload],link[rel=stylesheet],script[src]')].map(e => e.href || e.src), ...performance.getEntriesByType('resource').map(r => r.name)])].filter(u => u.startsWith(home) && /\.(js|css)$/.test(u));
async function ask() {
  asked = Date.now(); if (newer) return;
  try {
    const { v } = await (await fetch(`${home}data/version.json`, { cache: 'no-store' })).json(); if (!v || v === mine || v === sessionStorage.getItem(KEY)) return; // once for each version: a server between here and there may still have the old page
    // The browser keeps files for ten minutes, so it's told to look whether they are the newest.
    await Promise.all(files().map(async u => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok && r.status !== 404) throw Error(u); await r.arrayBuffer(); })); newer = v;
  } catch {} // no internet, or no room to note it: the tab stays as it is
}
function again() { if (going) return; try { sessionStorage.setItem(KEY, newer); } catch { return; } going = true; location.reload(); }
const old = () => Date.now() - asked > PAUSE;
async function back() { if (!newer && !old()) return; touched = false; const t = Date.now(); await ask(); if (newer && !touched && Date.now() - t < 4000 && document.visibilityState === 'visible' && !busy()) again(); }

if (mine) {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') back(); else if (newer && !busy()) again(); });
  addEventListener('pageshow', e => { if (e.persisted) back(); });
  addEventListener('input', e => { if (e.target.matches?.(TEXT)) typed = e.target; }, true);
  for (const on of ['pointerdown', 'keydown', 'wheel']) addEventListener(on, () => { touched = true; if (old()) ask(); }, { capture: true, passive: true });
  // A link within the app would only change the page. Now the browser follows it.
  addEventListener('click', e => {
    const a = newer && !e.button && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && e.target.closest?.('a[href]'); if (!a || a.target || a.hasAttribute('download')) return;
    const to = new URL(a.href); if (to.origin === location.origin && to.pathname + to.search !== location.pathname + location.search) e.stopImmediatePropagation();
  }, true);
}
