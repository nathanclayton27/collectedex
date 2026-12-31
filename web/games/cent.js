// "Not a cent over": twelve cards without prices. Up to five of them, as close to the amount as possible. One price may be looked at for free.
// puzzle: { T: the amount in dollars, best: which cards come closest, cards: [ids], cents: [their prices] }. How a day gets its prices: build/games-cent.js.
import { $, $$, calm, clamp, esc, play, signs, usd, wait } from '../app/base.js';
import { RATIO, table } from './table.js';

const COLORS = ['🟦', '🟪', '🟨', '🟩', '🟧'], MOST = 5, CARDS = 12, ROOM = 1.18, WIDE = 900, money = c => usd(c / 100), round = T => `$${T.toLocaleString('en-US')}`, word = v => v ? money(Math.round(v)) : '$0';
const VERSION = { Holo: 'Holo', Unlimited: 'Unlimited', '1st Edition': '1st Edition', Normal: 'Normal' }, version = c => [c.rarity, VERSION[c.variant]].filter((x, i) => x && !(i && x === 'Holo' && /holo/i.test(c.rarity))).join(', ');
export const how = `<p>Lay down up to five of the twelve cards and get as close to the amount as you can. You see a card’s price only once it’s down, and then it stays there.</p>
  <p>One cent over and the day is lost. You can stop whenever you want, and look at the price of one card.</p>
  <p>Prices are TCGplayer’s, the same for everyone. Every day can be done to within half a percent.</p>
  <p>Hold a card, or rest the mouse on it, to see it large.</p>`;

// What was saved, or a new game. Only what can be true: laid cards that are there, each once, and an end that fits them.
export function stateOf(kept, { cents, T }) {
  const l = Array.isArray(kept?.l) ? [...new Set(kept.l)].filter(i => Number.isInteger(i) && i >= 0 && i < cents.length).slice(0, MOST) : [], look = Number.isInteger(kept?.k) && kept.k >= 0 && kept.k < cents.length ? kept.k : null, v = l.reduce((a, i) => a + cents[i], 0);
  return { laid: l, look, done: v > T * 100 ? 'over' : l.length === MOST || v === T * 100 ? 'full' : l.length && kept.d ? 'stop' : '' };
}
// How it went, for the record and for a chat.
export function resultOf({ laid, done }, { cents, T, best }) {
  const v = laid.reduce((a, i) => a + cents[i], 0), top = best.reduce((a, i) => a + cents[i], 0), all = T * 100, over = done === 'over'; let at = 0, row = ''; laid.forEach((i, k) => { const was = Math.min(10, Math.round(at / all * 10)); at += cents[i]; row += COLORS[k].repeat(Math.min(10, Math.round(at / all * 10)) - was); }); // the amount in ten parts, a color for every card, and red for what's too much
  return { points: over ? 0 : Math.floor(v / all * 1000) / 10, tries: laid.length, won: !over && v >= all * .95, title: over ? `Over by ${money(v - all)}` : v === all ? 'To the Cent' : `${money(all - v)} Short`, text: v === top ? 'It can’t be done better.' : `The best ${['', 'one makes', 'two make', 'three make', 'four make', 'five make'][best.length]} ${money(top)}.`,
    line: over ? `Over ${round(T)} by ${money(v - all)}` : `${word(v)} of ${round(T)}${v === top ? ' 🎯' : ''}`, row: over ? row + '🟥'.repeat(Math.min(3, Math.max(1, Math.round((v - all) / all * 10)))) : row + '⬛'.repeat(10 - Math.round(v / all * 10)) };
}

export function start(root, env) {
  const D = env.puzzle, list = D.cards.map((id, i) => ({ ...(env.card(id) ?? { id, name: 'Card', set: '', no: '', rarity: '', variant: '' }), cents: D.cents[i] })), all = D.T * 100, s = stateOf(env.kept, D); let G = null, busy = false, sel = null, shown = 0, turn = 0, gone = false;
  root.innerHTML = `<div class="sum"><b></b><span>of ${round(D.T)}</span></div><div class="bar" aria-hidden="true"><i></i><s></s></div><div class="slots" aria-hidden="true">${'<div class="slot"></div><p class="paid"></p>'.repeat(MOST)}</div><div class="caps" aria-hidden="true">${list.map(c => `<p><b>${signs(c.name)}</b><small>${esc(c.set)}</small></p>`).join('')}</div>
    <p class="word" aria-live="polite"></p><div class="act"><div class="row"><button type="button" class="big" data-do="lay">Lay It Down</button><button type="button" class="soft" data-do="look">See Its Price</button><button type="button" class="soft" data-do="stop">Stop Here</button></div></div>`;
  const total = $('.sum b', root), bar = $('.bar i', root), slots = $('.slots', root), caps = $('.caps', root), says = $('.word', root), act = $('.act', root), row = $('.row', act), sum = () => s.laid.reduce((a, i) => a + list[i].cents, 0), open = i => !!s.done || s.look === i || s.laid.includes(i), save = () => env.keep({ l: s.laid, k: s.look, d: s.done ? 1 : 0 }, s.done && resultOf(s, D));
  $('.bar', root).style.setProperty('--limit', `${100 / ROOM}%`); env.backdrop(list[0]);
  // A card with its foil. The frame stops them all when the game goes; the large one makes room for the next.
  const shiny = (c, size) => { const p = env.picture(c, size); return [p, c.area && c.area.kind !== 'none' ? env.foil(p, c) : null]; }; let large = null;
  const T = table(root, {
    grid: () => G?.cols ?? 4,
    make: c => { const tag = document.createElement('span'); tag.className = 'tag'; return [shiny(c)[0], tag]; },
    big: i => { const c = list[i], el = document.createElement('div'); el.className = 'info'; large?.stop(); const [pic, foil] = shiny(c, 'large'); large = foil; el.append(pic); el.insertAdjacentHTML('beforeend', `<p><b>${signs(c.name)}</b>${open(i) ? `<strong>${money(c.cents)}</strong>` : ''}<span>${esc(c.set)} ${esc(c.no)}</span><span>${esc(version(c))}</span></p>`); return el; },
    tap: i => { if (busy || s.done || s.laid.includes(i)) return; sel = sel === i ? null : i; draw(); tell(); },
    drop: { can: i => !busy && !s.done && !s.laid.includes(i), at: (i, x, y) => { const a = G.slots[0], b = G.slots[MOST - 1]; if (x > a.x - 20 && x < b.x + G.w + 20 && y > a.y - 40 && y < a.y + G.w * RATIO + 40) lay(i); else draw(); } },
  });

  // Where everything stands. On a phone the amount and the five places are above the cards, in a wide window beside them.
  function measure() {
    const W = root.clientWidth, H = root.clientHeight, wide = W >= WIDE || W >= 640 && H < W * .8; if (!W || !H) return; root.classList.toggle('wide', wide); let tw, tg, tx, ty, cap = 0, cols = 4, w, sg, sx, sy, left, lw;
    if (wide) { tg = 14; cap = 42; ty = 10; tw = Math.min((H - ty - 14 - 3 * cap - 2 * 10) / 3 / RATIO, (W * .46 - 3 * tg) / 4); const right = 4 * tw + 3 * tg; tx = W - 30 - right; left = 30; lw = tx - left - 48; sg = 14; w = Math.min(150, (lw - 4 * sg) / 5); sx = left; const down = Math.max(0, (H - 460 - w * RATIO) / 2); sy = 150 + down; root.style.setProperty('--top', `${down}px`); }
    else { const pad = 12, top = 68, low = Math.max(112, act.offsetHeight + 62); tg = 7; left = pad; lw = W - 2 * pad; sg = 8; const full = Math.min(110, (lw - 4 * sg) / 5), fits = c => { const rows = CARDS / c, t = Math.min(150, (lw - (c - 1) * tg) / c), k = Math.min(1, (H - top - 28 - low - (rows - 1) * tg) / ((rows * t + full) * RATIO)); return [t * k, full * k]; };
      [tw, w] = fits(4); if (s.done) { const six = fits(6); if (six[0] > tw) { [tw, w] = six; cols = 6; } } // the result needs room: two rows of six, if that keeps the cards larger
      sg = Math.max(sg, Math.min(56 - w, (lw - 5 * w) / 4)); sy = top; ty = sy + w * RATIO + 28; ty += Math.max(0, H - low - ty - CARDS / cols * (tw * RATIO + tg) + tg) * .5; sx = (W - 5 * w - 4 * sg) / 2; tx = (W - cols * tw - (cols - 1) * tg) / 2; }
    root.classList.toggle('six', cols === 6);
    G = { W, H, wide, w, tw, cols, slots: Array.from({ length: MOST }, (_, i) => ({ x: sx + i * (w + sg), y: sy })), table: list.map((_, i) => ({ x: tx + i % cols * (tw + tg), y: ty + Math.floor(i / cols) * (tw * RATIO + (wide ? cap + 10 : tg)) })) };
    for (const [k, v] of [['--w', tw], ['--sw', w], ['--each', w + sg], ['--left', left], ['--lw', lw], ['--low', sy + w * RATIO], ['--act', act.offsetHeight]]) root.style.setProperty(k, `${v.toFixed(1)}px`);
  }
  // Without anything flying: the window has another size.
  const fit = () => { root.classList.add('still'); measure(); draw(); requestAnimationFrame(() => root.classList.remove('still')); };
  function draw() {
    if (!G) return; const best = new Set(D.best);
    T.els.forEach((e, i) => { const c = list[i], p = s.laid.indexOf(i), q = p >= 0 ? G.slots[p] : G.table[i]; T.at(e, q.x, q.y, p >= 0 ? G.w / G.tw : 1, p >= 0 ? 3 : 2); $('.tag', e).textContent = open(i) ? money(c.cents) : ''; e.classList.toggle('sel', sel === i); e.classList.toggle('open', !!s.done || s.look === i); e.classList.toggle('best', !!s.done && best.has(i)); e.classList.toggle('laid', p >= 0); e.setAttribute('aria-pressed', sel === i); e.setAttribute('aria-label', `${c.name}, ${c.set} ${c.no}, ${version(c)}${open(i) ? `, ${money(c.cents)}` : ''}${p >= 0 ? ', laid down' : ''}${s.done && best.has(i) ? ', one of the best' : ''}`); });
    $$('.slot', slots).forEach((e, i) => { e.style.transform = `translate(${G.slots[i].x.toFixed(1)}px,${G.slots[i].y.toFixed(1)}px)`; e.classList.toggle('on', !s.done && i === s.laid.length); });
    $$('.paid', slots).forEach((e, i) => { e.style.transform = `translate(${G.slots[i].x.toFixed(1)}px,${(G.slots[i].y + G.w * RATIO + 5).toFixed(1)}px)`; const k = s.laid[i]; e.classList.toggle('best', !!s.done && best.has(k)); e.textContent = k === undefined || busy === 'fly' && i === s.laid.length - 1 ? '' : money(list[k].cents); });
    [...caps.children].forEach((e, i) => { e.style.transform = `translate(${G.table[i].x.toFixed(1)}px,${(G.table[i].y + G.tw * RATIO + 5).toFixed(1)}px)`; e.classList.toggle('off', s.laid.includes(i)); });
    const b = k => $(`[data-do=${k}]`, row); b('lay').disabled = !!busy || sel === null; b('look').disabled = !!busy || s.look !== null || sel === null; b('look').textContent = s.look === null ? 'See Its Price' : 'Price Seen'; b('stop').disabled = !!busy || !s.laid.length; row.hidden = !!s.done;
  }
  // The amount runs up to its new value, and the bar with it.
  function count(to, now) {
    const from = shown, id = ++turn, t0 = performance.now(), long = now || calm.matches ? 0 : 620 + 900 * clamp((to - from) / all), set = v => { shown = v; total.textContent = word(v); bar.style.transform = `scaleX(${clamp(v / all / ROOM).toFixed(4)})`; root.classList.toggle('over', v > all); };
    return new Promise(done => { if (!long) { set(to); done(); return; } const step = t => { if (id !== turn || gone) return done(); const k = clamp((t - t0) / long); set(from + (to - from) * (1 - (1 - k) ** 2.4)); k < 1 ? requestAnimationFrame(step) : done(); }; requestAnimationFrame(step); });
  }
  const put = html => { if (says.innerHTML === html) return; says.innerHTML = html; play(says, [{ opacity: .25 }, { opacity: 1 }], { duration: 260, fill: 'none' }); };
  function tell() { if (s.done) return; const c = list[sel]; put(c ? `<b>${signs(c.name)}</b>${s.look === sel ? `<strong>${money(c.cents)}</strong>` : ''}<span>${esc(c.set)} ${esc(c.no)}</span><span>${esc(version(c))}</span>` : `<b>${s.laid.length ? `${money(all - sum())} to Go` : 'Up to Five Cards'}</b>`); }
  async function lay(i) {
    busy = 'fly'; sel = null; s.laid.push(i); const v = sum(), over = v > all; s.done = over ? 'over' : s.laid.length === MOST || v === all ? 'full' : ''; const end = s.done; save(); s.done = ''; // saved at once, whatever happens to the page while the card flies
    T.unlook(); draw(); await wait(430); if (gone) return; busy = 'count'; draw(); await count(v); if (gone) return; s.done = end; busy = false;
    if (over) play($('.sum', root), [{ translate: '0' }, { translate: '-9px' }, { translate: '8px' }, { translate: '-5px' }, { translate: '0' }], { duration: 380, fill: 'none' }); if (s.done) finish(); else { draw(); tell(); }
  }
  async function finish(quiet) {
    sel = null; T.unlook(); draw(); const r = resultOf(s, D); put(`<b>${r.title}</b><span>${r.text}</span>`); await env.done({ ...r, into: act }); if (gone) return; const g = G?.tw; measure(); if (quiet && g !== G?.tw) fit(); else draw(); if (!quiet) $('[data-do=share]', act)?.focus({ preventScroll: true });
  }
  row.addEventListener('click', e => {
    const k = e.target.closest('button')?.dataset.do; if (!k || busy) return; if (k === 'lay' && sel !== null) lay(sel); else if (k === 'look' && sel !== null && s.look === null) { s.look = sel; save(); draw(); tell(); play($('.tag', T.els[sel]), [{ scale: .5, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 320, fill: 'none' }); } else if (k === 'stop' && s.laid.length) { s.done = 'stop'; save(); finish(); }
  });
  T.deal(list); count(sum(), true); fit(); T.enter(); if (s.done) finish(true); else tell(); const eye = new ResizeObserver(() => fit()); eye.observe(root);
  return { stop() { gone = true; eye.disconnect(); T.stop(); } };
}
