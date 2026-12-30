// The card of the day on the front page (app/look.js). Someone who has nothing of their own there yet starts with it: one card, and by scrolling its page, its binder and all 1,025 (step.js). Everybody else has the front page as it always was, with a small card on it that opens that.
// Only this file comes with the front page. step.js, its styles, its data and its pictures come on a first visit, with an address that asks for them, or with a press.
import { lazy } from './get.js';
import { $, app, calm, esc, find, limit, S, store } from './app/base.js';
import { say } from './app/engine.js';
import { address } from './pictures.js';
import { getJson, have, wish } from './pages.js';
import { cardOf, fromHash, OWN, filled } from './stepday.js';

// Not for someone who comes from another page of the site: they pressed “Binders”.
const isNew = () => !document.referrer.startsWith(`${location.origin}/`) && !have.list().length && !wish.list().length && !OWN.some(k => { try { return filled(localStorage.getItem(`binder-${k}`)); } catch { return false; } });
const asked = () => history.state?.step ?? fromHash(location.hash), plain = () => !location.hash && !location.search && !history.state?.place;
let coming = null, real = null, days = null, set = null, seen = false, page = null; // set: what a first view opens with, once all of it is here. seen: the front page has been drawn; what comes later than that doesn't cover it. page: what the front page lends (cover)
const load = () => coming ??= lazy(() => import('./step.js'), true).then(m => real = m).catch(e => { coming = null; throw e; });
export const today = () => days ??= getJson('data/step.json').then(d => ({ ...d, card: cardOf(d) })).catch(e => { days = null; throw e; });

export const dailyButton = () => '<button type="button" class="daily" data-daily><i></i><span>Card of the day</span></button>';

// Before the loading screen opens: what the page starts with when it isn't the front page itself. null: it is.
export function ahead() {
  const state = asked() ?? (plain() && isNew() ? { own: true, at: 0 } : null); if (!state) return null;
  return load().then(m => m.ready(state)).then(() => { if (!seen) set = state; });
}
// The front page has been drawn. lent: { rest(on): it's covered, so it may rest; lift(): it's seen again }. Gives true when the card covers it from the start.
export function cover(view, lent) {
  page = lent; const state = asked(), first = set; set = null; seen = true; $('[data-daily]', view)?.addEventListener('click', e => press(e.currentTarget));
  if (real?.isOpen()) return true; // drawn anew under it
  if (first && (first.own || state)) { real.open(first, { page, door, first: true }); return true; }
  if (state) { if (real?.has(state)) { real.open(state, { page, door }); return true; } come(state); }
  later(view); return false;
}
// The small card, once the front page has what it needs itself.
const door = () => $('.view.home .daily', app);
async function later(view) {
  await limit(1200); if (!view.isConnected) return; await new Promise(r => (window.requestIdleCallback ?? setTimeout)(() => r(), { timeout: 2500 }));
  try { show((await today()).card); } catch (e) { console.warn(e); }
}
export async function show(c) { const b = door(), i = b && c && !$('img', b) && await find(address(c.img)); if (!i || !b.isConnected || $('img', b)) return; const m = new Image(); m.crossOrigin = 'anonymous'; m.alt = ''; m.src = i.src; b.firstChild.append(m); b.setAttribute('aria-label', `Card of the day: ${c.name.replace(/ [A-Z]{0,5}\d+[a-z]?$/, '')}`); if (!calm.matches) m.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); }

// Somebody presses it, or goes back or forward to it.
async function press(b) {
  if (b.classList.contains('waiting') || S.busy) return; const slow = setTimeout(() => b.classList.add('waiting'), 250), state = { at: 0 };
  try { const m = await load(); await m.ready(state); if (S.view !== 'home' || m.isOpen()) return; m.open(state, { page, door, push: true }); } catch (e) { console.warn(e); say('That didn’t load. Please try again.'); } finally { clearTimeout(slow); b.classList.remove('waiting'); }
}
async function come(state) { try { const m = await load(); await m.ready(state); if (S.view === 'home' && asked() && !m.isOpen()) m.open(state, { page, door, fade: true }); } catch (e) { console.warn(e); } }
addEventListener('popstate', () => { if (S.view !== 'home' || !$('.view.home', app)) return; const state = asked(); if (real?.isOpen()) real.follow(state); else if (state) come(state); });
