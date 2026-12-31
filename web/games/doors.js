// The moving pictures on the list of the games: real cards, and what one does with them. Each runs only while it's in the window, and stands still for someone who wants less motion.
import { calm, esc, picture, play, usd } from '../app/base.js';
import { lazy, style } from '../get.js';
import { getJson } from '../pages.js';
import { address, marked } from '../pictures.js';
import { SIGN } from './hopsigns.js';

const ready = Promise.all([getJson('data/games/doors.json'), style(new URL('./doors.css', import.meta.url))]), OUT = 'cubic-bezier(.16,.9,.24,1)';
const shine = () => lazy(() => import('./foil.js')), data = () => lazy(() => import('../app/data.js'));
const seen = new WeakMap(), eye = new IntersectionObserver(l => { for (const e of l) { const s = seen.get(e.target); s.on = e.isIntersecting; if (s.on) s.go?.(); } }, { rootMargin: '40px' });
// Waits, and then until it's in the window and the page in front.
const pause = async (el, ms) => { await new Promise(r => setTimeout(r, ms)); const s = seen.get(el); while (!s.on || document.hidden) await new Promise(r => { s.go = r; if (document.hidden) document.addEventListener('visibilitychange', r, { once: true }); }); };
async function card(c, cls = '') { const el = document.createElement('span'), i = await picture(marked(address(c.img), c.st)), img = new Image(); el.className = `pc ${cls}`; img.alt = ''; img.crossOrigin = 'anonymous'; if (i) { img.src = i.src; await img.decode?.().catch(() => {}); } el.append(img); return el; }
const all = (list, cls) => Promise.all(list.map(c => card(c, cls)));

const SHOW = {
  // Nine pockets that fill up, one after the other
  async 'nine-pockets'(el, list) {
    el.innerHTML = `<div class="nine">${'<i></i>'.repeat(9)}</div>`; const at = [...el.querySelectorAll('i')], cards = await all(list), order = [4, 0, 8, 2, 6, 1, 7, 3, 5]; order.forEach((k, n) => { if (cards[n]) at[k].append(cards[n]); }); if (calm.matches) return; cards.forEach(c => { c.style.opacity = 0; });
    for (;;) {
      for (const c of cards) { c.style.opacity = 1; play(c, [{ transform: 'translate3d(30%,-120%,140px) rotateZ(14deg)', opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }], { duration: 640, easing: OUT, fill: 'none' }); play(c.parentNode, [{ boxShadow: 'inset 0 0 0 1.5px #ffffff59' }, { boxShadow: '0 0 0 2.5px #7ff0c8, 0 0 22px #7ff0c8aa', offset: .5 }, { boxShadow: 'inset 0 0 0 1.5px #ffffff59' }], { duration: 900, delay: 380, fill: 'none' }); await pause(el, 760); }
      await pause(el, 2600); for (const c of cards) { play(c, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(26%)' }], { duration: 320, easing: 'ease-in', fill: 'none' }).finished.then(() => { c.style.opacity = 0; }, () => {}); await pause(el, 60); } await pause(el, 900);
    }
  },
  // A card in the dark: only its foil, and then the light
  async 'lights-off'(el, list) {
    const [{ foil }, { asCards }] = await Promise.all([shine(), data()]), cards = asCards(list), dark = document.createElement('canvas'); dark.width = 63; dark.height = 88; dark.getContext('2d').fillRect(0, 0, 63, 88); const black = dark.toDataURL();
    for (let n = 0; ; n++) {
      const c = cards[n % cards.length], one = document.createElement('div'), lit = await card(list[n % list.length], 'lit'); one.className = 'one'; one.innerHTML = '<span class="pc dark"></span>'; const f = foil(one.firstChild, { ...c, id: `${c.id} dark`, img: black, big: black, page: black }); one.append(lit); const was = el.firstChild; el.append(one); const glows = async () => { for (let k = 0; k < 25 && !f.on; k++) await pause(el, 100); return f.on; }; if (calm.matches) { lit.style.opacity = await glows() ? 0 : 1; return; } // without WebGL there's nothing to see in the dark
      play(one, [{ opacity: 0 }, { opacity: 1 }], { duration: 700 }); lit.style.opacity = 0; await pause(el, 700); was?.stop?.(); was?.remove(); one.stop = () => f.stop(); if (await glows()) await pause(el, 3600); lit.style.opacity = 1; play(lit, [{ opacity: 0 }, { opacity: .5, offset: .12 }, { opacity: .1, offset: .2 }, { opacity: 1 }], { duration: 700, fill: 'none' }); await pause(el, 2200);
    }
  },
  // Cards laid down, and the amount that goes up with them
  async 'not-a-cent-over'(el, list) {
    const cents = list.map(c => Math.round((c.price ?? 10) * 100)), sum = cents.reduce((a, c) => a + c, 0), top = Math.ceil(sum / 500) * 500, cards = await all(list); el.innerHTML = `<div class="till"><b></b><em>of ${esc(usd(top / 100).replace('.00', ''))}</em><u><i></i></u><div></div></div>`; const b = el.querySelector('b'), bar = el.querySelector('u i'), row = el.querySelector('.till>div'); row.append(...cards);
    const set = v => { b.textContent = v ? usd(Math.round(v) / 100) : '$0'; bar.style.transform = `scaleX(${v / top})`; }; set(calm.matches ? sum : 0); if (calm.matches) return; cards.forEach(c => { c.style.opacity = 0; });
    for (;;) {
      let now = 0; for (const [k, c] of cards.entries()) { c.style.opacity = 1; play(c, [{ transform: 'translateY(130%) rotate(9deg)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: OUT, fill: 'none' }); await pause(el, 420); const from = now, to = now += cents[k], t0 = performance.now(); await new Promise(done => { const step = t => { const p = Math.min(1, Math.max(0, (t - t0) / 620)); set(from + (to - from) * (1 - (1 - p) ** 2.4)); p < 1 ? requestAnimationFrame(step) : done(); }; requestAnimationFrame(step); }); await pause(el, 420); }
      await pause(el, 2600); cards.forEach((c, i) => play(c, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-30%)' }], { duration: 300, delay: i * 50, fill: 'forwards' }).finished.then(a => { c.style.opacity = 0; a.cancel(); }, () => {})); await pause(el, 700); set(0); await pause(el, 700);
    }
  },
  // Sheets of foil that change places
  async 'mixed-up-foils'(el, list) {
    el.innerHTML = '<div class="three"></div>'; const box = el.firstChild; box.append(...await all(list)); const film = [0, 1, 2].map(k => { const f = document.createElement('span'); f.className = `film f${k}`; f.at = k; box.append(f); return f; }), put = f => `translateX(${f.at * 112}%)`; film.forEach(f => { f.style.transform = put(f); }); if (calm.matches) return;
    for (let n = 0; ; n++) { await pause(el, 1700); const [a, b] = [[0, 1], [1, 2], [0, 2]][n % 3].map(k => film.find(f => f.at === k)), from = [put(a), put(b)]; [a.at, b.at] = [b.at, a.at]; [a, b].forEach((f, i) => { const up = i ? 1 : -1, mid = `translateX(${(a.at + b.at) / 2 * 112}%) translateY(${up * 34}%) translateZ(${70 - i * 30}px) rotateZ(${up * -9}deg)`; f.style.transform = put(f); play(f, [{ transform: from[i] }, { transform: mid }, { transform: put(f) }], { duration: 900, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'none' }); }); await pause(el, 900); }
  },
  // A row of cards that grows, and what each two of them share
  async 'from-card-to-card'(el, list) {
    el.innerHTML = '<div class="chain"><div></div></div>'; const box = el.querySelector('.chain>div'), cards = await all(list), ties = ['p', 's', 'a', 'p'].map(k => { const t = document.createElement('i'); t.innerHTML = SIGN[k]; return t; }); cards.forEach((c, i) => box.append(...i ? [ties[i - 1], c] : [c])); const at = k => { box.style.transform = `translateX(calc(var(--step)*${-k}))`; }; if (calm.matches) return; cards.forEach(c => { c.style.opacity = 0; }); ties.forEach(t => { t.style.opacity = 0; });
    for (;;) {
      for (const [k, c] of cards.entries()) { at(Math.max(0, k - 1)); await pause(el, k ? 260 : 0); c.style.opacity = 1; play(c, [{ transform: 'translate(40%,110%) rotate(12deg)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: 620, easing: OUT, fill: 'none' }); await pause(el, 460); if (k) { ties[k - 1].style.opacity = 1; play(ties[k - 1], [{ scale: 0 }, { scale: 1.45, offset: .55 }, { scale: 1 }], { duration: 380, fill: 'none' }); } await pause(el, 900); }
      await pause(el, 1700); const all = [...cards, ...ties]; await Promise.all(all.map(c => play(c, [{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'none' }).finished.then(() => { c.style.opacity = 0; }, () => {}))); at(0); await pause(el, 700);
    }
  },
};
export async function door(a) {
  const el = a.querySelector('.show'), slug = a.dataset.game; seen.set(el, { on: true }); eye.observe(el); const [list] = await ready; if (!list[slug]?.length) return;
  try { await SHOW[slug]?.(el, list[slug]); } catch (e) { console.warn(e); }
}
