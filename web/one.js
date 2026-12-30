// One of many up close, in a panel over the page, for the pages with lists. It has an address of its own, #name after the page's, and pressing the first one makes an entry in the history ({ open: 1 }): Back closes it, forward opens it again, a reload or a shared link shows it. X and Escape close it, too.
import { play } from './app/base.js';
import { enlarge, isCoarse, put, slowLine } from './crop.js';

const OUT = 'cubic-bezier(.16,.9,.24,1)';
// over: a window over all of the page, where Tab stays in it. came(box, name): it's there, or another one is; without it the panel comes from below. find(name) → what it is, or nothing. fill(it) → { html, src, v, side, tones }: what's in the panel; an <i class="card"> in it gets the whole card src (v, side: crop.js). mark(name, on, first): marks it on the page; first: the address said so. home(name) → the element it belongs to.
export function upClose({ find, fill, mark = () => {}, home = () => null, over = false, came }) {
  const box = over ? Object.assign(document.createElement('dialog'), { id: 'one', className: 'over' }) : Object.assign(document.createElement('section'), { id: 'who', hidden: true }), bare = location.pathname + location.search; box.setAttribute('aria-labelledby', 'who-name'); document.body.append(box); let now = '';
  const said = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } };
  function draw(id, first) {
    const it = find(id), fresh = !now; if (now) mark(now, false); now = id; mark(id, true, first); const { html, src, tones, v, side = 0 } = fill(it); box.innerHTML = `<button type="button" class="x" aria-label="Close"></button>${html}`; if (tones) { box.style.setProperty('--a', '#' + tones.slice(0, 3)); box.style.setProperty('--b', '#' + tones.slice(3)); } if (over) { if (!box.open) box.showModal(); box.querySelector('.go')?.focus({ preventScroll: true }); } else box.hidden = false; came?.(box, id);
    const c = box.querySelector('.card'); if (c && src) put(c, { src, at: [0, 0, 1000, side], v }).then(() => { if (c.isConnected && isCoarse(c) && !slowLine()) enlarge(c); }); if (!over) play(box, fresh ? [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }] : [{ opacity: .4 }, { opacity: 1 }], { duration: fresh ? 260 : 160, fill: 'none', easing: OUT });
  }
  function clear() { if (!now) return; const back = box.contains(document.activeElement), was = now; if (over) box.close(); else box.hidden = true; mark(now, false); now = ''; if (back) home(was)?.focus({ preventScroll: true }); }
  const close = () => { if (!now) return; if (history.state?.open) history.back(); else { clear(); history.replaceState({ ...history.state, here: 1 }, '', bare); } };
  function open(id, keys) {
    if (id === now) { close(); return; } const at = [{ here: 1, open: 1 }, '', `${bare}#${id}`]; if (history.state?.open) history.replaceState(...at); else { if (!now) history.replaceState({ ...history.state, here: 1 }, ''); history.pushState(...at); } draw(id); if (keys) box.querySelector('.go')?.focus({ preventScroll: true });
  }
  function read(first) { const id = said(); if (find(id)) { if (id !== now) draw(id, first); } else clear(); }
  box.addEventListener('click', e => { if (e.target.closest('.x') || over && !e.target.closest('.card,.told')) close(); });
  // A second Escape closes a window whatever we say, and stops the browser on its way back: then once more.
  if (over) { box.addEventListener('cancel', e => { e.preventDefault(); close(); }); box.addEventListener('close', () => setTimeout(() => { if (!box.open && now) { if (history.state?.open) history.back(); else clear(); } }, 150)); } addEventListener('keydown', e => { if (e.key === 'Escape' && now && !document.querySelector('dialog[open]')) close(); });
  // An entry without a state is a new address, typed or followed: that's for hashchange.
  addEventListener('popstate', () => { if (!location.hash.slice(1) || history.state) read(); }); addEventListener('hashchange', () => { if (!history.state) read(true); });
  return { open, close, read, box, get now() { return now; } };
}
// Pressed with a key: then the focus goes along. Firefox counts one click for Enter as well, but knows no finger and no mouse for it.
export const byKeys = e => !e.detail || e.pointerType === '';
