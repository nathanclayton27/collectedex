// Lights off: a card in the dark, and only its foil glimmers. The Pokémon isn't foil, so it stays dark. Which one is it?
// The puzzles are made ahead (build/games-light.js says how): { cards: [one id], from: where the shine starts, in card widths, r: how far it has got at each of the five tries }.
import { esc, play, rest } from '../app/base.js';
import { foilClip } from '../foil.js';
import { painter } from './foils-gl.js';
import { exact, plain, revive, suggest, TRIES } from './lights-rules.js';
import { maskOf } from '../app/foilfx.js';

export const how = '<p>The foil shines, the Pokémon doesn’t. Say which Pokémon it is.</p><p>You have five tries. After each one the shine gets larger, and you’re told whether the Pokédex number is higher or lower.</p><p>“More light” costs a try, too.</p>';
export { score } from './lights-rules.js';

const MOONS = ['🌑', '🌒', '🌓', '🌔', '🌕'], K = 88 / 63, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
export function start(stage, env) {
  const { calm, puzzle: P } = env, card = env.card(P.cards[0]), mon = card.sp[0], s = revive(env.kept, mon), art = painter({ picture: c => env.image(c, 'large').then(i => i ?? env.image(c, 'small')), dark: true }), can = art.on(), $ = q => stage.querySelector(q); let list = null, families = null, picked = null, stopped = false, frame = 0, ratio = Math.min(devicePixelRatio || 1, 2), slow = 0, half = false, odd = false, W = 0, H = 0, typing = false, marked = -1;
  stage.innerHTML = `<div class="l-night" aria-hidden="true"></div><div class="l-board" role="img" aria-label="A card in the dark. Its foil shines around a Pokémon."><canvas aria-hidden="true"></canvas></div>
    <div class="l-side"><div class="l-top"><p class="l-left"></p><button type="button" class="soft l-more">More light</button></div><form class="l-ask" autocomplete="off"><div><input type="text" role="combobox" aria-expanded="false" aria-controls="l-names" aria-autocomplete="list" aria-label="Which Pokémon is it?" placeholder="Which Pokémon is it?" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" maxlength="30"><ul id="l-names" role="listbox" aria-label="Names" hidden></ul></div><button type="submit" class="big" disabled>Answer</button></form><ol class="l-tries" aria-label="Your answers"></ol></div><div class="l-end" hidden></div>`;
  const board = $('.l-board'), canvas = $('canvas'), left = $('.l-left'), form = $('.l-ask'), input = $('input'), names = $('#l-names'), go = $('.l-ask .big'), rows = $('.l-tries'), more = $('.l-more'), end = $('.l-end'); stage.classList.toggle('l-over', s.over);
  const stageNow = () => Math.min(TRIES - 1, s.tries.length), nameOf = n => list?.find(m => m[0] === n)?.[1] ?? '', now = { r: P.r[stageNow()], day: s.over ? 1 : 0, view: null };

  // ── what's said ──
  function tell(fresh) {
    const n = TRIES - s.tries.length; left.innerHTML = `${Array.from({ length: TRIES }, (_, i) => `<i class="${i < s.tries.length ? 'gone' : ''}"></i>`).join('')}<span>${n === 1 ? 'Last try' : `${n} tries left`}</span>`; more.hidden = n < 2;
    rows.innerHTML = s.tries.map(t => t ? `<li><b>${esc(nameOf(t))}</b><small>${t}</small><span class="${t < mon ? 'up' : 'down'}">${t < mon ? 'Higher' : 'Lower'}</span>${families?.[t] && families[t] === families[mon] ? '<span class="near">Same family</span>' : ''}</li>` : '<li class="l-lit"><b>More light</b></li>').join(''); if (fresh) play(rows.lastElementChild, [{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 340, fill: 'backwards' });
  }
  const seenHigh = () => globalThis.visualViewport?.height ?? innerHeight, most = () => PHONE.matches && seenHigh() < 600 ? 3 : 5; // so many names fit under the question, also above a phone's keyboard
  const shutNames = () => { names.hidden = true; input.setAttribute('aria-expanded', false); input.removeAttribute('aria-activedescendant'); marked = -1; };
  function offer() {
    picked = list && exact(list, input.value); const had = picked && s.tries.includes(picked[0]); if (had) picked = null; go.disabled = !picked; const l = list ? suggest(list, input.value, s.tries).slice(0, most()) : []; if (!l.length && !picked && list && input.value.trim().length > 2) { shutNames(); names.innerHTML = `<li class="l-no" role="option" aria-disabled="true" aria-selected="false">${had ? 'You’ve tried that one' : 'No Pokémon with that name'}</li>`; names.hidden = false; return; } if (!l.length || picked && l.length === 1) return shutNames();
    marked = -1; names.innerHTML = l.map((m, i) => `<li role="option" id="l-n${i}" data-n="${m[0]}" aria-selected="false"><b>${esc(m[1])}</b><small>${m[0]}</small></li>`).join(''); names.hidden = false; input.setAttribute('aria-expanded', true);
  }
  const mark = i => { const l = [...names.querySelectorAll('[data-n]')]; if (!l.length) return; marked = (i + l.length) % l.length; l.forEach((x, j) => x.setAttribute('aria-selected', j === marked)); input.setAttribute('aria-activedescendant', `l-n${marked}`); }, take = li => { if (!li?.dataset.n) return; input.value = li.querySelector('b').textContent; offer(); shutNames(); };
  input.addEventListener('input', () => { if (!typing) type(true); offer(); });
  input.addEventListener('keydown', e => { const open = !names.hidden; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!open) offer(); if (!names.hidden) { e.preventDefault(); mark(marked < 0 && e.key === 'ArrowUp' ? -1 : marked + (e.key === 'ArrowDown' ? 1 : -1)); } } else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); shutNames(); } else if (e.key === 'Enter' && open && (marked >= 0 || !picked)) { e.preventDefault(); take(names.children[Math.max(0, marked)]); } else if (e.key === 'Tab' && open && marked >= 0) take(names.children[marked]); });
  for (const x of [names, go, more]) x.addEventListener('pointerdown', e => e.preventDefault()); /* the question keeps the focus */ names.addEventListener('click', e => { const li = e.target.closest('li'); if (li) { take(li); input.focus({ preventScroll: true }); } });
  const type = on => { typing = on; layout(); }; input.addEventListener('focus', () => { type(true); if (input.value) offer(); }); input.addEventListener('blur', () => setTimeout(() => { if (stopped || document.activeElement === input) return; type(false); shutNames(); }, 120)); /* not at once: the button that was tapped would move away before the tap counts */ globalThis.visualViewport?.addEventListener('resize', seen); function seen() { if (typing) layout(); }
  form.addEventListener('submit', e => { e.preventDefault(); if (picked && !s.over) answer(picked[0]); }); more.addEventListener('click', () => { if (!s.over && s.tries.length < TRIES - 1) answer(0); });
  function answer(n) {
    s.tries.push(n); s.won = n === mon; s.over = s.won || s.tries.length === TRIES; env.keep({ tries: s.tries }, s.over ? result() : undefined); input.value = ''; picked = null; go.disabled = true; shutNames(); if (matchMedia('(pointer:coarse)').matches) { input.blur(); type(false); } tell(!s.won); if (s.over) return finish();
    env.tell?.(n ? `Not ${nameOf(n)}. The number is ${n < mon ? 'higher' : 'lower'}. More of the foil shines now.` : 'More of the foil shines now.'); if (n) play(board, [{ translate: '0' }, { translate: '-7px' }, { translate: '6px' }, { translate: '-3px' }, { translate: '0' }], { duration: 300, fill: 'none', easing: 'linear' }); drawn = '';
  }

  const result = () => { const n = s.tries.length; return { points: s.won ? TRIES + 1 - n : 0, tries: n, won: s.won, title: s.won ? nameOf(mon) || card.name : `It’s ${nameOf(mon) || card.name}`, line: s.won ? `Found in ${n} ${n === 1 ? 'try' : 'tries'}` : `Not found in ${n} tries`, row: s.tries.map((t, i) => t === mon ? '🌟' : t ? MOONS[i] : '💡').join('') }; };

  // ── lights on ── The whole card comes into view, with its own foil.
  async function finish(again) {
    input.blur(); s.over = true; await known; if (stopped) return; stage.classList.add('l-over'); env.backdrop?.(card); const name = nameOf(mon) || card.name, n = s.tries.length, { title } = result(); end.hidden = false;
    end.innerHTML = `<h2 tabindex="-1">${esc(title)}</h2><p class="l-how">${s.won ? `${['', 'First', 'Second', 'Third', 'Fourth', 'Fifth'][n]} try` : 'Not found'}</p><p class="l-what">${card.name === name ? '' : `<b>${esc(card.name)}</b><br>`}${esc(card.set)} ${esc(card.no)}, ${Math.floor(card.d / 100)}${foil ? `<br>Foil: <a href="foils#${esc(P.foil)}">${esc(foil.n)}</a>` : ''}</p><div class="l-acts"></div>`;
    board.setAttribute('aria-label', `${card.name}, ${card.set}, in full light`); if (!again) { play(end, [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 500, fill: 'backwards' }); } layout();
    await env.done({ ...result(), into: end.querySelector('.l-acts') }); layout();
  }

  // ── where the card is ── In the dark one looks at its upper part, as large as there's room. While someone types on a phone it makes room for the keyboard. In the end it's all there.
  const PHONE = matchMedia('(max-width:719px),(max-width:1039px) and (max-aspect-ratio:5/4)'), SIDE = 296; // the question and four answers, on a phone
  const LOW = card.area.kind === 'full' ? .66 : Math.min(.66, card.area.box[3] + .075); let view = null, room = 0, above = 62;
  function layout() {
    if (stopped) return; const phone = PHONE.matches, w = board.clientWidth, free = phone ? 0 : board.clientHeight; if (!w) return; if (!typing) above = clamp(board.getBoundingClientRect().top, 0, 160); const near = LOW * K, slim = stage.clientWidth < 720, last = slim ? 330 : 440; let wide, tall, cut = near;
    if (phone) { if (s.over) { const e = end.querySelector('.l-acts'), below = end.offsetHeight + (e?.childElementCount ? 0 : 114), whole = Math.min(w, Math.max(200, (innerHeight - above - below - 28) / K), last); wide = whole; tall = whole * K; } else { const spare = typing ? seenHigh() - above - 12 - 46 - 10 - 56 - most() * 46 - 18 : stage.clientHeight - SIDE; tall = clamp(spare, 96, w * (slim ? K : near)); wide = Math.min(w, tall / near); cut = tall / wide; } board.style.height = `${Math.round(tall)}px`; }
    else { wide = s.over ? Math.min(w, free / K, 560) : Math.min(w, free / near, 760); tall = s.over ? wide * K : wide * near; }
    room = phone ? Math.max(room, Math.ceil(tall), Math.ceil(Math.min(w, last) * K)) : free; const to = { wide, left: (w - wide) / 2, top: phone ? 0 : (free - tall) / 2, cut: s.over ? K * 1.02 : cut };
    if (W !== w || H !== room) { W = w; H = room; canvas.style.height = `${H}px`; } if (!view || calm) view = { ...to }; view.to = to; drawn = '';
  }

  // ── the shine ── moves by itself and breathes a little; nothing follows the finger. A wrong answer lets it grow.
  let drawn = '', last = performance.now(), lit = false; const x0 = P.from[0], y0 = P.from[1];
  function step(t) {
    if (stopped) return; frame = requestAnimationFrame(step); const dt = Math.min(.05, (t - last) / 1000); last = t; if (!view || document.hidden || !W) return; const a = calm || rest.on ? 2.2 : t / 1000, k = calm ? 1 : 1 - Math.exp(-dt * 6), r = P.r[stageNow()], v = view, o = v.to;
    now.r += (r - now.r) * (calm ? 1 : 1 - Math.exp(-dt * 2.2)); now.day = clamp(now.day + (s.over ? dt / .9 : 0) + (calm && s.over ? 1 : 0)); for (const q of ['wide', 'left', 'top', 'cut']) v[q] += (o[q] - v[q]) * k;
    // Light goes around in the part that shines; at the end over the whole card.
    const q = ease(now.day), lx = mix(x0 + Math.sin(a * .74) * Math.min(.34, now.r * .6), .5 + Math.sin(a * .5) * .36, q), ly = mix(y0 + Math.cos(a * .57) * Math.min(.26, now.r * .5), .55 + Math.cos(a * .4) * .4, q), key = [lx, ly, now.r, now.day, v.wide, v.left, v.top, v.cut, W, H].map(n => n.toFixed(3)).join(); if (key === drawn || (half && (odd = !odd))) return; const t0 = performance.now();
    canvas.style.setProperty('--cut', `${(v.top + v.wide * v.cut).toFixed(1)}px`);
    if (can) { if (!art.can(card, card)) return; art.paint(canvas, card, card, W * ratio, H * ratio, (v.left + lx * v.wide) * ratio, (v.top + ly * v.wide) * ratio, { wide: v.wide * ratio, left: v.left * ratio, top: v.top * ratio, glow: [x0, y0, now.r, .10], day: q, time: a }); } else if (!simply(v, lx, ly, q)) return;
    drawn = key; if (!lit) { lit = true; canvas.classList.add('l-lit'); } if (performance.now() - t0 > 24 || dt > .04) slow++; else slow = Math.max(0, slow - .5); if (slow > 14) { slow = 0; if (ratio > 1.5) ratio = 1.5; else if (!half) half = true; else ratio = Math.min(ratio, 1); } // a slow phone: a little coarser first, then every other frame, and only then coarse
  }
  // Without WebGL: a rainbow without a pattern where the card is foil, and the same dark place in it.
  let plainFoil = null, face = null; if (!can) { env.image(card, 'large').then(i => { face = i; drawn = ''; }); maskOf(card).then(m => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 630; c.height = 880; const f = g.createLinearGradient(0, 0, 630, 880); ['#ff9ed0', '#ffe48f', '#a6f5d4', '#94c8ff', '#cdb0ff', '#ff9ed0', '#ffe48f'].forEach((x, i) => f.addColorStop(i / 6, x)); g.beginPath(); [...foilClip(card.area).matchAll(/(-?[\d.]+)% (-?[\d.]+)%/g)].forEach(([, x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * 6.3, y * 8.8)); g.fillStyle = f; g.fill('evenodd');
    if (m) { const d = document.createElement('canvas'), h = d.getContext('2d'), p = h.createImageData(d.width = m.w, d.height = m.h), b = card.area.at; m.data.forEach((v, i) => { p.data[i * 4 + 3] = v; }); h.putImageData(p, 0, 0); g.globalCompositeOperation = 'destination-out'; g.imageSmoothingQuality = 'high'; g.drawImage(d, b[0] * 630, b[1] * 880, (b[2] - b[0]) * 630, (b[3] - b[1]) * 880); } plainFoil = c; drawn = ''; }); }
  function simply(v, lx, ly, day) { if (!plainFoil) return false; const w = Math.round(W * ratio), h = Math.round(H * ratio); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } const g = canvas.getContext('2d'), L = v.left * ratio, T = v.top * ratio, X = v.wide * ratio; g.globalCompositeOperation = 'copy'; g.drawImage(plainFoil, L, T, X, X * K); g.globalCompositeOperation = 'destination-in'; const f = g.createRadialGradient(L + x0 * X, T + y0 * X, 0, L + x0 * X, T + y0 * X, now.r * X); f.addColorStop(0, '#000'); f.addColorStop(.72, '#000c'); f.addColorStop(1, '#0000'); g.fillStyle = f; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#07080c'; g.beginPath(); g.roundRect?.(L, T, X, X * K, X * .046); g.fill(); g.globalCompositeOperation = 'source-over'; if (day && face) { g.globalAlpha = day; g.save(); g.beginPath(); g.roundRect?.(L, T, X, X * K, X * .046); g.clip(); g.drawImage(face, L, T, X, X * K); g.restore(); g.globalAlpha = 1; } return true; }

  let foil = null; const known = Promise.all([env.file('names'), env.file('foils').catch(() => null)]).then(([l, f]) => { list = l.map(([n, name]) => [n, name, plain(name)]); families = Object.fromEntries(l.map(([n, , line]) => [n, line])); foil = f?.[P.foil] ?? null; if (!stopped) { tell(); offer(); } }).catch(e => { console.error(e); env.say?.('The list of names didn’t load. Please try again.'); });
  const size = new ResizeObserver(layout); size.observe(stage); layout(); tell(); frame = requestAnimationFrame(step); if (s.over) finish(true);
  return { stop() { stopped = true; cancelAnimationFrame(frame); size.disconnect(); globalThis.visualViewport?.removeEventListener('resize', seen); art.end(); } };
}
