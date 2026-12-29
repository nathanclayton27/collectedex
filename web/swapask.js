// Somebody has picked cards out of a friend's binder (swap.js) and presses the button: what they'd like, and what they give for it. Loaded with the first card they pick.
// Cards: then it's the table with both binders. Money: that's a whole trade, so it's set up and sent. Just ask: a message with the names and a link to exactly these cards, and nothing is set up.
import { $, $$, calm, esc, play, usd } from './app/base.js';
import { exact, RICH } from './swaps.js';

const I = d => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const WAYS = { cards: I('M8 8.500h10V21H8zM5 17V4h10v1.500'), money: I('M3 7h18v11H3zM12 10a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM6.500 12.500h.01M17.500 12.500h.01'), ask: I('M4 5h16v11H11l-4.500 4v-4H4z') };

// o: { who, faces: html of each picture, worth: dollars, message: { text, before, link } as it will be sent, enter, cards(), money(cents), ask() }. ask and money say whether it worked out.
export function answer(box, o) {
  const { who, worth } = o, step = worth >= 500 ? 25 : worth >= 50 ? 5 : 1; let how = '', cash = 0;
  box.innerHTML = `<header><button type="button" class="x" aria-label="Back to the cards"></button><h2>You’d like</h2><b class="sum">${usd(worth)}</b></header><div class="want">${o.faces.join('')}</div><h3>What do you give?</h3><div class="give" role="group" aria-label="What you give">${[['cards', 'Cards'], ['money', 'Money'], ['ask', 'Just ask']].map(([k, b]) => `<button type="button" data-how="${k}"${k === 'cards' ? '' : ' aria-pressed="false"'}>${WAYS[k]}<b>${b}</b></button>`).join('')}</div><div class="say"></div><button type="button" class="white send" disabled>${who ? `Send to ${esc(who)}` : 'Send it'}</button>`;
  const say = $('.say', box), send = $('.send', box), ready = () => { send.disabled = !how || how === 'money' && !cash; };
  const pay = cents => { cash = Math.max(0, Math.min(RICH, cents)); $('input', say).value = exact(cash); ready(); };
  // Closed, with its entry in the browser's history gone too (trade.js), before the page goes on to something else.
  const shut = () => new Promise(done => { box.addEventListener('close', done, { once: true }); box.close(); });
  function choose(k) {
    if (k === how) return; how = k; for (const b of $$('[data-how][aria-pressed]', box)) b.setAttribute('aria-pressed', b.dataset.how === k);
    if (k === 'money') { say.innerHTML = `<div class="cash"><button type="button" data-by="-1" aria-label="${step} dollars less">−</button><input inputmode="decimal" autocomplete="off" enterkeyhint="done" maxlength="12" aria-label="What you give, in dollars"><button type="button" data-by="1" aria-label="${step} dollars more">+</button></div>`; pay(cash); }
    else say.innerHTML = `<p class="bubble">${esc(o.message.text)}\n${esc(o.message.before)}<u>${esc(o.message.link)}</u></p>`;
    ready(); play(say, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, fill: 'none' }); say.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'instant' : 'smooth' });
  }
  box.onclick = async e => {
    if (e.target === box || e.target.closest('.x')) return box.close(); const h = e.target.closest('[data-how]')?.dataset.how, by = e.target.closest('[data-by]')?.dataset.by;
    if (h === 'cards') { await shut(); return o.cards(); } if (h) return choose(h); if (by) return pay(cash + by * step * 100);
    if (e.target.closest('.send') && !send.wait) { send.wait = true; try { if (how === 'ask') { if (await o.ask()) box.close(); } else { await shut(); await o.money(cash); } } finally { send.wait = false; } }
  };
  box.oninput = e => { const v = parseFloat(e.target.value.replace(/,(\d{1,2})$/, '.$1').replace(/[^\d.]/g, '')); cash = v > 0 ? Math.min(RICH, Math.round(v * 100)) : 0; ready(); };
  box.onchange = () => pay(cash); box.onkeydown = e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); e.target.blur(); } };
  o.enter(box); play(box, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,.9,.24,1)', fill: 'none' });
}
