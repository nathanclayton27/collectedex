// "Nine pockets": an empty binder page, a rule for each row and each column, twelve cards. The player names the cards. What fits and why not is in pockets-rules.js, this is the screen.
// puzzle: { level, par, rows, cols }. The list of all cards comes with the build (build/games-pockets.js), so it can be searched and checked without asking anyone.
import { $, $$, count, esc, play } from '../app/base.js';
import { getJson } from '../pages.js';
import { address, large } from '../pictures.js';
import { goal, isAll, meets, more, need, open, points, pool, read, readMoves, SHOWN, test, words } from './pockets-rules.js';
import { finder, flat, HAND, LAST, packed, signOf, signsOf, stateOf, sumOf } from './pockets-state.js';

const OWN = 2, FULL = 100, NAMES = ['', 'Easy', 'Fair', 'Tricky', 'Hard', 'Very hard'], EMPTY = () => Array(9).fill(null), VERSIONS = ['-n', '-h', '-u', '-uh', '-1', '-1h', '-r', '']; // as in build/games-pockets.js
export const score = p => `${p} of ${FULL}`;
export const how = `<p>Every row and every column has a rule. Put a card in each pocket that fits both.</p>
  <p>You have twelve cards. One that doesn’t fit is gone. Every set and every Pokémon only once on the page.</p>
  <p>The number in a pocket is how many cards still fit there.</p>
  <p>A card gets 1 to 10 points. The fewer people would think of it, the more. A card you own gets 2 more, on top.</p>
  <p>Once the page is full, the cards you have left are for one last card, for ${LAST} points.</p>
  <p>Par is what someone gets who’s been collecting since 2016. Tap a rule to see what it means, on a card that isn’t one of the answers.</p>`;
const some = (n, one) => `${count(n)} ${one}${n === 1 ? '' : 's'}`;

// The address of a card's picture: the part it shares with others, and its number.
const pictureOf = (o, i) => { const p = o.pic[i]; if (!p) return null; const [k, own] = p.split(' '), [a, b] = o.pics[parseInt(k, 36)].split('|'); return `${a}${own ?? o.no[i].split('/')[0]}${b}`; };

const icon = { find: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linecap="round" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500 20.500 20.500"/></svg>', heart: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 20.500S3.500 15.300 3.500 9.300A4.600 4.600 0 0 1 12 6.900a4.600 4.600 0 0 1 8.500 2.400c0 6-8.500 11.200-8.500 11.200z"/></svg>' };
const coarse = matchMedia('(pointer:coarse)'), small = matchMedia('(max-width:699px)'), middle = r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

export function start(root, env) {
  const P = { rows: env.puzzle.rows, cols: env.puzzle.cols }, par = env.puzzle.par, name = NAMES[env.puzzle.level], calm = env.calm; let O, D, look, s, own = new Set(), view = 'rest', spot = -1, held = null, q = '', only = false, shown = 0, hits = [], note = null, side = '', gone = false, foils = [], ended = false;
  const at = () => s.at, left = () => HAND - s.used, full = () => s.at.every(Boolean), yours = c => own.has(c), bonus = () => OWN * [...s.at, s.last].filter(c => c && yours(c)).length, keep = () => env.keep(packed(s), s.done || s.last || !left() ? result() : undefined), moves = [...P.rows, ...P.cols].some(r => r[0] === 'atk' || r[0] === 'all-move');
  const rule = r => esc(words(r)), rules = [...P.rows, ...P.cols], ruleOf = l => rules[l], here = i => `Row ${Math.floor(i / 3) + 1}, column ${i % 3 + 1}`;

  root.innerHTML = `<div class="np-top"><p class="np-hand"><span aria-hidden="true">${'<i></i>'.repeat(HAND)}</span><b></b></p><p class="np-sum"><b>0</b> <span>points</span><i>Par ${par}</i></p></div>
    <section class="np-page" aria-label="The page">${[0, 1, 2].map(j => `<button type="button" class="np-rule np-col" data-r="${3 + j}" style="--j:${j}"></button>`).join('')}${[0, 1, 2].map(r => `<button type="button" class="np-rule np-row" data-r="${r}" style="--r:${r}"></button>${[0, 1, 2].map(j => `<button type="button" class="np-pocket waits" data-i="${r * 3 + j}" style="--r:${r};--j:${j}" aria-label="${here(r * 3 + j)}"></button>`).join('')}`).join('')}</section>
    <div class="np-bar"><p class="np-say" role="status"></p><button type="button" class="soft" data-do="" hidden></button></div><section class="np-side" aria-label="Cards"></section>`;
  const bar = document.querySelector('body > header'), page = $('.np-page', root), panel = $('.np-side', root), say = $('.np-say', root), act = $('.np-bar button', root), pocket = i => $(`[data-i="${i}"]`, page), label = l => $(`[data-r="${l}"]`, page);
  for (let l = 0; l < 6; l++) { const el = label(l); el.innerHTML = `<span>${rule(ruleOf(l))}</span>`; el.classList.toggle('all', isAll(ruleOf(l))); } for (let i = 3; i < 9; i++) pocket(i).classList.toggle('tied', isAll(P.cols[i % 3])); root.dataset.view = 'rest';

  // ── small pieces ──
  const cardOf = c => c.shop ??= { id: `${c.id}${VERSIONS[+O.first[c.i]]}`, name: c.n, no: c.no, set: c.set, img: address(pictureOf(O, c.i)), big: large(pictureOf(O, c.i)) };
  const face = (c, size) => { const el = document.createElement('span'); el.className = `np-face${yours(c) ? ' own' : ''}`; el.append(env.picture(cardOf(c), size)); return el; }, slot = (c, size = 'small') => `<s data-face="${c.i}" data-size="${size}"></s>`; // slot: where fill() puts the picture
  const fill = el => { for (const x of $$('s[data-face]', el)) x.replaceWith(face(D.all[+x.dataset.face], x.dataset.size)); };
  const chip = (r, on) => `<li class="${on === undefined ? '' : on ? 'yes' : 'no'}"><button type="button" data-r="${rules.indexOf(r)}">${rule(r)}</button></li>`, tell = (html, d, text) => { say.innerHTML = html; act.hidden = !d; act.dataset.do = d ?? ''; act.textContent = text ?? ''; };
  const still = () => s.done ? tell('Tap a pocket to see what else fits.', 'end', 'Your result') : full() ? tell(`${some(left(), 'card')} left`, 'full', 'The last card') : tell('Tap a pocket.', ...(s.used ? ['stop', 'Give up'] : []));
  // Up from the old number to the new one.
  function run(el, to, word = v => count(Math.round(v))) { const from = el.now ?? to, t0 = performance.now(), id = el.turn = (el.turn ?? 0) + 1, f = t => { if (el.turn !== id || gone) return; const k = calm ? 1 : Math.min(1, Math.max(0, (t - t0) / 460)), v = from + (to - from) * (1 - (1 - k) ** 3); el.now = v; el.textContent = word(v); if (k < 1) requestAnimationFrame(f); }; f(t0); }

  // ── the page ──
  function top() { const n = left(), b = bonus(), sum = sumOf(s); $$('.np-hand i', root).forEach((e, i) => e.classList.toggle('gone', i < HAND - n)); $('.np-hand b', root).textContent = s.done ? name : `${n} ${n === 1 ? 'card' : 'cards'} left`; root.classList.toggle('done', s.done); run($('.np-sum b', root), sum); $('.np-sum span', root).textContent = b ? `+ ${b} points` : sum === 1 ? 'point' : 'points'; }
  function dress(i, from) {
    const el = pocket(i), c = s.at[i]; el.classList.toggle('full', !!c); el.classList.remove('dead', 'waits'); if (!c) { if (!$('.np-n', el)) el.innerHTML = '<span class="np-n"><b></b><small></small></span>'; return; }
    el.replaceChildren(face(c, 'large')); el.insertAdjacentHTML('beforeend', `<em class="np-pt">${s.pt[i]}</em>`); el.setAttribute('aria-label', `${here(i)}: ${c.n}, ${c.set}, ${some(s.pt[i], 'point')}`); el.n = null; if (yours(c) || s.done) shine(i); if (!from) return;
    // From where it was chosen into its pocket, with a turn on the way.
    const f = $('.np-face', el), r = el.getBoundingClientRect(), a = middle(from), b = middle(r), k = from.width / r.width; el.classList.add('lands'); play(f, [{ transform: `translate(${a.x - b.x}px,${a.y - b.y}px) scale(${k}) rotate(0)`, offset: 0 }, { transform: `translate(${(a.x - b.x) * .4}px,${(a.y - b.y) * .4 - 40}px) scale(${k + (1.18 - k) * .7}) rotate(${a.x < b.x ? 7 : -7}deg)`, offset: .55 }, { transform: 'none', offset: 1 }], { duration: 620, fill: 'none', easing: 'cubic-bezier(.3,.1,.2,1)' }).finished.then(() => el.classList.remove('lands'), () => {});
    play($('.np-pt', el), [{ scale: 0 }, { scale: 1.35 }, { scale: 1 }], { duration: 420, delay: 560, fill: 'backwards' });
  }
  // Cards someone owns lie there in their own foil, and all nine once the page is done.
  function shine(i) {
    const c = s.at[i], el = $('.np-face', pocket(i)), id = env.version(c); if (!el || el.lit) return; el.lit = true;
    env.cards([id]).then(([x]) => { if (gone || !x || !el.isConnected || x.area?.kind === 'none') return; foils.push(env.foil(el, x)); }).catch(() => {});
  }
  // How many cards still fit each empty pocket, one pocket after the other, so nothing has to wait.
  let turn = 0; function counts() {
    const id = ++turn, todo = EMPTY().map((_, i) => i).filter(i => !s.at[i]), next = () => {
      if (id !== turn || gone || !todo.length) return; const i = todo.shift(), n = open(P, D, at(), i).length, el = pocket(i), b = $('.np-n b', el), w = need(P, D, at(), i);
      if (b) { const was = el.n; el.n = n; if (was == null || !n || !was) { b.now = n; b.turn = (b.turn ?? 0) + 1; b.textContent = n ? count(n) : 'Nothing'; } else if (was !== n) run(b, n); if (was != null && was !== n) play($('.np-n', el), [{ scale: 1 }, { scale: 1.22 }, { scale: 1 }], { duration: 480, fill: 'none' }); $('small', el).textContent = !n ? 'fits any more' : w || (n === 1 ? 'card' : 'cards'); el.classList.toggle('dead', !n); el.setAttribute('aria-label', `${here(i)}, empty, ${n ? `${some(n, 'card')} would fit` : 'nothing fits any more'}${w ? `, ${w}` : ''}`); }
      setTimeout(next, 0); }; next();
  }

  // ── the side ── On a phone it comes up from below, over everything.
  const facts = c => [['Year', c.y], ['HP', c.h], ['Stage', ['Basic', 'Stage 1', 'Stage 2'][c.k]], ['Artist', c.a && esc(c.a)], ['Attacks', D.moves && c.m?.length ? esc([...new Set(c.m.map(x => D.moves[x]))].join(', ')) : '']].filter(x => x[1]).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  const wants = () => view === 'last' ? goal(P, D, at()).rules.map(r => chip(r)).join('') : [Math.floor(spot / 3), 3 + spot % 3].map(l => chip(ruleOf(l))).join('') + (s.at[spot] || s.done ? '' : (w => w ? `<li class="need">${esc(w)}</li>` : '')(need(P, D, at(), spot)));
  const listed = (title, l) => l.length ? `<div class="np-list"><h3>${title}</h3><ul>${l.map(w => `<li>${slot(w.c)}<p><b>${esc(w.c.n)}</b> ${esc(w.why)}</p></li>`).join('')}</ul></div>` : '', wrongs = () => listed('Didn’t Fit', s.wrong), back = '<button type="button" class="x" data-do="back" aria-label="Back to the page"></button>';
  const VIEWS = {
    rest: () => `<div class="np-rest"><h2>${s.done ? 'Tap a Pocket to See What Else Fits' : 'Tap a Pocket'}</h2>${s.done ? '' : `<div class="np-fan" aria-hidden="true">${Array.from({ length: left() }, (_, i) => `<i style="--k:${i - (left() - 1) / 2}"></i>`).join('')}</div>`}${wrongs()}${s.used && !s.done ? '<button type="button" class="soft" data-do="stop">Give Up</button>' : ''}</div>`,
    find: () => `<div class="np-find"><header>${back}<ul class="np-want">${wants()}</ul></header><div class="np-ask"><label>${icon.find}<input type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Name, set or number" aria-label="Name, set or number"></label>${own.size ? `<button type="button" class="soft np-only" data-do="only" aria-pressed="${only}">${icon.heart}Mine</button>` : ''}</div><div class="np-note" role="status"></div><div class="np-hits"></div><footer class="np-put" hidden></footer></div>`,
    full: () => { const g = goal(P, D, at()); return `<div class="np-rest">${small.matches ? back : ''}<h2>One last card: it has to fit ${g.need} of these ${g.rules.length}</h2><ul class="np-want list">${g.rules.map(r => chip(r)).join('')}</ul><div class="np-acts"><button type="button" class="big" data-do="last">Look for it, for ${LAST} points</button><button type="button" class="soft" data-do="stop">I’m Done</button></div></div>`; },
    card: () => { const c = s.at[spot]; return `<div class="np-card"><header>${back}<ul class="np-want">${wants()}</ul></header>${c ? `<div class="np-one">${slot(c, 'large')}<div><h2>${esc(c.n)}</h2><p>${esc(c.set)} ${esc(c.no)}</p><dl>${facts(c)}</dl><p class="np-worth"><b>${some(s.pt[spot], 'point')}</b>${yours(c) ? ` + ${OWN}` : ''}</p>${s.done ? '' : '<button type="button" class="soft" data-do="swap">Use Another Card</button>'}</div></div>` : ''}${s.done ? others() : ''}</div>`; },
    end: () => `<div class="np-end">${small.matches ? back : ''}<p class="np-big"><b>${sumOf(s)}</b> of ${FULL}</p><dl><div><dt>Par</dt><dd>${par}</dd></div><div><dt>Pockets</dt><dd>${s.at.filter(Boolean).length} of 9</dd></div>${bonus() ? `<div><dt>For Your Own Cards</dt><dd>+ ${bonus()}</dd></div>` : ''}${s.last ? `<div><dt>Last Card</dt><dd>${esc(s.last.n)}, ${esc(s.last.set)}</dd></div>` : ''}</dl><p class="np-signs" aria-hidden="true">${EMPTY().map((_, i) => `<i class="s${signOf(s, i)}" style="--i:${i}"></i>`).join('')}</p><div class="np-into"></div>${wrongs()}</div>`,
  };
  // After the page: other cards for this pocket, with the player's other eight still in place.
  function others() {
    const c0 = s.at[spot], now = open(P, D, at().map((x, i) => i === spot ? null : x), spot), l = (now.length ? now : pool(P, D, spot)).filter(c => c !== c0).sort((a, b) => a.v - b.v), seen = new Set(), pick = (l, n) => { const o = []; for (const c of l) { const id = c.sp[0] ?? c.n; if (seen.has(id)) continue; seen.add(id); o.push(c); if (o.length === n) break; } return o; };
    const few = pick(l, 6), many = pick([...l].reverse(), 6), free = now.length && l.length < 6 && isAll(P.cols[spot % 3]) ? pick(pool(P, D, spot).filter(c => c !== c0 && !l.includes(c)).sort((a, b) => a.v - b.v), 6) : [];
    const row = (t, l) => l.length ? `<h3>${t}</h3><div class="np-lots">${l.map(c => `<figure>${slot(c)}<figcaption><b>${esc(c.n)}</b>${esc(c.set)} ${esc(c.no)}<i>${some(points(P, D, spot, c), 'point')}</i></figcaption></figure>`).join('')}</div>` : '', fit = (n, w) => `${some(n, w)} fit${n === 1 ? 's' : ''}`;
    return `<div class="np-others"><h2>${c0 ? l.length ? fit(l.length, 'other card') : 'No other card fits' : now.length ? `${fit(now.length, 'card')} next to your others` : `${some(l.length, 'card')} fit, but not next to your others`}</h2>${row('Least Known', few)}${row('Best Known', many)}${row('In an Empty Column', free)}</div>`;
  }

  function show() {
    const looks = view === 'find' || view === 'last'; if (view !== side || !looks) { panel.innerHTML = view === 'last' ? VIEWS.find() : VIEWS[view](); fill(panel); } side = view; root.dataset.view = view; for (let i = 0; i < 9; i++) pocket(i).classList.toggle('here', i === spot);
    const over = small.matches && view !== 'rest'; panel.toggleAttribute('inert', small.matches && !over); for (const e of [page, $('.np-bar', root)]) e.toggleAttribute('inert', over); for (const e of [bar, $('.np-top', root)]) e?.toggleAttribute('inert', over && view !== 'full'); // “full” only covers the lower part
    if (looks) { $('input', panel).value = q; $('.np-want', panel).innerHTML = wants(); search(); foot(); remark(); } if (view === 'end') finishIn();
  }
  // On a phone what comes up has an entry in the browser's history, so Back closes it. deep: how many steps the frame's X has to go back (frame.js).
  const inside = () => typeof history.state?.pocket === 'string';
  function go(v, i = -1, told) { view = v; spot = i; held = null; note = null; side = ''; if (small.matches && !told) { const h = history.state ?? {}, here = `${v}:${i}`; if (v !== 'rest') { if (inside()) history.replaceState({ ...h, pocket: here }, ''); else history.pushState({ ...h, deep: (h.deep ?? 0) + 1, pocket: here }, ''); } else if (inside()) history.back(); } show(); if (v === 'find' || v === 'last') $('input', panel).focus({ preventScroll: true }); else if (small.matches && v !== 'rest') $('.x', panel)?.focus({ preventScroll: true }); }
  const calmly = () => small.matches ? 'rest' : s.done ? 'end' : full() ? 'full' : 'rest', home = told => { const i = spot; q = ''; only = false; go(calmly(), -1, told); still(); if (i >= 0) pocket(i).focus({ preventScroll: true }); };
  const valid = p => { const [v, i] = p.split(':'), n = +i; return v === 'find' && !s.done && n >= 0 && n < 9 && !(s.at[n] && !left()) || v === 'card' && n >= 0 && n < 9 && (s.done || s.at[n]) || v === 'end' && s.done || (v === 'full' || v === 'last') && full() && !s.done ? [v, n] : null; };
  const follow = () => { if (gone || !D || !small.matches || history.state?.over) return; const p = inside() ? valid(history.state.pocket) : null; if (!p) { if (view !== 'rest') home(true); } else if (view !== p[0] || spot !== p[1]) go(p[0], p[1], true); };

  function search() {
    const el = $('.np-hits', panel), t = flat(q), six = view === 'find' && s.six[spot]; shown = 60; el.scrollTop = 0; hits = [];
    if (!t && !only) {
      if (six) { el.innerHTML = '<h3>One of these fits, for 1 point</h3><div class="np-tiles six"></div>'; $('.six', el).append(...six.map(tile)); return; }
      const col = view === 'find' && isAll(P.cols[spot % 3]) ? [0, 3, 6].map(o => s.at[spot % 3 + o]).filter(c => c && c !== s.at[spot]) : [];
      el.innerHTML = `${listed('In This Column', col.map(c => ({ c, why: [c.no, c.h && `${c.h} HP`, c.y, c.a].filter(Boolean).join(', ') })))}${view === 'find' ? '<button type="button" class="soft" data-do="six">Show me six, one of them fits</button>' : ''}${listed('Tried Already', view === 'find' ? s.wrong.filter(w => w.i === spot) : s.tries.map(c => ({ c, why: `fits ${meets(P, D, c).filter(x => x).length}.` })))}`; fill(el); return; }
    hits = look(q, only ? D.all.filter(yours) : null);
    if (hits.length) { el.innerHTML = '<div class="np-tiles"></div>'; el.firstChild.append(...hits.slice(0, shown).map(tile)); } else el.innerHTML = `<h3>${/^(19|20)\d\d$/.test(t.split(' ').at(-1)) ? 'Years don’t work here' : t.length > 3 && O.artists.some(a => flat(a).includes(t)) ? 'Artists don’t work here' : only ? 'You don’t have a card like that' : 'No card like that'}</h3>`;
  }
  const tried = c => view === 'find' ? s.wrong.some(w => w.i === spot && w.c === c) : s.tries.includes(c);
  const tile = c => { const b = document.createElement('button'); b.type = 'button'; b.className = `np-tile${tried(c) ? ' out' : ''}`; b.dataset.c = c.i; b.setAttribute('aria-pressed', held === c); b.append(face(c)); b.insertAdjacentHTML('beforeend', `<b>${esc(c.n)}</b><small>${esc(c.set)}</small><small>${esc(c.no)}</small>`); return b; };
  const twice = c => { if (P.out?.has(c)) return SHOWN; const o = s.at.find((x, i) => x && (view === 'last' || i !== spot) && (x.s === c.s || (x.mon && c.mon && x.sp.some(p => c.sp.includes(p))))); return !o ? '' : o === c ? 'It’s on the page already.' : o.s === c.s ? `${c.set} is taken by ${o.n}.` : `There’s a ${o.n} on the page already.`; };
  function foot() { const f = $('.np-put', panel); if (!f) return; if (!held && f.contains(document.activeElement)) (coarse.matches ? $('.x', panel) : $('input', panel)).focus({ preventScroll: true }); f.hidden = !held; if (!held) return; const stop = tried(held) ? 'You tried that one.' : s.at[spot] === held ? 'It’s in here already.' : twice(held); f.innerHTML = `${slot(held)}<p><b>${esc(held.n)}</b>${stop ? esc(stop) : `${esc(held.set)} ${esc(held.no)}`}</p><button type="button" class="big" data-do="put"${stop ? ' disabled' : ''}>Put It In</button>`; fill(f); }
  function remark(shake) { const n = $('.np-note', panel); if (!n) return; n.innerHTML = note ? `${note.c ? slot(note.c) : ''}<span>${note.html}</span>` : ''; fill(n); n.classList.toggle('bad', !!note?.bad); if (shake) play(n, [{ transform: 'none' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }], { duration: 380, fill: 'none' }); }
  // Six cards, one of them fits. Of the wrong ones half fit the row and half the column, so neither rule alone gives it away.
  function six() {
    const fit = open(P, D, at(), spot).filter(c => !tried(c)), any = l => l[Math.floor(Math.random() * l.length)]; if (!fit.length) { note = { html: 'Nothing fits here any more. One of your other cards has to go first.' }; remark(); return; }
    const good = any(fit), row = Math.floor(spot / 3) * 3, near = [[0, 1, 2].map(j => row + j), [0, 3, 6].map(r => r + spot % 3)].map(l => l.filter(i => i !== spot).flatMap(i => pool(P, D, i))), like = D.all.filter(c => c.mon === good.mon && Math.abs(c.y - good.y) < 5), l = [good];
    for (let t = 0; l.length < 6 && t < 5000; t++) { const c = any(t < 1500 && near[t % 2].length ? near[t % 2] : like); if (!l.includes(c) && !twice(c) && !tried(c) && test(P, D, at(), spot, c).ok === false) l.push(c); }
    if (l.length < 6) return; s.six[spot] = l.sort((a, b) => a.i - b.i); keep(); q = ''; $('input', panel).value = ''; search();
  }

  // ── putting it in ──
  const unsure = c => { note = { c, html: `<b>${esc(c.n)}</b> can’t be checked, our data has a gap there. You keep the card.` }; held = null; search(); foot(); remark(); };
  // The small text of a card that a rule asked about: said once it's there.
  async function quote(c, n) { try { const [x] = await env.cards([cardOf(c).id]), f = x && (await getJson(`data/facts/${x.gid}.json`))[x.pid]?.flavor; if (f && note === n && !gone) { n.html += ` <q>${esc(f.length > 180 ? `${f.slice(0, 176).replace(/\s+\S*$/, '')} …` : f)}</q>`; remark(); } } catch { /* it's only an extra */ } }
  function put() {
    const c = held; if (!c || !left()) return; if (view === 'last') return putLast(c); const r = test(P, D, at(), spot, c), i = spot; if (r.free) return; if (r.ok === null) return unsure(c); s.used++;
    const from = $('.np-put .np-face', panel)?.getBoundingClientRect(); held = null;
    if (!r.ok) {
      s.wrong.push({ i, c, why: r.why }); keep(); top(); const el = label(r.line); el.classList.remove('np-hit'); void el.offsetWidth; el.classList.add('np-hit'); $$('.np-want li', panel)[r.line < 3 ? 0 : 1]?.classList.add('no'); const n = note = { bad: true, c, html: `<b>${esc(c.n)} doesn’t fit.</b> ${esc(r.why)}` }; foot(); remark(true); if (ruleOf(r.line)[0] === 'text' && c.mon) quote(c, n); if (!left()) { setTimeout(finish, calm ? 0 : 2200); return; } search(); return; }
    const helped = s.six[i]?.includes(c); s.at[i] = c; s.pt[i] = helped ? 1 : points(P, D, i, c); keep(); q = ''; only = false; if (!left()) { go('rest'); dress(i, from); counts(); top(); setTimeout(finish, calm ? 0 : 1300); return; }
    go(small.matches || !full() ? 'rest' : 'full'); dress(i, from); counts(); top(); env.backdrop(cardOf(c)); still(); if (!full() || !small.matches) say.innerHTML = `<b>${esc(c.n)}</b> fits, ${some(s.pt[i], 'point')}${yours(c) ? ` + ${OWN}` : ''}`; env.tell(`${c.n} fits, ${some(s.pt[i], 'point')}.`); pocket(i).focus({ preventScroll: true }); if (small.matches && full()) setTimeout(() => { if (view === 'rest' && !s.done && !gone) go('full'); }, calm ? 0 : 1100);
  }
  function putLast(c) {
    if (twice(c)) return; const m = meets(P, D, c), n = m.filter(x => x).length, G = goal(P, D, at()); if (n < G.need && n + m.filter(x => x === null).length >= G.need) return unsure(c);
    s.used++; held = null; if (n >= G.need) { s.last = c; keep(); return finish(); } s.tries.push(c); keep(); top(); note = { bad: true, c, html: `<b>${esc(c.n)}</b> fits ${n || 'none'} of them.` }; foot(); remark(true); $('.np-want', panel).innerHTML = G.rules.map((r, j) => chip(r, !!m[j])).join(''); if (!left()) setTimeout(finish, calm ? 0 : 1900); else search();
  }
  function finish() {
    if (s.done || gone) return; s.done = true; q = ''; only = false; keep(); top(); go('end'); still(); for (let i = 0; i < 9; i++) if (s.at[i]) shine(i);
    $$('.np-pocket.full .np-face', page).forEach((f, i) => play(f, [{ transform: 'none' }, { transform: 'translateY(-10px) rotate(-1.500deg)' }, { transform: 'none' }], { duration: 560, delay: 70 * i, fill: 'none' })); const b = $('.np-big b', panel); if (b) { b.now = 0; run(b, sumOf(s)); }
  }
  // The frame's buttons and record stand in the result (frame.js). It's told once more when the result is opened again: only the first one counts.
  const result = () => ({ points: sumOf(s), tries: s.used, won: s.at.every(Boolean), title: `${sumOf(s)} of ${FULL}`, line: `${sumOf(s)} of ${FULL}, par ${par}${bonus() ? `, + ${bonus()} for my own cards` : ''}`, row: signsOf(s) }), finishIn = () => env.done({ ...result(), into: $('.np-into', panel) });

  // ── a rule ── What it means and a card it's true for, or three. They come with the page, and none of them is an answer on it (build/games-pockets-examples.js).
  let lit = []; const shut = () => { lit.forEach(f => f.stop()); lit = []; };
  function over(what) {
    const l = +(what.match(/^rule:([0-5])$/)?.[1] ?? -1), r = rules[l]; if (!r) return undefined; shut(); const { c: ids = [], s = [], w = '' } = env.puzzle.ex?.[l] ?? {}, l1 = ids.map(env.card).filter(Boolean), own = c => D?.by.get(parseInt(c.id)) ?? { n: c.name, set: c.set, no: c.no }, body = document.createElement('div'); body.className = `np-what${l1.length > 1 ? ' three' : ''}`;
    body.innerHTML = `<p>${esc(more(r))}</p>${l1.length ? `<div>${l1.map(own).map((c, i) => `<figure><s></s><figcaption>${l1.length > 1 && s[i] ? `<i>${esc(s[i])}</i>` : ''}<b>${esc(c.n)}</b><small>${esc(c.set)} ${esc(c.no)}</small>${l1.length < 2 && s[i] ? `<span>${esc(s[i])}</span>` : ''}</figcaption></figure>`).join('')}</div>${w ? `<p>${esc(w)}</p>` : ''}<p class="np-not">${l1.length > 1 ? 'None of them fits' : 'It doesn’t fit'} on this page.</p>` : ''}`;
    $$('s', body).forEach((x, i) => { const p = env.picture(l1[i], 'large'); x.replaceWith(p); if (l1[i].area?.kind !== 'none') lit.push(env.foil(p, l1[i])); }); return { name: words(r), body };
  }

  // ── pressing ──
  const press = async e => {
    const b = e.target.closest('button'); if (!b || !root.contains(b) || !(D || b.dataset.r)) return;
    if (b.dataset.r !== undefined) return env.over(`rule:${b.dataset.r}`);
    if (b.dataset.i !== undefined && page.contains(b)) return go(s.done || s.at[+b.dataset.i] ? 'card' : 'find', +b.dataset.i);
    if (b.dataset.c !== undefined) { const c = D.all[+b.dataset.c]; if (held === c && e.detail !== 1) return put(); held = c; $$('.np-tile', panel).forEach(t => t.setAttribute('aria-pressed', t === b)); foot(); if (coarse.matches) $('input', panel).blur(); return; }
    const d = b.dataset.do; if (d === 'back') home(); else if (d === 'put') put(); else if (d === 'six') six(); else if (d === 'swap') go('find', spot); else if (d === 'last' || d === 'full' || d === 'end') go(d);
    else if (d === 'stop') { if (b.sure || view === 'full') return finish(); b.sure = true; const was = b.textContent; b.textContent = 'End this page?'; setTimeout(() => { b.sure = false; if (b.isConnected && b.textContent === 'End this page?') b.textContent = was; }, 3500); }
    else if (d === 'only') { only = !only; b.setAttribute('aria-pressed', only); search(); }
  };
  const keys = e => {
    const p = e.target.closest('.np-pocket'), t = e.target.closest('.np-tile'), move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (p && move) { const i = +p.dataset.i, x = i % 3 + move[0], y = Math.floor(i / 3) + move[1]; e.preventDefault(); if (x >= 0 && x < 3 && y >= 0 && y < 3) pocket(y * 3 + x).focus(); }
    else if (e.target.type === 'search' && (e.key === 'ArrowDown' || e.key === 'Enter')) { const f = $('.np-tile', panel); if (f) { e.preventDefault(); f.focus(); if (e.key === 'Enter') f.click(); } }
    else if (t && e.key === 'Enter' && held && +t.dataset.c === held.i) { e.preventDefault(); if (!$('.np-put .big', panel)?.disabled) put(); }
    else if (t && move) { const l = $$('.np-tile', panel), wide = Math.max(1, l.findIndex((x, i) => i && x.offsetTop !== l[0].offsetTop)), n = l[l.indexOf(t) + move[0] + move[1] * wide]; e.preventDefault(); if (n) n.focus(); else if (move[1] < 0) $('input', panel).focus(); }
  };
  // Escape goes back to the page, wherever the focus is.
  const escape = e => { if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('dialog[open]') || !/find|last|card/.test(view)) return; e.preventDefault(); home(); };
  let wait = 0; const typed = e => { if (e.target.type !== 'search') return; q = e.target.value; held = null; foot(); clearTimeout(wait); wait = setTimeout(search, 90); };
  const scrolled = e => { const el = e.target; if (!el.classList?.contains('np-hits') || shown >= hits.length || el.scrollTop + el.clientHeight < el.scrollHeight - 700) return; $('.np-tiles', el).append(...hits.slice(shown, shown + 60).map(tile)); shown += 60; };
  const resized = () => { if (!D) return; side = ''; if (small.matches && view !== 'rest' && !inside()) view = 'rest'; show(); };
  root.addEventListener('click', press); root.addEventListener('keydown', keys); panel.addEventListener('input', typed); panel.addEventListener('scroll', scrolled, true); panel.addEventListener('touchmove', e => { if (e.target.closest('.np-hits') && document.activeElement?.type === 'search') document.activeElement.blur(); }, { passive: true }); // the keyboard goes when the results are scrolled
  addEventListener('popstate', follow); addEventListener('keydown', escape); small.addEventListener('change', resized);

  // ── the cards come ── The rules stand there at once.
  tell('');
  const load = () => Promise.all([env.file('cards'), moves ? env.file('moves') : null]).then(([o, m]) => {
    if (gone) return; O = o; D = read(o); if (m) readMoves(m, D); P.out = new Set((env.puzzle.out ?? []).map(id => D.by.get(parseInt(id))).filter(Boolean)); look = finder(D); s = stateOf(env.kept, D.by); const versions = new Map(); for (const id of env.mine) { const c = D.by.get(parseInt(id)); if (c) { own.add(c); (versions.get(c) ?? versions.set(c, []).get(c)).push(id); } }
    // The version someone owns, a shining one if there is one; else the first.
    env.version = c => (versions.get(c) ?? []).toSorted((a, b) => /-(h|r|1h|uh)$/.test(b) - /-(h|r|1h|uh)$/.test(a))[0] ?? cardOf(c).id;
    for (let i = 0; i < 9; i++) dress(i); top(); counts(); const pretty = D.all.filter(c => c.sir || c.ir), art = s.at.findLast(Boolean) ?? pretty[env.day * 7919 % Math.max(1, pretty.length)]; if (art) env.backdrop(cardOf(art));
    const p = small.matches && inside() ? valid(history.state.pocket) : null; if (p) go(p[0], p[1], true); else { view = calmly(); show(); } still();
  }).catch(e => { if (gone) return; console.error(e); tell('The cards didn’t load.', 'again', 'Try again'); const again = () => { act.onclick = null; tell(''); panel.innerHTML = ''; load(); }; act.onclick = again; if (!small.matches) { panel.innerHTML = '<div class="np-rest"><h2>The cards didn’t load</h2><button type="button" class="big" data-do="again">Try again</button></div>'; $('.big', panel).onclick = again; } });
  load();
  return { over, shut, stop() { gone = true; shut(); bar?.removeAttribute('inert'); clearTimeout(wait); removeEventListener('popstate', follow); removeEventListener('keydown', escape); small.removeEventListener('change', resized); foils.forEach(f => f.stop()); } };
}
