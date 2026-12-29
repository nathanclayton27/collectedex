// A small number on a way to the trades: how many are pending. On its own, so a page that only links there doesn't load the rest of them (swaps.js).
const parsed = k => { try { return JSON.parse(localStorage.getItem(k)) ?? {}; } catch { return {}; } };
export const waiting = () => { const done = parsed('binder-swapped'); return Object.keys(parsed('binder-pending')).filter(id => !Object.hasOwn(done, id)).length; };
// el: the word it stands behind, as in "Trades 2". It stays right when the account or another tab changes something.
export function badge(el) {
  const draw = () => { const n = waiting(); let b = el.querySelector(':scope>.waits'); if (!n) { b?.remove(); return; } if (!b) { b = document.createElement('span'); b.className = 'waits'; const dark = +getComputedStyle(el).color.match(/\d+/)?.[0] < 128; /* on a white button */ b.style.cssText = `background:${dark ? '#0a0c12;color:#fff' : '#fff;color:#0a0c12'};display:inline-block;box-sizing:border-box;min-width:24px;height:24px;margin:-4px 0 -4px 8px;padding:0 7px;border-radius:12px;vertical-align:middle;font:700 14px/24px var(--text,sans-serif);font-stretch:100%;font-variant-numeric:tabular-nums;text-align:center`; el.append(b); } b.innerHTML = `${n}<span class="sr"> pending</span>`; };
  const stop = new AbortController(), again = () => setTimeout(() => el.isConnected ? draw() : stop.abort()); draw(); for (const on of ['kept', 'storage', 'pageshow']) addEventListener(on, again, { signal: stop.signal });
}
