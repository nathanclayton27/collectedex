// The trade table: two binders with everybody's spares, and the table between them. What's taken out of one lies on the table and leaves an empty pocket.
// A trade that's set up is pending: its cards wait on a page of their own in the binder they're from, and only “We traded” brings them into the other one.
// It draws and moves; whose cards they are, addresses and what's saved are in trade.js, which lends it: setUp(), confirm(), undo(), drop(), change(), fresh(), changed(), message(), send(), ask(), deal(), link(), wear(id, k), say(text).
// Where there's room for one binder at a time (phones, tablets held upright), somebody's list starts with their cards alone, as large as they get (front). The table comes once something is picked.
import { lazy } from './get.js';
import { $, $$, calm, clamp, count, esc, picture, play, usd } from './app/base.js';
import { drawing, symbolsOf } from './app/symbols.js';
import { sift } from './caselink.js';
import { arrange, condition, CONDITIONS, exact, listed, MOST, RICH, Table, whose } from './swaps.js';
import { Book, swipes } from './swapbook.js';

const I = (d, more = '') => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${more}><path d="${d}"/></svg>`;
export const icon = { heart: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M12 20.500S3.500 15.300 3.500 9.300A4.600 4.600 0 0 1 12 6.900a4.600 4.600 0 0 1 8.500 2.400c0 6-8.500 11.200-8.500 11.200z"/></svg>', tick: I('M5 12.500l4.500 4.500L19 7.500') };
const clock = I('M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 7.500V12l3 2');
const SIDES = ['me', 'sam'], money = n => n == null ? 'No price' : usd(n), wait = ms => new Promise(r => setTimeout(r, calm.matches ? 0 : ms)), coarse = matchMedia('(pointer:coarse)');
export const titled = c => [c.name, c.no].filter(Boolean).join(' '), about = c => [c.set, c.variant].filter(Boolean).join(', ');
const pic = c => c.img ? `<img crossorigin="anonymous" src="${esc(c.img.split('#')[0])}"${c.img.includes('#') ? ` data-v="${esc(c.img)}"` : ''} alt="" draggable="false" data-name="${esc(c.name)}">` : nopic(c.name), nopic = name => `<span class="nopic" style="--n:${Math.max(...name.split(/[\s-]+/).map(w => w.length))}"><b>${esc(name)}</b></span>`;
export function pictures(box) { for (const i of $$('img[data-v]', box)) { const src = i.dataset.v; delete i.dataset.v; picture(src).then(p => { if (p && i.isConnected) i.src = p.src; }); } }
const marks = c => `<span class="sgs">${symbolsOf(c.variant).map(k => `<i class="sg s-${k}">${drawing(k)}</i>`).join('')}</span>`, worn = k => k && k !== 'NM' ? `<em class="cd">${k}</em>` : '';
// A number that runs to its new value.
function run(el, to, now) { if (now) el.now = to; const from = el.now ?? 0, t0 = performance.now(), id = el.turn = (el.turn ?? 0) + 1, step = t => { if (el.turn !== id) return; const k = calm.matches ? 1 : clamp((t - t0) / 420), v = from + (to - from) * (1 - (1 - k) ** 3); el.now = v; el.textContent = usd(k < 1 ? Math.round(v * 100) / 100 : to); if (k < 1) requestAnimationFrame(step); }; if (from === to || document.hidden) { el.now = to; el.textContent = usd(to); } else step(t0); }

export function table(stage, api) {
  const T = new Table(), E = Object.fromEntries(SIDES.map(s => [s, $(`.shelf.${s}`, stage)])), air = $('.air', stage), mid = $('.mid', stage), end = $('.end', mid), said = $('.between p', stage), picked = $('.onto', stage), finds = $('.finds', stage), brief = $('#deal'), sheet = $('#answer'), purse = $('.money input', stage), go = $('.go', stage), panel = $('#held'), show = $('#shown');
  let mode = 'alone', who = '', again = false, all = { me: [], sam: [] }, lists = { me: [], sam: [] }, find = { me: '', sam: '' }, only = { me: false, sam: false }, came = { me: null, sam: null }, busy = false, seq = 0, loading = true, front = false;
  const still = () => mode === 'done' || mode === 'set', broad = matchMedia('(min-width:900px)'), wide = () => broad.matches /* the same line trade.css draws, also with a scroll bar */, They = () => who || 'They', their = () => who ? whose(who) : 'their', Their = () => who ? whose(who) : 'Their', them = () => who || 'them', s1 = t => who ? `${t}s` : t, // "Sam takes", "They take"
    flat = () => mode === 'look' || mode === 'offer' && !wide(), alone = () => front && !wide(); // flat: every card large, with its name, number, set and version. alone: only their cards are to be seen.

  // ── the pages ── On the last one, after a swap, what's new. For a trade from someone's link there's one page for each: where the cards on the table come from.
  const pages = s => mode === 'offer' ? Math.max(1, Math.ceil(T.on[s].length / 6)) : came[s] ? Math.ceil(lists[s].length / 9) + 1 : Math.max(1, Math.ceil(lists[s].length / 9)), free = n => '<div class="pk"></div>'.repeat(Math.max(0, n));
  const nine = (six, title, text) => `<div class="g9">${six}<div class="said"><b class="foil">${esc(title)}</b><p>${esc(text)}</p></div></div>`;
  const kind = c => c.variant || c.rarity, which = c => `<b>${esc(c.name)}</b>${c.no ? `<span>${esc(c.no)}</span>` : ''}<span>${esc(c.set)}</span>${kind(c) ? `<em>${esc(kind(c))}</em>` : ''}`;
  const label = (x, left) => [titled(x.c), about(x.c), condition(x.wear), money(x.c.price) + (x.n > 1 && x.c.price != null ? ' each' : ''), x.n > 1 && `${left} of ${x.n} left`, x.held && (x.side === 'me' ? `${x.held > 1 ? `${x.held} ` : ''}promised to ${x.to || 'someone'}` : 'promised to you'), x.only && 'your only one', x.wished && (x.side === 'me' ? `on ${their()} wish list` : 'on your wish list'), x.had && 'you have it', !left && x.n > 0 && !alone() && 'on the table'].filter(Boolean).join(', ');
  const tags = (x, left) => `${x.held && x.n < 1 ? `<b class="n wait"><span>Promised</span><i>${clock}</i></b>` : ''}${left > 1 ? `<b class="n">×${left}</b>` : ''}${x.only ? '<b class="n one"><span>Only one</span><i>×1</i></b>' : ''}${worn(x.wear)}`;
  const inner = (x, left) => `${pic(x.c)}<span class="tl">${tags(x, left)}</span>${marks(x.c)}<em class="pr"${x.c.price == null ? ' data-no' : ''}${x.c.price >= 100 ? ` data-short="$${Math.round(x.c.price).toLocaleString('en-US')}"` : ''}>${money(x.c.price)}</em>${x.wished ? `<u>${icon.heart}</u>` : x.had ? `<u class="had">${icon.tick}</u>` : ''}`;
  const pocket = x => { const left = x.n - T.count(x.side, x.c.id); return still() ? `<div class="pk${x.n > 0 ? '' : ' held'}" role="img" aria-label="${esc(label(x, x.n))}">${inner(x, x.n)}</div>` : `<button type="button" class="pk${x.n < 1 ? ' held' : left > 0 ? '' : ' out'}" data-id="${esc(x.c.id)}" aria-label="${esc(label(x, left))}">${inner(x, left)}<i class="ok">${icon.tick}</i></button>`; };
  const empty = s => loading ? ['', ''] : find[s] ? ['Nothing found', 'Try a name, a set or a number.'] : mode === 'set' ? [s === 'me' ? 'You give no cards' : 'You get no cards', ''] : only[s] ? s === 'me' ? ['Nothing here', `None of your cards are on ${their()} wish list.`] : ['Nothing here', api.wishes() ? `None of ${their()} spares are on your wish list.` : 'Your wish list is empty. Put the cards you want on it, and they show up here.'] : s === 'sam' ? ['Nothing left', mode === 'done' ? 'You have all of these now.' : `There are no spares in ${their()} list.`] : mode === 'done' ? ['No spares left', ''] : api.first();
  const html = s => i => {
    if (mode === 'offer') { const l = T.on[s], six = l.slice(i * 6, i * 6 + 6); return nine(six.map(it => `<div class="pk out was">${which(it.c)}</div>`).join('') + free(6 - six.length), s === 'me' ? 'Out of your binder' : `Out of ${their()} binder`, l.length ? `${s === 'me' ? `What you give ${them()}.` : `What you get from ${them()}.`}` : s === 'me' ? 'You give no cards.' : 'You get no cards.'); }
    if (came[s] && i === pages(s) - 1) { const l = came[s], set = mode === 'set', more = l.length > 6 ? `And ${l.length - 6} more. ` : ''; return nine(l.slice(0, 6).map(it => `<div class="pk new" data-k="${it.k}">${pic(it.c)}${marks(it.c)}${set ? '' : `<i class="tk">${icon.tick}</i>`}<span class="sr">${esc(titled(it.c))}</span></div>`).join('') + free(6 - l.length), set ? s === 'me' ? `For ${them()}` : 'For you' : s === 'me' ? 'New in your binders' : `New in ${their()} binders`, set ? `${more}Still ${s === 'me' ? 'yours' : who ? whose(who) : 'theirs'} until you trade.` : `${more}${l.length === 1 ? 'It’s' : 'Each one is'} in its set’s binder too.`); }
    const l = lists[s].slice(i * 9, i * 9 + 9); if (l.length) return `<div class="g9">${l.map(pocket).join('')}${free(9 - l.length)}</div>`; const [t, x, more = ''] = empty(s); return `<div class="g9 bare">${free(9)}</div>${t ? `<div class="none"><b class="foil">${esc(t)}</b><p>${esc(x)}</p>${more}</div>` : ''}`;
  };
  const leafed = s => b => { const n = b.want ?? b.at; $('.leafer span', E[s]).textContent = `${count(n + 1)} of ${count(b.n)}`; const [x, y] = $$('.turner', E[s]); x.setAttribute('aria-disabled', !b.canBack); y.setAttribute('aria-disabled', !b.canOn); };
  const books = Object.fromEntries(SIDES.map(s => { const host = $('.desk3>.bk', E[s]), b = new Book(host, { html: () => '', turned: leafed(s), drawn: el => { mark(el, s); pictures(el); }, ahead: i => { for (const x of lists[s].slice(i * 9, i * 9 + 9)) if (x.c.img && i >= 0) picture(x.c.img); } }); b.html = html(s); swipes(host, d => { if (!busy) b.step(d); }); return [s, b]; }));
  const refill = (s, at = 0) => { const b = books[s]; b.n = pages(s); b.at = at; b.draw(); };
  const sort = s => { const of = new Map([...all[s]].reverse().map(x => [x.c, x])); lists[s] = sift(only[s] ? all[s].filter(x => x.wished).map(x => x.c) : all[s].map(x => x.c), find[s]).map(c => of.get(c)); };
  const item = (s, id) => all[s].find(x => x.c.id === id);
  // Whether a card is on the table can change while its page isn't to be seen.
  function mark(el, s) { for (const b of $$('button.pk[data-id]', el)) { const x = item(s, b.dataset.id); if (!x) continue; const left = x.n - T.count(x.side, x.c.id); b.classList.toggle('out', left <= 0 && x.n > 0); const on = T.count(x.side, x.c.id) > 0; b.classList.toggle('on', on); if (alone()) b.setAttribute('aria-pressed', on); else b.removeAttribute('aria-pressed'); b.setAttribute('aria-label', label(x, left)); const tl = $('.tl', b), now = tags(x, left); if (tl.now !== now) { tl.now = now; tl.innerHTML = now; } } }

  // A card with everything that tells it from another one.
  const face = it => `<button type="button" class="face" data-k="${it.k ??= 'k' + ++seq}" aria-label="${esc([titled(it.c), about(it.c), condition(it.wear), money(it.c.price)].filter(Boolean).join(', '))}. Open"><span class="pic">${pic(it.c)}<span class="tl">${worn(it.wear)}</span>${marks(it.c)}</span>${which(it.c)}<span>${[condition(it.wear), money(it.c.price)].filter(Boolean).join(', ')}</span></button>`;

  // ── the table ──
  const fits = s => all[s].filter(x => x.wished && !x.only && x.n > 0);
  function heap(s, fresh) {
    const h = $(`.pile.${s} .heap`, stage), l = T.on[s], n = l.length; if (flat()) { h.classList.remove('bare', 'long', 'left'); h.dataset.flat = 1; h.dataset.n = Math.min(n, 3); h.innerHTML = l.map(face).join(''); [...h.children].forEach((b, i) => { b.it = l[i]; }); pictures(h); return; }
    if (h.dataset.flat) { delete h.dataset.flat; h.innerHTML = ''; } const W = h.clientWidth, H = h.clientHeight, slim = !wide() && mode !== 'offer', keep = new Set();
    h.classList.toggle('bare', !n); const was = $('.why', h); if (n) was?.remove(); else {
      const f = mode === 'both' && !loading ? fits(s).length : 0, p = mode === 'offer' ? s === 'me' ? 'You give no cards' : 'You get no cards' : s === 'me' ? mode === 'both' ? `${They()} ${s1('take')} these from your binder` : 'Take cards out of your binder' : mode === 'both' ? `Take cards out of ${their()} binder` : 'Their cards land here';
      const now = `<div class="why${f ? ' can' : ''}"><p>${esc(p)}</p>${f ? `<button type="button" class="soft fits">${icon.heart}<span>${s === 'me' ? 'Give' : 'Take'} the ${f === 1 ? 'one' : count(f)} ${s === 'me' ? (b => b.length > 14 ? 'they want' : `${esc(b || 'they')} ${s1('want')}`)(who.length > 14 ? who.split(' ')[0] : who) : 'you want'}</span></button>` : ''}</div>`; if (was?.outerHTML !== now) { was?.remove(); h.insertAdjacentHTML('beforeend', now); }
    }
    if (!W || !H) return; const o = arrange(Math.max(1, n), W, H, coarse.matches || slim ? 44 : 18), { rows, per, cw, ch, step, gap } = o; h.classList.toggle('long', n > 0 && o.long); h.classList.toggle('left', slim || o.long);
    l.forEach((it, i) => {
      it.k ??= 'k' + ++seq; keep.add(it.k); let b = h.querySelector(`[data-k="${it.k}"]`); if (!b) { b = document.createElement('button'); b.type = 'button'; b.dataset.k = it.k; b.it = it; b.innerHTML = `${pic(it.c)}${marks(it.c)}<span class="tl"></span>`; pictures(b); h.append(b); if (it === fresh) b.style.opacity = 0; }
      $('.tl', b).innerHTML = worn(it.wear); b.setAttribute('aria-label', `${[titled(it.c), condition(it.wear), money(it.c.price)].filter(Boolean).join(', ')}. Open`);
      const row = Math.floor(i / per), at = i % per, here = Math.min(per, n - row * per), d = at - (here - 1) / 2, y = row * (ch + gap) + (rows === 1 ? 0 : (H - rows * ch - (rows - 1) * gap) / 2), left = slim || o.long, turn = left || n > 6 || calm.matches ? 0 : d * 2.4;
      Object.assign(b.style, { width: `${cw}px`, height: `${ch}px`, zIndex: i + 1, marginLeft: left ? 0 : `${-cw / 2}px`, transform: `translate(${(left ? at : d) * step}px,${y}px) rotate(${turn}deg)` });
    });
    for (const b of [...h.children]) if (b.it && !keep.has(b.dataset.k)) b.remove();
    if (fresh && o.long && fresh.side === s) h.scrollLeft = h.scrollWidth;
  }
  function sums(fresh, now) {
    for (const s of SIDES) { heap(s, fresh); run($(`.pile.${s} h2 b`, stage), T.sum(s) / 100, now); const n = T.on[s].length; $(`.pile.${s} h2 i`, stage).innerHTML = n > 3 ? ` ${count(n)}<span> cards</span>` : ''; $(`.pile.${s} h2 b`, stage).classList.toggle('far', usd(T.sum(s) / 100).length > 7); }
    const all = T.on.me.length + T.on.sam.length, t = mode === 'look' && !(T.on.me.length && T.on.sam.length) && !T.money ? all > 1 ? `${count(all)} cards, ${usd((T.sum('me') + T.sum('sam')) / 100)}` : '' : T.apart(usd); if (said.textContent !== t) said.textContent = t; go.disabled = busy || T.bare; $('.tell', stage).disabled = T.bare;
    const n = T.on.sam.length, k = n || mode !== 'both' ? 0 : fits('me').length; picked.disabled = !n && !k; picked.classList.toggle('less', !n); picked.textContent = n ? `${n === 1 ? '1 card' : `${count(n)} cards`}\u00a0· ${usd(T.on.sam.reduce((a, x) => a + (x.c.price ?? 0), 0))}` : k ? `${who.length > 14 ? 'They want' : `${They()} ${s1('want')}`} ${k === 1 ? 'one' : count(k)} of yours` : 'Pick a card first';
  }
  const mitte = (r, box) => [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2], within = b => b && b.offsetWidth > 0;
  // Where a card of a pile can be seen: one that has slid out of its box starts and ends at the edge.
  const seen = (b, box) => { const r = b.getBoundingClientRect(), h = b.closest('.heap').getBoundingClientRect(), [x, y] = mitte(r, box); return [clamp(x, h.left - box.left + r.width / 2, Math.max(h.left - box.left + r.width / 2, h.right - box.left - r.width / 2)), y]; };
  // A card that goes from one place to another, in an arc.
  // lift: the card where it starts from, over everything else, to be sent on its way later.
  function lift(it, a, w0, turn = 0) {
    const c = document.createElement('div'), h = w0 * 88 / 63; c.className = 'fly'; c.style.cssText = `width:${w0}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w0 / 2}px`; c.innerHTML = `${pic(it.c)}${marks(it.c)}`; c.style.transform = `translate(${a[0]}px,${a[1]}px) rotate(${turn}deg)`; pictures(c); air.append(c); return c;
  }
  function fly(it, a, b, w0, w1, { ms = 620, delay = 0, up = 60, turn = 0, c = lift(it, a, w0), lean = 0 } = {}) {
    const k = w1 / w0; return play(c, [{ transform: `translate(${a[0]}px,${a[1]}px) rotate(${lean}deg)` }, { transform: `translate(${(a[0] + b[0]) / 2}px,${Math.min(a[1], b[1]) - up}px) rotate(${turn}deg) scale(${(1 + k) / 2 * 1.2})`, offset: .5 }, { transform: `translate(${b[0]}px,${b[1]}px) scale(${k})` }], { duration: ms, delay, easing: 'cubic-bezier(.45,.05,.25,1)' }).finished.catch(() => {}).then(() => c.remove());
  }
  const redo = () => { for (const s of SIDES) mark(books[s].el, s); };
  const onTable = it => $(`.heap [data-k="${it.k}"]`, stage);
  function put(x) { if (T.on[x.side].length >= MOST) { api.say(`${MOST} cards on each side is as much as one trade can hold.`); return null; } const it = T.put(x.side, x.c, x.wear ?? ''); if (x.only) it.only = true; return it; }
  async function take(b) {
    const x = item(b.closest('.shelf').dataset.s, b.dataset.id); if (!x) return; if (x.n < 1) return api.say(x.side === 'me' ? `${x.c.name} is promised to ${x.to || 'someone'} already.` : `${They()} promised you this one already.`); if (alone()) return choose(b, x); if (T.count(x.side, x.c.id) >= x.n) return back(T.last(x.side, x.c.id));
    const box = stage.getBoundingClientRect(), im = b.firstElementChild, a = mitte(im.getBoundingClientRect(), box), w = im.offsetWidth, it = put(x); if (!it) return; sums(it); redo(); api.changed(); api.tell(`${x.c.name} on the table. ${said.textContent}`); if (x.only) api.say(`That’s your only ${x.c.name}. You won’t have one after the trade.`);
    const t = onTable(it); if (!t) return; await fly(it, a, seen(t, box), w, t.offsetWidth, { turn: x.side === 'me' ? 8 : -8 }); t.style.opacity = '';
  }
  // While only their cards are to be seen nothing flies anywhere: a tick on the card, and the button counts.
  let asked = null; const askWith = () => asked ??= lazy(() => import('./swapask.js')).catch(e => { asked = null; throw e; });
  function choose(b, x) {
    const it = T.last(x.side, x.c.id); if (it) T.take(it); else if (!put(x)) return; sums(); redo(); api.changed(); api.tell(`${x.c.name} ${it ? 'left out' : 'picked'}. ${picked.textContent}`); askWith().catch(() => {});
    if (!it) { play(b.firstElementChild, [{ transform: 'scale(.93)' }, { transform: 'scale(1.05)' }, { transform: 'none' }], { duration: 380, fill: 'none' }); play(picked, [{ transform: 'scale(1.05)' }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,1.35,.4,1)', fill: 'none' }); }
  }
  async function reply() {
    if (!T.on.sam.length) return api.deal('me'); const its = [...T.on.sam], cards = its.map(it => it.c), message = api.asking(cards, all.sam.map(x => x.c)); let m; try { m = await askWith(); } catch { return api.say('That didn’t load. Please try again.'); }
    m.answer(sheet, { who, message, faces: its.map(it => `<span>${pic(it.c)}</span>`), worth: cards.reduce((a, c) => a + (c.price ?? 0), 0), enter: api.enter, cards: () => api.deal('me'), ask: () => api.ask(message, sheet), async money(cents) { T.money = cents; if (await setUp()) await send(); } }); pictures(sheet);
  }
  // on: only their cards. Otherwise the table with both binders, and s is the one to see first.
  function first(on, s) { front = on; document.documentElement.classList.toggle('front', on); everything(); if (s) tab(s); fit(); sums(null, true); redo(); }
  // Looking for a card takes the place of the name above them. Closed, all of them are there again.
  function search(on) { E.sam.classList.toggle('finding', on); finds.classList.toggle('x', on); finds.setAttribute('aria-expanded', on); finds.setAttribute('aria-label', on ? 'Show all cards again' : 'Find a card'); }
  function everything() { search(false); if (!find.sam && !only.sam) return; find.sam = ''; only.sam = false; $('input', E.sam).value = ''; $('.wishes', E.sam).setAttribute('aria-pressed', false); sort('sam'); refill('sam'); }
  async function back(it) {
    const t = onTable(it), box = stage.getBoundingClientRect(), a = t && seen(t, box), w = t?.offsetWidth; if (!T.take(it)) return; sums(); redo(); api.changed(); api.tell(`${it.c.name} back in the binder. ${said.textContent}`);
    const p = $(`.shelf.${it.side} .pg>.g9 .pk[data-id="${CSS.escape(it.c.id)}"]`, stage), im = p?.firstElementChild; if (w && within(im)) { p.classList.add('soon'); await fly(it, a, mitte(im.getBoundingClientRect(), box), w, im.offsetWidth, { ms: 460, up: 20 }); p.classList.remove('soon'); }
  }
  // All cards that fit at once: one after the other from the same place, their binder or mine.
  function takeAll(s) {
    const box = stage.getBoundingClientRect(), from = mitte((within($('.pg', E[s])) ? $('.pg', E[s]) : stage).getBoundingClientRect(), box), its = []; for (const x of fits(s)) { const it = put(x); if (!it) break; its.push([it, x]); }
    sums(); redo(); api.changed(); api.tell(`${its.length} cards on the table. ${said.textContent}`); its.forEach(([it, x], i) => { const t = onTable(it); if (!t) return; const im = $(`.pg>.g9 .pk[data-id="${CSS.escape(x.c.id)}"]`, E[s])?.firstElementChild, a = within(im) ? mitte(im.getBoundingClientRect(), box) : from, w = within(im) ? im.offsetWidth : t.offsetWidth; t.style.opacity = 0; fly(it, a, seen(t, box), w, t.offsetWidth, { delay: Math.min(i, 12) * 60 }).then(() => { t.style.opacity = ''; }); });
    (onTable(its[0]?.[0] ?? {}) ?? go).focus({ preventScroll: true });
  }

  // ── one card, in its real foil ── The window has an entry in the browser's history (api.enter), so Back closes it.
  let foil = null, light = 0;
  function open(it) {
    const own = it.side === 'me' && mode !== 'offer'; panel.it = it;
    panel.innerHTML = `<header><button type="button" class="x" aria-label="Close"></button><div><b>${esc(it.c.name)}</b><span>${esc([it.c.set, it.c.no].filter(Boolean).join(' '))}</span></div></header><div class="big">${pic(it.c)}<canvas aria-hidden="true"></canvas></div><p class="v">${marks(it.c)}<span>${esc(it.c.variant || it.c.rarity)}</span><b>${money(it.c.price)}</b></p>${own ? `<div class="cond" role="group" aria-label="Condition">${CONDITIONS.map(([k, t]) => `<button type="button" data-c="${k}" aria-label="${t}">${k}</button>`).join('')}</div>` : ''}<p class="c" role="status"></p>${mode === 'offer' ? '' : '<footer><button type="button" class="soft away">Back into the binder</button></footer>'}`;
    const words = () => { $('.c', panel).textContent = own ? condition(it.wear) || 'What condition is it in?' : it.wear ? `${They()} ${s1('say')}: ${condition(it.wear)}` : ''; for (const b of $$('[data-c]', panel)) b.setAttribute('aria-pressed', b.dataset.c === it.wear); }; words(); pictures(panel); api.enter(panel); play(panel, [{ opacity: 0, transform: 'translateY(30px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 300, fill: 'none' });
    panel.onclick = e => {
      const k = e.target.closest('[data-c]'); if (k) { it.wear = it.wear === k.dataset.c ? '' : k.dataset.c; api.wear(it.c.id, it.wear); const x = item('me', it.c.id); if (x) x.wear = it.wear; for (const y of T.on.me) if (y.c === it.c) y.wear = it.wear; words(); sums(); redo(); }
      if (e.target === panel || e.target.closest('.x')) panel.close(); if (e.target.closest('.away')) { panel.close(); back(it); }
    };
    // Everything the foil needs is loaded with the first card that's opened.
    const c = $('canvas', panel); light = performance.now(); (foil ??= lazy(() => import('./casefoil.js')).catch(e => { foil = null; console.warn(e); })).then(m => {
      if (!m) return; m.sharpen(it.c); const step = now => { if (!panel.open || panel.it !== it) return; const w = c.offsetWidth, h = w * 88 / 63, t = (now - light) / 1000, still = calm.matches; if (m.paint(c, it.c, w, h, w * (.5 + (still ? 0 : Math.sin(t * .9) * .5)), h * (.36 + (still ? 0 : Math.cos(t * .7) * .3)), Math.min(devicePixelRatio || 1, 2)) || c.key) c.classList.add('on'); requestAnimationFrame(step); }; requestAnimationFrame(step);
    });
  }
  panel.addEventListener('close', () => { const t = panel.it && onTable(panel.it); if (t && !document.activeElement?.closest?.('dialog')) t.focus({ preventScroll: true }); panel.it = null; });

  // ── setting it up, and “We traded” ── What has to be saved is saved before anything moves (trade.js).
  // Set up, or taken over from a link: the cards go back to where they are in real life, each into its own binder, on a page for the other one.
  let pend = null, ripe = 0, spot = null;
  async function setUp() {
    if (busy || T.bare) return false; busy = true; go.disabled = true; const box = stage.getBoundingClientRect(), from = new Map(); for (const b of $$('.heap [data-k]', stage)) { const im = $('.pic', b) ?? b; if (within(im)) from.set(b.dataset.k, [seen(im, box), im.offsetWidth, +(b.style.transform.match(/rotate\((-?[\d.]+)deg/)?.[1] ?? 0)]); }
    spot = go.getBoundingClientRect(); let r; try { r = await api.setUp(T); } catch (e) { console.error(e); r = { no: 'full' }; } if (r.no) { busy = false; sums(); return false; }
    if (wide()) { await move('set', { me: [...T.on.me], sam: [...T.on.sam] }, r.lists, from); pend = r.ok; await waits(true); } else await settle(r, from); busy = false; stage.classList.remove('swapping'); return true;
  }
  // With one binder at a time there's no room for both, so what's agreed has the page to itself: the cards fly to where they lie there. A long page (flat) goes back to its top first.
  async function settle(r, from) {
    const at = scrollY; mode = 'set'; came = { me: T.on.me.length ? [...T.on.me] : null, sam: T.on.sam.length ? [...T.on.sam] : null }; reset(); all = r.lists; for (const s of SIDES) sort(s); front = false; document.documentElement.classList.remove('front'); stage.classList.remove('over', 'landed'); stage.dataset.mode = 'set'; stage.classList.add('swapping'); heads(); for (const h of $$('.heap', stage)) h.innerHTML = ''; fit(true); SIDES.forEach(s => refill(s, 1e6)); scrollTo({ top: 0, behavior: 'instant' }); pend = r.ok;
    const its = [...T.on.sam, ...T.on.me], up = new Map(); for (const it of its) { const [a, w, lean] = from.get(it.k) ?? []; if (a) { a[1] -= at; up.set(it.k, lift(it, a, w, lean)); } } await waits(true); const box = stage.getBoundingClientRect(); let i = 0;
    await Promise.all(its.map(it => { const c = up.get(it.k), im = $(`.lots [data-k="${it.k}"]`, end)?.firstElementChild, [a, w, lean] = from.get(it.k) ?? []; if (!c) return; if (!within(im)) return c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm.matches ? 0 : 300, fill: 'both' }).finished.then(() => c.remove()); im.parentNode.classList.add('soon'); return fly(it, a, mitte(im.getBoundingClientRect(), box), w, im.offsetWidth, { ms: 620, delay: i++ * 60, up: 30, c, lean }).then(() => im.parentNode.classList.remove('soon')); })); ripe = performance.now() + 800;
  }
  // It happened: now the cards cross over, into a new page of the other binder.
  async function traded(anyway = false) {
    if (busy || mode !== 'set' || !pend || performance.now() < ripe) return; busy = true; const box = stage.getBoundingClientRect(), from = new Map(); for (const b of $$('.pg>.g9 .pk[data-k],.lots [data-k]', stage)) { const im = b.firstElementChild; if (within(im)) from.set(b.dataset.k, [mitte(im.getBoundingClientRect(), box), im.offsetWidth, 0]); }
    let r; try { r = await api.confirm(pend.id, anyway); } catch (e) { console.error(e); r = { no: 'full' }; } if (r.no) { busy = false; if (r.no === 'missing') missing(r); return; }
    await move('done', { me: [...T.on.sam], sam: [...T.on.me] }, r.lists, from); await finish(r.ok, true); busy = false; stage.classList.remove('swapping');
  }
  // The cards keep lying where they are while the binders turn to their new page, then they fly there. to: whose binder gets which. from: where each one is now.
  async function move(next, to, lists, from) {
    const was = mode, its = [...to.me, ...to.sam], box = stage.getBoundingClientRect(); came = { me: to.me.length ? to.me : null, sam: to.sam.length ? to.sam : null }; mode = next; reset(); all = lists; for (const s of SIDES) sort(s);
    const up = new Map(); for (const it of its) { const [a, w, lean] = from.get(it.k) ?? []; if (a) up.set(it.k, lift(it, a, w, lean)); } end.hidden = true; stage.classList.remove('over', 'landed'); stage.dataset.mode = next; stage.classList.add('swapping'); heads(); if (!wide()) tab(next === 'set' ? came.sam ? 'sam' : 'me' : came.me ? 'me' : 'sam'); fit(true); for (const h of $$('.heap', stage)) h.innerHTML = '';
    await Promise.all(SIDES.map(async s => { const b = books[s]; b.n = pages(s); b.at = Math.min(b.at, b.n - (came[s] && was !== 'offer' ? 2 : 1)); if (b.at < 0) b.at = 0; b.draw(); if (came[s]) { soon(b.el); if (b.at < b.n - 1) { const h = b.html; b.html = i => h(i).replaceAll('class="pk new"', 'class="pk new soon"'); await b.go(b.n - 1, { ms: 640 }); b.html = h; } } }));
    const flights = []; let i = 0; for (const s of SIDES) for (const it of came[s] ?? []) { const [a, w, lean] = from.get(it.k) ?? [], c = up.get(it.k), p = $(`.pg>.g9 .pk[data-k="${it.k}"]`, E[s]), im = p?.firstElementChild; if (!a) continue; if (within(im)) flights.push(fly(it, a, mitte(im.getBoundingClientRect(), box), w, im.offsetWidth, { ms: 860, delay: i++ * 110, up: 90, turn: s === 'me' ? -16 : 16, c, lean }).then(() => p.classList.remove('soon'))); else if (!p && within(E[s])) flights.push(fly(it, a, mitte($('.said', E[s])?.getBoundingClientRect() ?? box, box), w, w * .5, { ms: 700, delay: Math.min(i, 16) * 90 + 200, up: 60, c, lean })); else c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm.matches ? 0 : 420, fill: 'both' }).finished.then(() => c.remove()); }
    await Promise.all(flights); for (const p of $$('.soon', stage)) p.classList.remove('soon');
  }
  const soon = el => { for (const p of $$('.pk.new', el)) p.classList.add('soon'); };
  // What stands in the middle once the piles are gone. moves: it has just happened.
  let ends = 0; const shorter = () => who.length > 10 ? 'them' : them(), upon = m => m ? m > 0 ? `You put ${exact(m)} on top` : `${They()} ${s1('put')} ${exact(-m)} on top` : '', codeOf = link => link ? `<div class="take"><button type="button" class="see" aria-label="Show the code large"></button><div><p>For ${esc(their())} phone</p><button type="button" class="soft copy">${icon2.link}<span>Copy the link</span></button></div></div>` : '';
  const coded = link => { end.dataset.link = link; end.classList.remove('dense'); return link && lazy(() => import('./swapcode.js'), true).then(m => { const b = $('.see', end); if (b && end.dataset.link === link) { b.innerHTML = m.drawn(link); b.style.setProperty('--n', b.firstChild.style.getPropertyValue('--n')); end.classList.toggle('dense', +b.style.getPropertyValue('--n') > 50); } }).catch(e => { console.warn(e); $('.see', end)?.remove(); $('.code', end)?.remove(); }); };
  const stand = moves => { end.classList.remove('flip'); end.hidden = false; end.scrollTop = 0; stage.classList.add('over'); fit(); const y = $('.yes', end)?.getBoundingClientRect(), o = moves && y && spot; end.classList.toggle('flip', !!o && y.top < o.bottom && y.bottom > o.top && y.left < o.right && y.right > o.left); spot = null; if (moves) { play(end, [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 420, fill: 'none' }); $('h2', end).focus({ preventScroll: true }); } };
  // A pending trade: what it's about, and how far it is. The large white button is always the next step: first it has to get to the other one, then the two meet.
  // “We traded” may not lie where “Set up this trade” was a moment ago (stand), and for that moment a second press of the finger isn't one.
  const what = (l, cash) => l.length ? `${l.length === 1 ? l[0].c.name : `${count(l.length)} cards`}${cash > 0 ? ` and ${exact(cash)}` : `, ${usd(l.reduce((a, x) => a + (x.c.price ?? 0), 0))}`}` : cash > 0 ? exact(cash) : '';
  // Where it stands is in the circles: a tick for what's done, white for what's next. Screen readers hear it.
  const step = () => pend.sent === false ? 1 : 2, steps = () => ['Set up', pend.side === 'made' ? `${They()} ${s1('get')} it` : 'You have it too', 'Meet and trade'].map((b, i) => { const past = !i || i === 1 && pend.sent; return `<li class="${past ? 'past' : i === step() ? 'now' : ''}"${i === step() ? ' aria-current="step"' : ''}><i aria-hidden="true">${past ? icon.tick : i + 1}</i><b>${esc(b)}${past ? '<span class="sr">, done</span>' : ''}</b></li>`; }).join('');
  // One card, or the first of a few, for each side. All of them stand in a window of their own, with their names.
  const lots = () => { const l = [['sam', 'You get'], ['me', 'You give']].filter(([s]) => T.on[s].length); return `<button type="button" class="lots" data-n="${l.length}" aria-label="All cards of this trade, large">${l.map(([s, w]) => { const k = T.on[s], few = k.slice(0, 3); return `<span class="lot" data-n="${few.length}">${l.length > 1 ? `<small>${w}</small>` : ''}<span class="fan">${few.map((it, i) => `<i data-k="${it.k ??= 'k' + ++seq}" style="--i:${i - (few.length - 1) / 2}">${pic(it.c)}</i>`).join('')}${k.length > 3 ? `<b>+${count(k.length - 3)}</b>` : ''}</span></span>`; }).join('')}</button>`; };
  async function waits(moves) {
    const me = ++ends, made = pend.side === 'made', link = made ? api.link(pend) : '', apart = [T.apart(usd), upon(T.money)].filter(Boolean).join('. ');
    brief.innerHTML = [['You get', what(T.on.sam, -T.money)], ['You give', what(T.on.me, T.money)]].filter(x => x[1]).map(([a, b]) => `<span>${a} ${esc(b)}</span>`).join('');
    end.innerHTML = `<h2 class="foil" tabindex="-1">${moves ? 'Trade set up' : 'Pending trade'}</h2><p class="apart">${esc(apart)}.</p>${lots()}<ol class="steps">${steps()}</ol><div class="main">${made ? `<button type="button" class="white send">${icon2.send}<span></span></button>` : ''}<button type="button" class="white yes">${icon.tick}<span>We traded</span></button></div>${codeOf(link)}<div class="two"><button type="button" class="soft off">It’s off</button><button type="button" class="soft change">Change it</button>${link ? '<button type="button" class="soft code">Show as a code</button>' : ''}</div>`; next(); pictures(end);
    if (wide()) await coded(link); else end.dataset.link = link; if (me !== ends || mode !== 'set') return; if (moves) ripe = performance.now() + 800; stand(moves);
  }
  function next(moves) {
    const b = $('.send', end), at = step(); if (b) { b.classList.toggle('next', at === 1); $('span', b).textContent = pend.sent ? 'Send it again' : pend.anew ? `Send the new one to ${them()}` : `Send it to ${them()}`; } $('.yes', end).classList.toggle('next', at === 2);
    if (moves) { $('.steps', end).innerHTML = steps(); play($('.steps li:nth-child(2) i', end), [{ transform: 'scale(.3)' }, { transform: 'scale(1.25)' }, { transform: 'none' }], { duration: 520, fill: 'none' }); }
  }
  const got = () => { if (mode !== 'set' || !pend) return; pend = { ...pend, sent: true }; next(true); };
  async function send() { if (mode === 'set' && pend && await api.send(pend)) got(); }
  // A card one was to give isn't in the collection: it may have gone in another trade, or it was never marked.
  function missing({ gone, few }) {
    ends++; const l = gone.map(api.name).filter(Boolean), one = gone.length === 1; end.dataset.link = ''; end.classList.remove('dense'); spot = null;
    end.innerHTML = `<h2 class="foil" tabindex="-1">One question</h2><p>${esc(few ? `You don’t have that many of ${l.length ? listed(l) : 'one card'} in your collection.` : `${l.length ? listed(l) : 'One of the cards'} ${one ? 'isn’t' : 'aren’t'} in your collection.`)} Did you trade ${one ? 'it' : 'them'} all the same?</p><button type="button" class="white sure">Yes, we traded</button><div class="two"><button type="button" class="soft change">Change the trade</button><button type="button" class="soft wait">Not yet</button></div>`; brief.innerHTML = '';
    ripe = performance.now() + 500; stand(true);
  }
  // The end stays: what's new, which sets grew, and for whoever made the trade a code and a link for the other phone.
  async function finish(r, moves) {
    const me = ++ends, grew = await Promise.race([Promise.resolve(r.grew ?? api.grew(r)).catch(() => []), wait(4000)]) ?? []; if (me !== ends || mode !== 'done') return; const l = r.change ?? [], by = f => l.filter(f).map(x => api.name(x[0])).filter(Boolean), spare = by(x => x[1] < 0 && x[4] > 0), gone = by(x => x[1] < 0 && !x[4]), un = l.length ? [...new Set((came.sam ?? []).map(it => it.c.id))].filter(id => !l.some(x => x[0] === id) && !(came.me ?? []).some(it => it.c.id === id)).map(api.name) : [], into = l.reduce((n, x) => n + Math.max(0, x[1]), 0), out = l.reduce((n, x) => n - Math.min(0, x[1]), 0);
    const lines = [r.again && 'This trade is in your collection already.', into + out > 0 && `${[into && `${count(into)} ${into === 1 ? 'card' : 'cards'} in`, out && `${count(out)} ${into ? '' : out === 1 ? 'card ' : 'cards '}out`].filter(Boolean).join(', ')}.${spare.length ? ` Out of your spares: ${listed(spare)}.` : ''}`, gone.length && `Not in your collection anymore: ${listed(gone)}.`, un.length && `You hadn’t marked ${listed(un)}, so nothing changed there.`].filter(Boolean), link = r.side === 'made' ? api.link(r) : '', room = wide() ? 5 : stage.clientHeight < 720 ? 2 : 3;
    end.innerHTML = `<h2 class="foil" tabindex="-1">Swapped</h2>${link ? `<button type="button" class="soft code">Code for ${esc(shorter())}</button>` : ''}${grew.length ? `<ul class="gain">${grew.slice(0, room).map(g => `<li><span>${esc(g.set)}</span><b>${count(g.was)} <span class="sr">to</span><i aria-hidden="true">→</i> ${count(g.now)} of ${count(g.of)}</b><s style="--a:${g.was / g.of};--b:${g.now / g.of}"></s></li>`).join('')}${grew.length > room ? '<li>And more sets</li>' : ''}</ul>` : ''}${(wide() ? lines : [lines.join(' ')]).filter(Boolean).map(t => `<p>${esc(t)}</p>`).join('')}${codeOf(link)}<div class="two">${r.old || r.again ? '' : '<button type="button" class="soft undo">Undo</button>'}<button type="button" class="white fresh">New trade</button></div>`;
    await coded(link); if (me !== ends || mode !== 'done') return; stand(moves); setTimeout(() => stage.classList.add('landed'), moves ? 80 : 0);
  }
  const icon2 = { send: I('M12 15V3.500M7.500 7.500L12 3l4.500 4.500M7 11H4.500v9.500h15V11H17'), link: I('M9.500 14.500l5-5M8 11l-2.500 2.500a3.900 3.900 0 0 0 5.500 5.500L13.500 16.500M10.500 7.500L13 5a3.900 3.900 0 0 1 5.500 5.500L16 13') };
  // The code as large as the window allows, for the other phone's camera.
  // trade: it's a pending one that somebody scans now, so afterwards it's with them (seen).
  function large(text, words, trade) {
    show.innerHTML = `<button type="button" class="x" aria-label="Close"></button><div class="sheet"><div class="qrbox"></div><p>${esc(words)}</p><div class="acts">${trade?.sent === false ? `<button type="button" class="white seen">${esc(They())} ${who ? 'has' : 'have'} it now</button>` : ''}<button type="button" class="${trade?.sent === false ? 'soft' : 'white'} copy">Copy the link</button>${navigator.share && !trade ? '<button type="button" class="soft send">Send it</button>' : ''}</div></div>`; show.classList.remove('list'); lazy(() => import('./swapcode.js'), true).then(m => { $('.qrbox', show).innerHTML = m.drawn(text); }).catch(() => { $('.qrbox', show).textContent = 'The code didn’t load. The link works too.'; }); api.enter(show);
    show.onclick = e => { if (e.target === show || e.target.closest('.x')) show.close(); const b = e.target.closest('.copy'); if (b) api.copy(b, text); if (e.target.closest('.seen')) { show.close(); api.sent(trade.id).then(got); } if (e.target.closest('.send')) navigator.share({ title: 'Pokémon cards to trade', url: text }).catch(() => {}); };
  }

  // Both sides of the trade with everything that tells one card from another.
  function every() {
    const side = (s, w) => T.on[s].length ? `<section><h2>${w}</h2><div class="heap" data-flat data-n="${Math.min(3, T.on[s].length)}">${T.on[s].map(it => face(it).replace('<button type="button"', '<div').replace(/ aria-label="[^"]*"/, '').replace(/ data-k="\w+"/, '').replace(/<\/button>$/, '</div>')).join('')}</div></section>` : '';
    show.innerHTML = `<button type="button" class="x" aria-label="Close"></button><div class="all">${side('sam', 'You get')}${side('me', 'You give')}</div>`; show.classList.add('list'); pictures(show); show.onclick = e => { if (e.target === show || e.target.closest('.x')) show.close(); }; api.enter(show); show.scrollTop = 0;
  }

  // ── what's on show ──
  function heads() {
    const done = still() || mode === 'offer', h = { me: done ? 'Your binder' : 'Your spares', sam: `${Their()} ${done ? 'binder' : 'spares'}` }; for (const s of SIDES) { const el = $('h2', E[s]); el.textContent = h[s]; el.classList.toggle('far', h[s].length > 14); $('.wishes', E[s]).setAttribute('aria-label', s === 'me' ? `Only cards on ${their()} wish list` : 'Only cards on your wish list'); $('.wishes b', E[s]).textContent = count(all[s].filter(x => x.wished).length); E[s].classList.toggle('paged', pages(s) > 1); $('.search input', E[s]).setAttribute('aria-label', `Find in ${s === 'me' ? 'your' : their()} spares`); }
    $('.tap', stage).textContent = loading ? '' : `${count(all.sam.length)} ${all.sam.length === 1 ? 'card' : 'cards'}`; finds.hidden = all.sam.length < 10; if (mode !== 'set') brief.innerHTML = '';
    const long = whose(who).length > 14, t = $('[data-tab=sam]', stage); t.textContent = who && !long ? `${Their()} binder` : 'Their binder'; t.setAttribute('aria-label', `${Their()} binder`); go.textContent = mode === 'offer' ? 'Add to my pending trades' : again ? 'Set it up again' : 'Set up this trade';
    const m = T.money, x = $('.sum', stage); x.hidden = mode !== 'offer' || !m; x.textContent = upon(m); $('.money', stage).hidden = mode === 'offer'; $('.or', stage).hidden = mode !== 'offer'; $('.hint', stage).textContent = `Nothing changes until you’ve traded in person${wide() || mode === 'offer' ? ' and said so here' : ''}.${mode === 'offer' ? ` ${who ? `${who} confirms` : 'They confirm'} for themselves.` : ''}`;
  }
  function tab(s) { stage.dataset.side = s; for (const b of $$('.tabs button', stage)) b.setAttribute('aria-pressed', b.dataset.tab === s); fit(); }
  const reset = () => { for (const s of SIDES) { find[s] = ''; only[s] = false; $('input', E[s]).value = ''; $('.wishes', E[s]).setAttribute('aria-pressed', false); } };
  // Both binders as large as fits.
  let last = ''; function fit(quiet) {
    const flatly = stage.classList.contains('flat'), slim = stage.classList.contains('slim'); stage.classList.toggle('slim', !wide()); stage.classList.toggle('flat', flat()); if (flatly !== flat()) quiet = false; if (slim === wide() && front) redo(); purse.placeholder = wide() ? '$0' : '$ on top'; for (const s of SIDES) { const d = $('.desk3', E[s]); if (!d.clientHeight) continue; const h = Math.floor(Math.min(d.clientHeight, d.clientWidth / .735)); const b = $('.bk', d); b.style.setProperty('--bh', `${h}px`); b.classList.toggle('tiny', h < 330); b.classList.toggle('least', h < 215); b.classList.toggle('small', h < 470); d.style.setProperty('--bh', `${h}px`); }
    if (!quiet && !still()) for (const s of SIDES) heap(s);
  }
  new ResizeObserver(() => { const now = `${stage.clientWidth}x${stage.clientHeight}`; if (now !== last) { last = now; fit(); } }).observe(stage);

  // The field grows with what's in it. Once someone is done with it, it reads like a price.
  const roomy = () => purse.style.setProperty('--n', purse.value.length), written = () => { purse.value = T.money > 0 ? exact(T.money) : ''; roomy(); };
  purse.addEventListener('change', written);

  // o: { mode, who, me, sam: [{ side, c, n, only, wear, wished, had }], on: { me, sam: [{ c, wear, only }], money }, record (done), pending (set), again (an agreed trade is being changed) }. held, to: how many of a card are promised, and to whom. same: only the cards may have changed, so everybody stays on their page.
  function view(o, same) {
    front = !!o.front; document.documentElement.classList.toggle('front', front); if (!same) search(false);
    const at = SIDES.map(s => same ? books[s].at : 0), first = loading; loading = !!o.loading; ends++; mode = o.mode; who = o.who; again = !!o.again; pend = o.pending ?? null; all = { me: o.me, sam: o.sam }; came = { me: null, sam: null }; if (!same) reset(); for (const s of SIDES) sort(s); T.clear(); T.money = o.on.money ?? 0; for (const s of SIDES) for (const x of o.on[s]) { const it = T.put(s, x.c, x.wear ?? ''); if (x.only) it.only = true; }
    if (panel.open) panel.close(); // its card may be another one now, or gone
    if (still()) { const [a, b] = mode === 'done' ? ['sam', 'me'] : ['me', 'sam']; came = { me: T.on[a].length ? [...T.on[a]] : null, sam: T.on[b].length ? [...T.on[b]] : null }; for (const l of Object.values(came)) for (const it of l ?? []) it.k ??= 'k' + ++seq; }
    stage.dataset.mode = mode; stage.classList.remove('over', 'landed', 'swapping'); stage.classList.toggle('loading', loading); end.hidden = true; air.innerHTML = ''; for (const h of $$('.heap', stage)) h.innerHTML = ''; heads(); if (document.activeElement !== purse) written();
    if (!same || first) tab(mode === 'done' ? came.me ? 'me' : 'sam' : mode === 'set' ? came.sam ? 'sam' : 'me' : o.side ?? 'sam'); else fit(); SIDES.forEach((s, i) => refill(s, still() && !same ? 1e6 : at[i])); sums(null, true); if (mode === 'done') return finish(o.record, false); if (mode === 'set') return waits(false);
  }
  // Blurred art behind each half: the most colorful one of somebody's first cards, small enough that it's nothing but color when it's drawn large.
  const art = {}, tiny = (i, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, w, h); return c; };
  // How bright it may be, so that white words can be read on it everywhere, also on a button of light glass (4.5 to 1): the brightest spot counts.
  const lit = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, line = v => (v = Math.min(1, Math.max(0, v))) > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; let most = .01; for (let k = 0; k < d.length; k += 4) { const [r, g, b] = [d[k] / 255, d[k + 1] / 255, d[k + 2] / 255], m = .213 * r + .715 * g + .072 * b; most = Math.max(most, .2126 * line(m + (r - m) * 1.3) + .7152 * line(m + (g - m) * 1.3) + .0722 * line(m + (b - m) * 1.3)); } return Math.min(.62, (.095 / most) ** (1 / 2.3)).toFixed(3); };
  async function paint(s, cards) {
    const l = cards.filter(c => c?.img).slice(0, 9), key = l.map(c => c.id).join(); if (art[s] === key) return; art[s] = key; let best = null, most = -1;
    for (const i of await Promise.all(l.map(c => picture(c.img)))) if (i) try { const c = tiny(tiny(i, 60, 84), 10, 14), d = c.getContext('2d').getImageData(0, 0, 10, 14).data; let n = 0; for (let k = 0; k < d.length; k += 4) { const a = Math.max(d[k], d[k + 1], d[k + 2]), b = Math.min(d[k], d[k + 1], d[k + 2]); n += (a - b) * (a / 255); } if (n > most) { most = n; best = c; } } catch {}
    if (art[s] !== key) return; if (best) stage.style.setProperty(`--lit-${s}`, lit(best)); stage.style.setProperty(`--art-${s}`, best ? `url(${tiny(tiny(best, 40, 56), 120, 168).toDataURL('image/jpeg', .8)})` : 'none'); $(`.art.${s}`, stage).classList.toggle('there', !!best);
  }

  stage.addEventListener('click', e => {
    const at = q => e.target.closest(q); if (busy) return; if (at('.onto')) return void reply(); if (at('.finds')) { const on = !E.sam.classList.contains('finding'); if (on) { search(true); $('.search input', E.sam).focus(); } else everything(); return; } if (at('.lots')) return every(); if (at('.send')) return void (performance.now() < ripe || send()); const s = at('.shelf')?.dataset.s; if (at('[data-tab]')) return tab(at('[data-tab]').dataset.tab); if (at('.turner')) return void books[s].step(+at('.turner').dataset.by);
    if (at('.code') || at('.see')) return large(end.dataset.link, `For ${their()} phone`, mode === 'set' ? pend : null); if (at('.copy')) return void api.copy($('span', at('.copy')), end.dataset.link); if (at('.yes')) return void traded(); if (at('.sure')) return void traded(true);
    if (at('.off,.change') && performance.now() < ripe) return; if (at('.off')) return void api.drop(pend.id); if (at('.change')) return void api.change(pend.id); if (at('.wait')) return void waits(false); if (at('.no')) return void api.no(); if (at('.own')) return void api.own(); if (at('.undo')) { at('.undo').disabled = true; return void api.undo(); } if (at('.fresh')) return void api.fresh(); if (still()) return;
    if (at('.wishes')) { only[s] = !only[s]; at('.wishes').setAttribute('aria-pressed', only[s]); sort(s); return refill(s); } if (at('button.pk[data-id]')) return void take(at('.pk')); if (at('.fits')) return takeAll(at('.pile').dataset.s); if (at('.heap [data-k]')) return open(at('.heap [data-k]').it); if (at('.go')) return void setUp(); if (at('.tell')) return void api.message(T, at('.tell'));
  });
  stage.addEventListener('input', e => {
    const s = e.target.closest('.shelf .search') && e.target.closest('.shelf').dataset.s; if (s) { find[s] = e.target.value.trim(); sort(s); return refill(s); }
    if (e.target === purse) { const v = parseFloat(purse.value.replace(/,(\d{1,2})$/, '.$1').replace(/[^\d.]/g, '')); T.money = v > 0 ? Math.min(RICH, Math.round(v * 100)) : 0; roomy(); sums(); api.changed(); }
  });
  // Arrow keys turn the page someone is on. The focus stays in the same place of the new page.
  stage.addEventListener('keydown', e => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key], shelf = by && !e.target.matches('input') && e.target.closest('.shelf'); if (!shelf || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); const i = $$('.pg>.g9>.pk', shelf).indexOf(e.target); books[shelf.dataset.s].step(by).then(() => { if (i >= 0 && !shelf.contains(document.activeElement)) { const l = $$('.pg>.g9>button.pk', shelf); (l[i] ?? l.at(-1))?.focus({ preventScroll: true }); } }); });
  // A picture that isn't anywhere: the card's name instead.
  document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && i.dataset.name && i.closest('#table,#held')) i.outerHTML = nopic(i.dataset.name); }, true);
  return { view, paint, large, traded, first, T, get front() { return front; }, get busy() { return busy; }, get mode() { return mode; } };
}
