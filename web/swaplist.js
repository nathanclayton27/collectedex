// The pending trades, above the table: with whom, since when, what goes and what comes. A trade is agreed on here and happens in real life, so each one waits for somebody to say how it went.
import { $, count, esc, usd } from './app/base.js';
import { exact, today } from './swaps.js';
import { pictures, titled } from './swap.js';

const SOME = 5, WEEKS = 14; // days until it's asked, once and gently, whether it happened
const when = d => { const n = today() - d; return n < 1 ? 'Set up today' : n === 1 ? 'Set up yesterday' : `Set up ${count(n)} days ago`; }, cards = n => `${count(n)} ${n === 1 ? 'card' : 'cards'}`;
const waits = p => p.sent === false; // it has to get to the other one first
const worth = (l, card) => l.reduce((n, x) => n + (card(x.id)?.price ?? 0), 0), called = p => p.who || 'Someone';
const few = (l, card) => { const room = SOME; return l.slice(0, room).map((x, i) => { const c = card(x.id), more = i === room - 1 && l.length > room ? `<b>+${count(l.length - room)}</b>` : ''; return `<i>${c?.img ? `<img crossorigin="anonymous" src="${esc(c.img.split('#')[0])}"${c.img.includes('#') ? ` data-v="${esc(c.img)}"` : ''} alt="" title="${esc(titled(c))}">` : `<span class="no">${c ? esc(c.name) : ''}</span>`}${more}</i>`; }).join(''); };
const side = (word, l, top, card, ready) => `<span class="way"><span>${word}<b>${!ready ? '' : l.length ? usd(worth(l, card)) : top ? '' : 'Nothing'}</b></span>${l.length ? `<span class="few">${few(l, card)}</span>` : ''}${top ? `<em>${exact(top)} on top</em>` : ''}</span>`;
const said = (p, card) => { const names = l => l.map(x => card(x.id)?.name).filter(Boolean).join(', '), { give, get } = p.trade; return `Open the trade with ${called(p)}. You give ${give.length ? names(give) || cards(give.length) : 'no cards'}, you get ${get.length ? names(get) || cards(get.length) : 'no cards'}.`; };
const one = (p, card, ready) => { const old = today() - p.day >= WEEKS, m = p.trade.money; const back = [...p.trade.get, ...p.trade.give].map(x => card(x.id)?.img).find(Boolean); return `<li data-deal="${p.id}">${back ? `<img class="dim" crossorigin="anonymous" src="${esc(back.split('#')[0])}" alt="">` : ''}<div class="with"><h3>${esc(p.who || 'A trade')}</h3><p>${when(p.day)}${old ? '. <b>Did this one happen?</b>' : ''}</p></div><button type="button" class="both" data-do="open" aria-label="${esc(said(p, card))}">${side('You give', p.trade.give, m > 0 ? m : 0, card, ready)}${side('You get', p.trade.get, m < 0 ? -m : 0, card, ready)}</button><div class="does">${waits(p) ? `<button type="button" class="white" data-do="send">Send it to ${esc(p.who || 'them')}</button>` : ''}<button type="button" class="${waits(p) ? 'soft' : 'white'}" data-do="traded">We traded</button><button type="button" class="soft" data-do="off">It’s off</button><button type="button" class="soft" data-do="change">Change it</button></div></li>`; };

// box: where they stand. find(ids): their cards. act(what, id): open, send, traded, off, change. The list stands at once, with room for the pictures, which follow.
export function deals(box, { find, act }) {
  let turn = 0; box.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) act(b.dataset.do, b.closest('[data-deal]').dataset.deal); });
  return async list => {
    const me = ++turn; box.hidden = !list.length; if (!list.length) { const l = $('ul', box); l.innerHTML = l.now = ''; return; } $('h2', box).textContent = list.length === 1 ? 'Pending trade' : `${count(list.length)} pending trades`;
    const draw = (card, ready) => { const l = $('ul', box), at = document.activeElement?.closest?.('[data-do]'), key = at && l.contains(at) ? [at.closest('[data-deal]').dataset.deal, at.dataset.do] : null, now = list.map(p => one(p, card, ready)).join(''); if (l.now === now) return; l.now = now; l.innerHTML = now; pictures(l); if (key) $(`[data-deal="${key[0]}"] [data-do="${key[1]}"]`, l)?.focus({ preventScroll: true }); };
    let ready = false; const got = find([...new Set(list.flatMap(p => [...p.trade.give, ...p.trade.get].map(x => x.id)))]).then(card => { ready = true; return card; }); await null; await null; if (!ready) draw(() => null, false); const card = await got; if (me === turn) draw(card, true);
  };
}
