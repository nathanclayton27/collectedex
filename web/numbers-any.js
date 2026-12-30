// Add cards from any set: type all that's printed in the corner, see every card that has this number, tap yours. The other way, one set and only the numbers, is in numbers.js, which loads this.
// Which cards have a number: data/numbers.json (numbers-find.js). Their pictures and versions: the files of their sets. Special prints of a card (stamped, deck exclusive, prize pack) are versions of it, and data/all.json says where they are; it's asked for only after a card was added.
import { copies, copiesOf, MANY, putCopies } from './copies.js';
import { addedFrom, find, order, shelve } from './numbers-find.js';
import { label, rank, titleOf } from './numbers.js';
import { address, large } from './pictures.js';

const DEL = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5.500h11.500v13H9L3 12zM12 9.500l5 5M17 9.500l-5 5"/></svg>', TICK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
const KEYS = ['1', '2', '3', 'del', '4', '5', '6', '/', '7', '8', '9', '0'], NAMED = { del: 'Delete', '/': 'Slash' };
// Where the number is: the right corner of an older card and the left one of a newer card, from the large pictures.
const CORNERS = [['old', 'https://assets.tcgdex.net/en/base/base1/52', 'The right corner of an older card: 52/102'], ['new', 'https://assets.tcgdex.net/en/sv/sv06.5/051', 'The left corner of a newer card: 051/064']];
const year = d => Math.floor(d / 100), OUT = 'cubic-bezier(.16,.9,.24,1)', BACK = 'cubic-bezier(.2,1.3,.4,1)';

// The versions of the cards with this number in one set, card by card: [[version, …], …], the ordinary one first.
export function cardsAt(cards, nos) {
  const by = new Map(); for (const c of cards) if (nos.has(String(c.no ?? ''))) by.has(c.grp) ? by.get(c.grp).push(c) : by.set(c.grp, [c]);
  return [...by.values()].map(l => l.sort((a, b) => rank(a) - rank(b)));
}
// Where the other prints of a card are, by the list of all cards: the addresses of their sets. id: one of its versions, set: where that is.
export function printedIn({ sets }, set, id) {
  const at = new Map(sets), safe = s => s.replace(/[^\w-]/g, ''), own = new RegExp(`(?:^|;)${safe(id)}\\|(\\d+)\\|`), n = (own.exec(at.get(set) ?? '') ?? sets.map(s => own.exec(s[1])).find(Boolean))?.[1]; if (!n) return [];
  const same = new RegExp(`(?:^|;)[^|;]+\\|${n}\\|`); return sets.filter(([s, row]) => s !== set && same.test(row)).map(s => s[0]);
}

// A card's special prints, wherever they are: stamped, deck exclusive, prize pack. own: its versions in its set's file. Prize packs come last.
export async function printsOf(file, set, own) {
  const ids = new Set(own.map(c => c.id)), more = [], l = await Promise.all(printedIn(await file('data/all.json'), set, own[0].id).map(async s => (await file(`data/sets/${s}.json`)).cards)); for (const c of l.flat()) if (c.grp === own[0].grp && !ids.has(c.id)) { ids.add(c.id); more.push(c); }
  return more.sort((a, b) => !!a.tags?.includes('prize') - !!b.tags?.includes('prize') || a.vo - b.vo || label(a).localeCompare(label(b)));
}

// box and api: as numbers() in numbers.js has them
export function any(box, { file, usd, esc, have, wish, changed }) {
  const host = box.querySelector('#any'), calm = matchMedia('(prefers-reduced-motion:reduce)'), touch = matchMedia('(pointer:coarse),(max-width:559px)');
  host.innerHTML = `<p class="n-pile" hidden><span></span><b></b></p>
   <div class="n-no"><input id="anyno" aria-label="The number on your card" placeholder="52/102" maxlength="16" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="done"><p class="n-typed" aria-hidden="true"><b></b><i></i><em>52/102</em></p><button type="button" class="n-abc" aria-pressed="false" aria-label="Type letters">ABC</button></div>
   <div class="n-found"></div>
   <div class="n-keys" role="group" aria-label="Number keys">${KEYS.map(k => `<button type="button" data-k="${k}"${NAMED[k] ? ` aria-label="${NAMED[k]}"` : ''}>${k === 'del' ? DEL : k}</button>`).join('')}</div>
   <p class="sr" role="status"></p>`;
  const $ = q => host.querySelector(q), field = $('#anyno'), found = $('.n-found'), pileOf = $('.n-pile'), abc = $('.n-abc'), status = $('.sr'), play = (el, frames, o) => { if (!calm.matches) return el.animate(frames, { easing: OUT, ...o }); };
  let by = null, sets = new Map(), codes = new Map(), typed = '', noSlash = false, turn = 0, key = '', hits = [], failed = false, coming = null; const got = []; // got: what was added since the page opened, the last one at the end

  // ── what there is to know ──
  const ready = () => coming ??= Promise.all([file('data/numbers.json'), file('data/shelves.json')]).then(([all, shelves]) => {
    for (const s of shelves.sets) { sets.set(s.slug, s); for (const c of (s.code ?? '').toUpperCase().split(' ')) if (c) (codes.get(c) ?? codes.set(c, new Set()).get(c)).add(s.slug); } by = shelve(all); failed = false;
  }).catch(e => { console.warn(e); coming = null; failed = true; }).finally(() => draw());

  // ── the number ── On a phone and a tablet the keys are on the screen and the field only shows what they typed, so no keyboard comes up. ABC makes it a field like any other.
  const keyed = () => touch.matches && abc.getAttribute('aria-pressed') !== 'true';
  function mode() { const on = keyed(); host.classList.toggle('keyed', on); host.classList.toggle('touch', touch.matches); field.readOnly = on; field.tabIndex = on ? -1 : 0; if (on) up(); }
  function letters(on) { abc.setAttribute('aria-pressed', on); abc.textContent = on ? '123' : 'ABC'; abc.setAttribute('aria-label', on ? 'Number keys' : 'Type letters'); mode(); if (on) field.focus({ preventScroll: true }); }
  let moved = false; const up = () => { moved = false; host.classList.remove('low'); }; // moved: a finger is on the cards. What still rolls after a tap on the number doesn't take the keys away again.
  function set(text, press) { typed = text.replace(/[^\w/!? -]/g, '').slice(0, 16); noSlash = false; if (field.value !== typed) field.value = typed; $('.n-typed b').textContent = typed; $('.n-no').classList.toggle('empty', !typed); if (press) up(); draw(); }
  function press(k) {
    const b = $(`.n-keys [data-k="${k}"]`); if (b && keyed()) play(b, [{ scale: .92, opacity: .7 }, { scale: 1, opacity: 1 }], { duration: 220 });
    set(k === 'del' ? typed.slice(0, -1) : k === '/' && (!typed || typed.includes('/')) ? typed : typed + k, true);
  }

  // ── between the field and the keys ── Where the number is, the cards that have it, or the one that was just added.
  // like: what's there already stays when it's the same.
  function show(like, html, said = '') { if (like === key) return false; key = like; found.innerHTML = html; found.className = `n-found is-${like.split(' ')[0]}`; found.scrollTop = 0; status.textContent = said; return true; }
  const line = (text, button = '') => `<div class="n-mid"><p>${text}</p>${button}</div>`;
  function draw() {
    const me = ++turn; hits = []; if (!typed) { got.length ? added() : start(); return; }
    if (!by) { show(failed ? 'failed' : 'wait', failed ? line('The numbers didn’t load.', '<button type="button" data-do="again">Try again</button>') : line('One moment…')); return; }
    const r = find(typed, by, codes), l = noSlash ? r.bare : r.hits;
    if (l.length) { const list = order(l, s => sets.get(s)?.d); if (r.more && !noSlash) setTimeout(() => { if (me === turn) offer(list, me); }, 220); else offer(list, me); return; } // more may come: 3/17 is also on the way to 3/172
    if (!r.more) { show(`none ${typed}`, line(`No card has ${esc(typed.toUpperCase())}.`, '<button type="button" data-do="search">Search by name</button>'), `No card has ${typed}.`); return; }
    show(typed.includes('/') ? 'after' : `slash ${r.bare.length > 0}`, line(typed.includes('/') ? 'And the number after the slash' : 'Now the slash and the number after it', r.bare.length ? '<button type="button" data-do="bare">No slash on the card</button>' : ''));
  }
  const bring = box.querySelector('.list'); // on Profile: the way to a list from another app
  const start = () => show('start', `<p>The number is in a bottom corner</p><div class="n-corners">${CORNERS.map(([k, src, alt]) => `<span class="${k}"><img crossorigin="anonymous" src="${large(src)}" alt="${alt}" draggable="false"></span>`).join('')}</div>${bring ? `<a class="n-list" href="#bring">${bring.textContent}</a>` : ''}`);
  // The cards with this number. Their places are there at once, with set and year; name and picture come with the set's file.
  function offer(list, me) {
    const at = `hits ${list.map(e => `${e.set} ${e.no}`).join()}`; if (at === key) { hits = shown; return; } const my = ++offers; hits = shown = list.map(e => ({ e, set: e.set })); seen.clear();
    show(at, `<p></p><div class="n-hits"></div>`); lay(true);
    for (const slug of new Set(list.map(e => e.set))) file(`data/sets/${slug}.json`).then(({ cards }) => {
      if (my !== offers || key !== at) return; const mine = shown.filter(h => h.set === slug), first = shown.indexOf(mine[0]), l = cardsAt(cards, new Set(mine.map(h => h.e.no))).filter(g => !seen.has(g[0].grp)); for (const g of l) seen.add(g[0].grp);
      shown.splice(first, mine.length, ...l.map((own, i) => ({ e: mine[i]?.e ?? mine[0].e, set: slug, own, el: mine[i]?.el }))); for (const h of mine.slice(l.length)) h.el?.remove(); hits = shown; lay();
    }).catch(e => { console.warn(e); if (my !== offers || key !== at) return; key = ''; show('failed', line('The cards didn’t load.', '<button type="button" data-do="again">Try again</button>')); });
  }
  let shown = [], offers = 0; const seen = new Set();
  function lay(fresh) {
    const room = $('.n-hits'), n = shown.length; if (!room) return; room.className = `n-hits ${n > 4 ? 'many' : `n${n}`}`; $('.n-found>p').textContent = n > 4 ? `${n} cards have this number. Tap yours.` : 'Tap your card';
    shown.forEach((h, i) => {
      const { own, e } = h, c = own?.find(c => c.img) ?? own?.[0], el = h.el ??= Object.assign(document.createElement('button'), { type: 'button' }), title = own && titleOf(own[0]), s = own ? own[0].set : sets.get(e.set)?.name ?? '', d = own?.[0].d ?? sets.get(e.set)?.d;
      if (room.children[i] !== el) room.insertBefore(el, room.children[i] ?? null); el.dataset.i = i; el.disabled = !own; const text = `<b>${own ? esc(title) : '&nbsp;'}</b><small>${esc(s)}</small><small>${d ? year(d) : ''}</small>`;
      if (h.drawn !== text) { h.drawn = text; el.innerHTML = `<span class="n-pic">${c?.img ? `<img crossorigin="anonymous" src="${esc(address(c.img))}" alt="" draggable="false">` : own ? `<b>${esc(title)}</b>` : ''}</span><span class="n-tx">${text}</span>`; const img = el.querySelector('img'); if (img) img.onerror = () => { img.replaceWith(Object.assign(document.createElement('b'), { textContent: title })); }; }
      if (own) { const mine = own.some(have.has); el.classList.toggle('got', mine); el.setAttribute('aria-label', `Add ${title}, ${s}, ${year(d)}${mine ? '. You have it' : ''}`); }
      if (fresh) play(el, [{ opacity: 0, transform: 'translateY(22px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: Math.min(i, 8) * 45, fill: 'backwards' });
    });
    if (shown.every(h => h.own)) status.textContent = `${n === 1 ? 'One card' : `${n} cards`}: ${shown.map(h => `${titleOf(h.own[0])}, ${h.own[0].set}`).join('; ')}`;
  }

  // ── into the collection ── As it is with numbers.js: marked with today's date, off the wish list, and one more copy if it's there already. What was before is kept for Undo.
  function give(c) { have.list(); wish.list(); const o = { ...copies() }, was = copiesOf(c), wished = !was && wish.has(c); if (was) putCopies({ ...o, [c.id]: Math.min(MANY, was + 1) }); else have.markAll([c], true); if (wished) wish.markAll([c], false); return { was, wished }; }
  function take(c, { was, wished }) { have.list(); if (was) { const o = { ...copies() }; if (was > 1) o[c.id] = was; else delete o[c.id]; putCopies(o); } else have.markAll([c], false); if (wished) wish.markAll([c], true); }
  function pick(i) {
    const h = hits[i]; if (!h?.own) return; const c = h.own[0], pic = h.el.querySelector('img'), from = pic?.getBoundingClientRect(), focused = document.activeElement === h.el, x = { set: h.set, own: h.own, more: [], c, was: give(c) }; got.push(x); addedFrom(h.set);
    set('', true); changed(); if (!fly(pic, from)) pile(); if (focused || !keyed()) (keyed() ? $('.n-added') : field)?.focus({ preventScroll: true }); prints(x);
  }
  // Its picture goes up to the others. A copy of it flies: the field is ready for the next number meanwhile.
  function fly(pic, r) {
    if (!pic || calm.matches) return false; pileOf.hidden = false; const a = host.getBoundingClientRect(), q = pileOf.getBoundingClientRect(), f = pic.cloneNode(); f.className = 'n-fly'; f.style.cssText = `left:${r.left - a.left}px;top:${r.top - a.top}px;width:${r.width}px;height:${r.height}px`; host.append(f); const x = q.left + 20 - r.left - r.width / 2, y = q.top + q.height / 2 - r.top - r.height / 2;
    f.animate([{ transform: 'none' }, { transform: `translate(${x * .3}px,${y * .5 - 30}px) scale(1.06) rotate(-5deg)`, offset: .35 }, { transform: `translate(${x}px,${y}px) scale(${28 / r.width}) rotate(6deg)`, opacity: .9 }], { duration: 560, easing: 'cubic-bezier(.5,0,.3,1)' }).finished.finally(() => { f.remove(); pile(true); }); return true;
  }
  function pile(more) {
    pileOf.hidden = !got.length; const l = got.slice(-3).map(x => pictureOf(x)).filter(Boolean); $('.n-pile span').innerHTML = l.map(src => `<img crossorigin="anonymous" src="${esc(src)}" alt="">`).join(''); const sum = got.reduce((a, x) => a + (x.c.price ?? 0), 0);
    $('.n-pile b').textContent = got.length ? `${got.length}${sum ? ` · ${usd(sum)}` : ''}` : ''; pileOf.setAttribute('aria-label', `${got.length} added${sum ? `, ${usd(sum)}` : ''}`); if (more) play(pileOf, [{ scale: 1 }, { scale: 1.16 }, { scale: 1 }], { duration: 380, easing: BACK });
  }
  const pictureOf = x => { const img = x.c.img ?? x.own.find(c => c.img)?.img; return img && address(img); };
  const versions = x => [...x.own, ...x.more].map((c, i) => `<button type="button" data-v="${i}" aria-pressed="${c === x.c}"><span>${esc(label(c))}</span>${c.price == null ? '' : `<small>${usd(c.price)}</small>`}</button>`).join('');
  function added() {
    const x = got.at(-1), n = x.was.was + 1, src = pictureOf(x), title = titleOf(x.c);
    const html = `<div class="n-added" tabindex="-1"><span class="n-pic">${src ? `<img crossorigin="anonymous" src="${esc(src)}" alt="" draggable="false">` : `<b>${esc(title)}</b>`}</span><div><p class="n-ok">${TICK}<span>${n > 1 ? `You have ${n} now` : 'Added'}</span><button type="button" data-do="undo">Undo</button></p><h3>${esc(title)}</h3><small>${esc(x.own[0].set)} · ${esc(x.c.no)}</small>${have.kept() ? '' : '<p class="n-kept">This browser isn’t saving your cards. They’ll be gone when you close this page.</p>'}<div class="n-vers" role="group" aria-label="Version"></div></div></div>`;
    if (show(`added ${got.length} ${x.c.grp} ${x.c.id} ${n}`, html, `${title}, ${x.own[0].set}, added.`)) { put(x); play(found.firstChild, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); }
  }
  const put = x => { const l = $('.n-vers'); if (!l || got.at(-1) !== x) return; l.hidden = x.own.length + x.more.length < 2; const html = versions(x); if (l.innerHTML !== html) l.innerHTML = html; };
  // The card's special prints, behind its other versions. They come later than those, and nothing moves for them.
  async function prints(x) {
    try {
      x.more = await printsOf(file, x.set, x.own); if (!x.more.length) return; const l2 = $('.n-vers'), top = l2?.scrollTop; put(x); if (l2) l2.scrollTop = top;
    } catch (e) { console.warn(e); }
  }
  function version(i) {
    const x = got.at(-1), c = [...x.own, ...x.more][i]; if (!c || c === x.c) return; take(x.c, x.was); x.c = c; x.was = give(c); pile(); changed(); const n = x.was.was + 1; key = `added ${got.length} ${c.grp} ${c.id} ${n}`; // the same panel, only the version is another one
    for (const b of $('.n-vers').children) b.setAttribute('aria-pressed', b.dataset.v === String(i)); $('.n-ok span').textContent = n > 1 ? `You have ${n} now` : 'Added'; const img = $('.n-added img'), src = pictureOf(x); if (img && src && !img.src.startsWith(src)) img.src = src; status.textContent = `${label(c)}.`;
  }
  function undo() { const x = got.pop(); if (!x) return; take(x.c, x.was); pile(); changed(); key = ''; draw(); status.textContent = `${titleOf(x.c)} taken out.`; (keyed() ? $('[data-do=undo]') : field)?.focus({ preventScroll: true }); }

  // ── fingers, mouse and keys ──
  // A key counts when a finger comes down on it: with two quick thumbs there's no click for every tap. The click that follows is the same tap.
  const pressed = new Set(); host.addEventListener('pointerdown', e => { if (e.button) return; const b = e.target.closest('.n-keys button'); if (b) { pressed.add(b); press(b.dataset.k); } else if (e.target.closest('.n-no')) up(); });
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) { if (e.target.closest('.n-no')) up(); return; } const d = b.dataset;
    if (d.k) { if (!pressed.delete(b) || !e.detail) press(d.k); } else if (d.i) pick(+d.i); else if (d.v) version(+d.v); else if (b === abc) letters(abc.getAttribute('aria-pressed') !== 'true'); else if (d.do === 'undo') undo(); else if (d.do === 'bare') { noSlash = true; draw(); } else if (d.do === 'again') { key = ''; failed = false; ready(); draw(); }
    else if (d.do === 'search') document.querySelector('.places [data-place=search]')?.click();
  });
  field.addEventListener('input', () => set(field.value)); // The keys come back when the phone's keyboard goes, but not under a finger that's on a card.
  let finger = false; for (const [on, down] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) addEventListener(on, () => { finger = down; }, { capture: true, passive: true });
  field.addEventListener('blur', function gone() { if (touch.matches && abc.getAttribute('aria-pressed') === 'true') setTimeout(() => { if (document.activeElement === field) return; if (finger) gone(); else letters(false); }, 150); });
  // Many cards need the room of the keys on a phone: they go when someone moves the cards, and come back with a tap on the number.
  for (const on of ['pointerdown', 'wheel']) found.addEventListener(on, () => { moved = true; }, { passive: true });
  found.addEventListener('scroll', () => { if (moved && keyed() && found.scrollTop > 6 && $('.n-hits') && (shown.length > 4 || shown.length > 2 && found.clientHeight < 200) && !box.closest('dialog')) host.classList.add('low'); }, { passive: true });
  // A real keyboard types without a tap into the field, wherever one is on this screen. Enter takes the card when it's the only one; of several one has to be chosen.
  document.addEventListener('keydown', e => {
    if (!host.getClientRects().length || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return; const t = e.target, own = t === field, quick = box.closest('dialog'); if (!own && t.matches?.('input,select,textarea,[contenteditable]') || quick && t !== document.body && !quick.contains(t) || document.querySelector('dialog[open]:not(#quick)')) return;
    const row = [...host.querySelectorAll('.n-hits button')], at = row.indexOf(t), go = b => { e.preventDefault(); e.stopPropagation(); b?.focus(); };
    if (row.length && (e.key === 'ArrowDown' || e.key === 'ArrowRight' && at >= 0)) return go(row[at + 1] ?? row[at]); if (at >= 0 && (e.key === 'ArrowUp' || e.key === 'ArrowLeft')) return go(row[at - 1] ?? (keyed() ? row[0] : field));
    if (e.key === 'Enter' && !t.closest?.('button,a,summary')) { e.preventDefault(); if (hits.length === 1 && row.length === 1) pick(0); return; }
    if (own && !field.readOnly) return; const k = e.key === 'Backspace' ? 'del' : e.key; if (k !== 'del' && !/^[\w/!?]$/.test(k)) return; e.preventDefault(); e.stopPropagation(); if (keyed()) press(k); else { set(k === 'del' ? typed.slice(0, -1) : typed + k); field.focus({ preventScroll: true }); }
  }, true);
  touch.addEventListener('change', mode); mode(); set('');
  // draw: cards were marked somewhere else on the page. focus: where the next number goes.
  return { open: ready, clear() { set(''); }, draw() { if ($('.n-hits')) lay(); }, focus() { if (!keyed()) field.focus({ preventScroll: true }); } };
}
