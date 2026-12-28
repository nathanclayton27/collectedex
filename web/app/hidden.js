// The prize and staff cards a binder leaves out, in a window over it. A tap on one opens it like any other card, and closing that leads back here.
// engine.js opens and closes it, and keeps the browser's history in step.
import { $, $$, calm, count, esc, usd } from './base.js';
import { byId, owned, titleOf } from './data.js';
import { spelled } from './symbols.js';

let box = null, from = null;
export const hiddenOpen = () => !!box?.open;
export const tileOf = id => $$('[data-card]', box).find(t => t.dataset.card === id);
const some = n => `${count(n)} prize and staff card${n === 1 ? '' : 's'}`;
const tile = c => `<button type="button" class="rare" data-card="${esc(c.id)}" aria-label="${esc([c.name, c.set, c.nr ?? c.no, c.variant, c.price == null ? 'no price' : usd(c.price)].filter(Boolean).join(', '))}">
  <span class="pic">${c.img ? `<img crossorigin="anonymous" loading="lazy" src="${esc(c.img)}" alt="" draggable="false">` : `<span class="nopic"><b>${esc(c.name)}</b>${esc(c.set)}</span>`}<i class="tick" aria-hidden="true"></i></span>
  <b>${esc(c.name)}</b><small>${esc(c.set)}${c.no ? ` · ${esc(c.nr ?? c.no)}` : ''}</small>${c.variant ? `<small>${spelled(c.variant)}</small>` : ''}<em>${c.price == null ? 'No price' : usd(c.price)}</em></button>`;

export function openHidden(b, source) {
  if (!box) {
    box = document.createElement('dialog'); box.id = 'hidden'; box.setAttribute('aria-labelledby', 'hidden-name'); document.body.append(box);
    box.addEventListener('error', e => { if (e.target.tagName !== 'IMG') return; const c = byId.get(e.target.closest('[data-card]')?.dataset.card); if (c) e.target.outerHTML = `<span class="nopic"><b>${esc(c.name)}</b>${esc(c.set)}</span>`; }, true);
  }
  const n = b.hidden.length; from = source; box.style.setProperty('--n', Math.min(5, Math.max(2, n)));
  box.innerHTML = `<header><button type="button" class="shut" data-unhide aria-label="Close"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><h2 id="hidden-name">${some(n)}</h2></header>
    <p>Given out at tournaments and events. ${n === 1 ? 'It’s' : 'They’re'} left out of ${esc(titleOf(b))} and its total. Tap ${n === 1 ? 'it' : 'one'} to see it up close.</p>
    <div class="rares">${b.hidden.map(tile).join('')}</div>
    <footer><button type="button" class="enter" data-unhide="all">Show ${n === 1 ? 'it' : 'them'} in my binders</button></footer>`;
  refreshHidden(); box.showModal(); $('.shut', box).focus({ preventScroll: true }); box.scrollTop = 0;
  if (calm.matches) return;
  box.animate([{ opacity: 0, transform: 'translateY(26px) scale(.965)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,.9,.25,1)' });
  $$('.rare', box).slice(0, 15).forEach((t, i) => t.animate([{ opacity: 0, transform: 'perspective(700px) translateY(46px) rotateX(-24deg) rotateZ(-3deg)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 70 + i * 45, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'backwards' }));
}
export const refreshHidden = () => { for (const t of $$('[data-card]', box ?? document.createElement('i'))) t.classList.toggle('got', owned(byId.get(t.dataset.card))); };
// Closes it. Says whether some of them are someone's own now: then they belong into the binder.
export function shutHidden() {
  if (!hiddenOpen()) return false; const got = !!$('.got', box); box.close(); box.innerHTML = '';
  if (from?.isConnected) from.focus({ preventScroll: true }); from = null; return got;
}
export const isHidden = el => el === box;
