// Back and a reload bring a page back where someone left it. Browsers try that by themselves, but these pages get their contents after they have loaded, and then the browser has already given up or what came above has pushed the place away.
// How far down it was stands in the entry of the browser's history. The app of the binders (app/engine.js) keeps its own place.
const told = () => { try { const [y, at] = sessionStorage.getItem('binder-y').split(' '); return at === location.href ? +y : null; } catch { return null; } }; // before a reload the browser no longer takes a change of its history
const YS = 'binder-ys', ys = () => { try { return Object(JSON.parse(sessionStorage.getItem(YS))); } catch { return {}; } }; // and Safari's engine has forgotten what stood in the history when one comes back from another page: the last places by address
let stop = null; const part = () => { try { return document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { return null; } }; // what the address points at
export function keepPlace() {
  const came = performance.getEntriesByType('navigation')[0]?.type, y = came === 'navigate' ? 0 : (came === 'reload' ? told() : null) ?? history.state?.y ?? (history.state ? 0 : ys()[location.href]); if (y > 0) bring(y);
  addEventListener('pagehide', () => { const y = Math.round(scrollY); try { sessionStorage.setItem('binder-y', `${y} ${location.href}`); const { [location.href]: _, ...l } = ys(); sessionStorage.setItem(YS, JSON.stringify(Object.fromEntries([...Object.entries(l), [location.href, y]].slice(-30)))); } catch {} if (y || history.state?.y) history.replaceState({ ...history.state, y }, ''); });
  // A window that was open over the page has closed, the address is the same: the page doesn't move. Browsers go to the part named after the # then.
  let at = location.href; const note = () => { at = location.href; }; addEventListener('room', note); addEventListener('hashchange', note);
  addEventListener('popstate', () => { const same = at === location.href, y = scrollY; note(); if (same && y && !stop && location.hash && part()) requestAnimationFrame(() => { if (Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: 'instant' }); }); });
}
// Until the page is as long as it was and stays there, or someone moves it.
export function bring(y, most = 4000) {
  stop?.(); let on = true; const t0 = performance.now(), tell = ['wheel', 'touchstart', 'pointerdown', 'keydown'], was = history.scrollRestoration; history.scrollRestoration = 'manual';
  const end = stop = () => { if (!on) return; on = false; if (stop === end) stop = null; history.scrollRestoration = was; for (const t of tell) removeEventListener(t, end, true); };
  for (const t of tell) addEventListener(t, end, { capture: true, passive: true });
  let long = 0, last = -1, done = 0; // the page as long as before, but elsewhere, a while after it has loaded: that was someone with the scroll bar
  const step = () => { if (!on) return; const now = performance.now(), all = document.scrollingElement.scrollHeight - innerHeight, to = Math.min(y, all); if (!done && document.readyState === 'complete') done = now; if (done && now - done > 400 && all === long && last >= 0 && Math.abs(scrollY - last) > 1) return end();
    if ((all >= y - 1 || now - t0 > 600) && Math.abs(scrollY - to) > 1) scrollTo({ top: to, behavior: 'instant' }); long = all; last = scrollY; if (now - t0 > most) end(); else requestAnimationFrame(step); }; step();
}
