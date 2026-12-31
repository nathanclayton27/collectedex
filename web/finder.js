// "Which one is yours?": a few questions over the opened card, each with moving pictures, until only the version somebody holds is left.
// What may be asked, and what's true for which version, is worked out and checked when the site is built (build/finder.js); finderplan.js picks the next question. engine.js opens and closes it.
import { style } from './get.js';
import { getJson } from './pages.js';
import { $, $$, calm, clamp, dlg, esc, mix, play, rest, usd, wait } from './app/base.js';
import { foilOf } from './foil.js';
import { patternOf } from './app/foilfx.js';
import { inked, marked } from './pictures.js';
import { cardsWith } from './app/data.js';
import { painter } from './finder-foil.js';
import { alike, closest, everyone, facts, keep, litAt, next, real, unlabeled } from './finderplan.js';

const ASK = {
  stamp: a => a.some(x => x[0] === 'No stamp') ? 'Is there a stamp on it?' : a.some(x => x[0] === 'No other stamp') ? 'Is there another stamp on it?' : 'Which stamp is on it?', rank: () => 'Is one of these printed on it?', red: () => 'What color are Pikachu’s cheeks?', code: () => 'What does the small box with the set’s letters look like?',
  balls: () => 'Tilt your card. Do small balls light up all over it, even over the picture?', sign: a => a.some(x => x[0] === 'No large ball') ? 'Is there a large ball behind the words?' : 'What’s large behind the words?', where: () => 'Tilt your card. Where does it shine?', shine: () => 'Tilt your card. Does it shine?', shadow: () => 'Is there a shadow beside the picture?', year: () => 'Which year is right before “Nintendo”?', look: () => 'What do you see when it shines?',
};
const LAMP = 'Take it out of its sleeve and hold it under a lamp. Every card is a little glossy: look for colors.';
const HINT = { code: 'It’s at the lower left, beside a single letter. You can see it in any light.', stamp: 'Look closely, all over the card. Some are small.', balls: 'A few of them at a time, all over the card.', sign: 'You can see it in any light, a little darker or lighter than the card.', where: LAMP, shine: LAMP, shadow: 'On the right, along the frame of the picture.', year: 'It’s in the small print at the foot of the card. The year before “Wizards” doesn’t count.', look: 'Tilt it slowly under a lamp.' };
// How close the pictures of an answer are: whole cards where the light is the question, else the place to look at. A stamp's says itself how wide a piece of the card has to be on it.
const NEAR = { code: 4, stamp: 2.2, rank: 1.5, red: 2.1, balls: 1.02, sign: 1.02, shadow: 2.4, year: 3.8, look: 1.2 };

let open = null, css;
const styled = () => css ??= style(new URL('./finder.css', import.meta.url)).catch(e => { css = null; throw e; });
export const finding = () => !!open;

// The cards of a plan as they're shown here. own: all its versions, as the site has them (cardsWith).
//   Our own labels ("No. 60") are left off their pictures, somebody could take one for a stamp.
//   The versions that this site doesn't have are the scan of a sibling with their stamp and their foil.
//   flat: the scan has the dots of a holo's foil on it (plan.d), and this version isn't foil there. Whose they are, so that they can be taken off (finder-foil.js)
export function shown(plan, own) {
  const bare = (c, st, area = c.area) => { const [src, on = ''] = (c.img ?? '').split('#v='), all = inked(unlabeled(st ?? on), area); return { img: c.img && marked(src, all), big: c.big && marked(c.big.split('#')[0], all) }; }; // a reverse holo's small print is on the small pictures here, too: it can be the question
  const cards = own.map(c => ({ ...c, own: c, ...bare(c) }));
  for (const [i, g] of (plan.g ?? []).entries()) { const c = cards[g.of], foil = /non-holo/i.test(g.n[0]) ? '-n' : /holo/i.test(g.n[0]) ? '-h' : '', x = { ...c, id: `${c.pid}x${i}${foil}`, variant: g.n[0], lacking: g }; if (foil) x.area = foilOf({ ...x, type: c.rarity, foil: undefined }); cards.push(Object.assign(x, bare(c, g.st, x.area))); }
  const scan = c => c.own.img?.split('#')[0], holo = c => own.find((x, k) => plan.d.includes(k) && /^(window|frame)$/.test(x.area.kind) && x.img?.split('#')[0] === scan(c));
  if (plan.d) for (const [i, c] of cards.entries()) if (plan.d.includes(c.lacking?.of ?? i) && /^(none|reverse)$/.test(c.area.kind)) { const h = holo(c); c.flat = { gid: h?.gid ?? c.gid, pid: h?.pid ?? c.pid, area: h?.area ?? foilOf({ ...c, type: c.rarity, foil: 'h' }) }; }
  return cards;
}

// c: the opened card. opened: called once it's really open. act: { owned(card), mark(card, on), report(card) } of engine.js
export async function openFinder(c, from, opened, act) {
  if (open) return; from?.classList.add('waiting');
  let plan, cards; try { [plan] = await Promise.all([getJson(`data/finder/${c.grp.split('-')[0]}.json`), styled()]); plan = plan[c.grp]; cards = plan && await cardsWith(plan.v, c.binder); } catch (e) { console.warn(e); }
  from?.classList.remove('waiting'); if (!cards || cards.some(x => !x)) return 'lost'; if (!dlg.open || open || dlg.querySelector('#card-name')?.dataset.name !== c.name) return; // another card is open by now
  cards = shown(plan, cards); const box = document.createElement('div'); box.className = 'finder'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Which one is yours?');
  box.innerHTML = `<div class="lineup" aria-hidden="true">${cards.filter(x => !x.lacking).map(x => `<img crossorigin="anonymous" src="${esc(x.img)}" alt="">`).join('')}</div>
    <h2 class="ask" tabindex="-1" aria-describedby="finder-how finder-name"></h2><p class="how" id="finder-how"></p><div class="answers"></div>
    <div class="moves"><button type="button" class="soft" data-back>Back</button><button type="button" class="soft" data-unsure>Not sure</button><button type="button" class="soft" data-none>None of these</button><a class="soft" data-report target="_blank" rel="noopener" hidden>Report a missing version</a></div>
    <button class="close shut" aria-label="Back to the card" data-unjoin><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>`;
  const me = open = { box, from, plan, cards, act, start: c, left: everyone(plan), skip: [], none: false, were: [], shown: [], run: 0, found: null, step: null, art: painter() }; box.style.setProperty('--all', plan.v.length);
  opened?.(); dlg.append(box); dlg.classList.add('with-joined'); dlg.scrollTop = 0;
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || open !== me) return;
    if ('back' in b.dataset) { const was = me.were.pop(); if (was) { Object.assign(me, was); turn(me); } }
    else if (me.going) return; // the answers of the question before are still there
    else if ('unsure' in b.dataset) go(me, { skip: [...me.skip, me.step.q.k] });
    else if ('own' in b.dataset) { act.mark(me.found, !act.owned(me.found)); own(me); }
    else if ('none' in b.dataset) go(me, { none: true });
    else if (b.dataset.one) go(me, { left: [+b.dataset.one], none: false });
    else if (b.dataset.i) go(me, { left: keep(me.left, me.step.q, me.step.a[+b.dataset.i]) }); });
  light(me); if (!calm.matches) play(box, [{ opacity: 0 }, { opacity: 1 }], { duration: 260 }); await turn(me);
}
const go = (me, to) => { me.were.push({ left: me.left, skip: me.skip, none: me.none }); Object.assign(me, to); turn(me); };
const own = me => { const b = $('[data-own]', me.box), on = me.act.owned(me.found); b.setAttribute('aria-pressed', on); b.textContent = on ? 'In my collection' : 'Add to my collection'; };
const named = c => c.variant || 'Regular', place = c => `${c.name}${c.no ? ` ${c.no.split('/')[0]}` : ''}, ${c.set}`, cash = c => c.price == null ? 'No price' : usd(c.price);
// What's known to be true for one of those that are left, where they differ, as words that stand by themselves
const ALONE = { code: x => `${x} in the small box`, where: x => x === 'Nowhere' ? 'Doesn’t shine' : x === 'It shines' ? 'Shines' : `Shines ${x[0].toLowerCase()}${x.slice(1)}`, look: x => x === 'It doesn’t shine' ? '' : x, red: x => `${x} cheeks`, shadow: x => x === 'No' ? 'No shadow beside the picture' : 'A shadow beside the picture', year: x => `${x} right before “Nintendo”`, rank: x => /^Nothing/.test(x) ? 'No rank on it' : x };
const true_ = (me, i) => me.plan.q.filter(q => new Set(me.left.filter(j => real(me.plan, j)).map(j => q.a.find(a => a[1].includes(j))?.[0])).size > 1).map(q => { const a = q.a.find(x => x[1].includes(i)); return a && (ALONE[q.k]?.(a[0]) ?? a[0]); }).filter(Boolean).slice(0, 3).join('. ');

const either = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} or ${l.at(-1)}`, SOURCE = 'This site is made from TCGplayer’s list of cards';

// What stands for each answer: the opened card (start) if the answer is true for it, else the first of those that are left. at: which card, zoom and look: how close, strong: with more foil than there is, so that one sees where it is. also: a second piece of the card beside the first one, both half as wide, for two stamps far from each other. null: a stamp nobody has shown us, so there's no picture
export const pictures = (step, left, cards, start) => step.a.map(a => {
  // A logo in the foil itself is pale, and more foil than there is would wash it out
  const l = a[1].filter(x => left.includes(x)), at = l.find(x => cards[x].id === start) ?? l[0], c = cards[at], near = NEAR[step.k]; if (c.lacking && !c.lacking.st && !/holo/i.test(c.variant)) return null;
  const close = ([x, y, w]) => ({ strong: step.k !== 'code' && !/leaguefoil/.test(c.img), zoom: w > 1 ? 1 / w : w ? Math.max(1.01, 1 / w) : near, look: [x, y] });
  return { at, near: !near ? { strong: true } : close(a[2] ?? [.5, .5]), also: a[2]?.length > 3 ? close(a[2].slice(3)) : null };
});

async function turn(me) {
  const { box, plan, cards } = me, left = me.left, ours = left.filter(i => real(plan, i)), none = me.none || !ours.length, run = ++me.run, opts = $('.answers', box), step = me.step = none ? null : next(plan, left, me.skip); me.found = !none && !step && ours.length === 1 ? cards[ours[0]].own : null;
  // Versions that can't be it any more fall out of the row; Back brings them in again.
  [...$('.lineup', box).children].forEach((x, i) => { const on = left.includes(i); if (!on && !x.classList.contains('out')) { x.classList.add('out'); setTimeout(() => x.classList.toggle('gone', x.classList.contains('out')), calm.matches ? 0 : 540); play(x, [{ transform: 'none', opacity: 1 }, { transform: `translateY(90px) rotate(${i % 2 ? 26 : -26}deg)`, opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.5,0,.9,.6)' }); } else if (on && x.classList.contains('out')) { x.classList.remove('out', 'gone'); play(x, [{ transform: 'translateY(-40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 360 }); } });
  if (opts.children.length) { me.going = true; me.shown = []; play(opts, [{ opacity: 1 }, { opacity: 0 }], { duration: 140 }); await wait(150); if (run !== me.run || open !== me) return; me.going = false; } play(opts, [{ opacity: 1 }, { opacity: 1 }], { duration: 1 });
  const ask = $('.ask', box), hint = $('.how', box); $('[data-back]', box).hidden = !me.were.length; $('[data-unsure]', box).hidden = !step; $('.moves [data-none]', box).hidden = none || !!me.found; const report = $('[data-report]', box); report.hidden = true; box.classList.toggle('found', !!me.found); let list;
  if (none) {
    // An honest end: this site doesn't have it. We may know what it is
    const known = me.none ? [] : left.flatMap(i => cards[i].lacking.n), near = closest(plan, left), to = !known.length && me.act.report({ ...cards[near[0]], variant: 'a version that’s missing' });
    ask.textContent = 'This site doesn’t have yours yet.'; hint.textContent = known.length ? `It’s ${known.length < 4 ? '' : 'one of these: '}${either(known.map(x => `“${x}”`))}. ${SOURCE}, and that lacks it.` : `${SOURCE}, and that lacks some versions, most of them from tournaments and from shops abroad.`; opts.className = 'answers all lacks';
    opts.innerHTML = `<h3>${near.length > 1 ? 'These come closest' : 'This one comes closest'}</h3>${near.map(i => `<button type="button" data-one="${i}"><canvas aria-hidden="true"></canvas><b>${esc(named(cards[i]))}</b><em>${cash(cards[i])}</em></button>`).join('')}`; if (to) { report.href = to; report.hidden = false; } // beside Back, where nothing can lie over it
    list = near.map((i, k) => ({ c: cards[i], cv: $$('canvas', opts)[k], near: { strong: true } }));
  } else if (me.found) {
    const c = me.found, note = plan.note?.find(([i]) => i === ours[0])?.[1]; ask.textContent = 'It looks like this one.'; hint.textContent = 'Is all of this the same on yours?'; opts.className = 'answers one';
    opts.innerHTML = `<figure><canvas aria-hidden="true"></canvas></figure><div><b class="name" id="finder-name">${esc(named(c))}</b><p>${esc(place(c))}</p><p class="cost">${cash(c)}</p></div><dl>${facts(plan, ours[0]).map(([k, x]) => `<div><dt>${k}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>${note ? `<p class="note">${esc(note)}</p>` : ''}<div class="does"><button type="button" class="big-one" data-own aria-pressed="false"></button><button type="button" class="soft" data-none>No, mine looks different</button></div>`; own(me); const name = $('.name', opts); if (name.offsetWidth > name.parentNode.clientWidth + 1) opts.classList.add('under'); // text twice as large on a phone
    list = [{ c: cards[ours[0]], cv: $('canvas', opts) }]; play($('figure', opts), [{ transform: 'perspective(900px) rotateY(-180deg) scale(.7)', opacity: 0 }, { transform: 'perspective(900px) rotateY(0) scale(1)', opacity: 1 }], { duration: 900 });
  } else if (!step) {
    // Either nobody can tell them apart by looking, then it says so, or somebody wasn't sure: all that are left, next to each other under one light
    const same = alike(plan, ours); ask.textContent = same ? ours.length === 2 ? 'These two look almost the same.' : 'These look almost the same.' : 'It’s one of these.'; hint.textContent = same || 'Hold your card next to them and tap the one that looks like it.'; opts.className = 'answers all';
    opts.innerHTML = ours.map(i => `<button type="button" data-one="${i}"><canvas aria-hidden="true"></canvas><b>${esc(named(cards[i]))}</b><em>${cash(cards[i])}</em>${same ? '' : `<small>${esc(true_(me, i))}</small>`}</button>`).join('');
    list = ours.map((i, k) => ({ c: cards[i], cv: $('canvas', opts.children[k]), near: { strong: true } }));
  } else {
    const near = NEAR[step.k]; ask.textContent = ASK[step.k](step.a); hint.textContent = HINT[step.k] ?? ''; const n = step.a.length; opts.className = `answers k${n < 6 ? n : n < 7 ? 3 : n < 9 ? 4 : n < 11 ? 5 : 6}${n > 5 ? ' rows' : ''}${near ? ' near' : ''}`; // six are two rows of three
    const pics = pictures(step, left, cards, me.start.id);
    opts.innerHTML = step.a.map((a, i) => `<button type="button" data-i="${i}">${pics[i] ? pics[i].also ? '<span class="two" aria-hidden="true"><canvas></canvas><canvas></canvas></span>' : '<canvas aria-hidden="true"></canvas>' : '<i aria-hidden="true">?</i>'}<span class="says">${esc(a[0])}</span></button>`).join('');
    list = pics.flatMap((x, i) => x ? [...$$('canvas', opts.children[i])].map((cv, k) => ({ c: cards[x.at], cv, near: k ? x.also : x.near })) : []);
  }
  me.shown = list; me.dirty = true; if (!me.found) [...opts.children].forEach((x, i) => play(x, [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: Math.min(i, 8) * 50 }));
  box.scrollTop = 0; ask.focus({ preventScroll: true });
}

// One light over all pictures. It drifts by itself until somebody moves it, and again some time after they've left. Whole cards beside each other are tilted alike: the light lies on every one of them, at the same place, wherever it is over the page.
// A plain mirror is dark as long as no light falls on it, and then it looked like a card without foil: most of the time, and always on a device that wants less motion.
function light(me) {
  const { box } = me; let tx = .5, ty = .55, x = tx, y = ty, free = 0, last = performance.now();
  const to = e => { const r = box.getBoundingClientRect(); tx = clamp((e.clientX - r.left) / r.width); ty = clamp((e.clientY - r.top) / r.height); free = performance.now() + 2600; };
  box.addEventListener('pointermove', to, { passive: true }); box.addEventListener('pointerdown', to, { passive: true });
  const step = now => {
    if (open !== me) return; const dt = Math.min(50, now - last) / 1000; last = now; let took = 0; const again = () => { const pause = rest.on || calm.matches ? 160 : took > 24 ? took * 1.5 : 0; if (pause) setTimeout(() => requestAnimationFrame(step), pause); else requestAnimationFrame(step); }; // a slow device gets fewer pictures a second, and time for fingers
    if (rest.on) return again(); if (!calm.matches && now > free) { const t = now / 1000 * 1.3; tx = .5 + Math.sin(t * .55) * .42; ty = .55 + Math.cos(t * .41) * .3; }
    const k = calm.matches ? 1 : 1 - Math.exp(-dt * (now > free ? 2.2 : 11)); x = mix(x, tx, k); y = mix(y, ty, k); const r = box.getBoundingClientRect();
    const from = performance.now(); for (const o of me.shown) { const b = o.cv.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) continue; const w = o.cv.clientWidth, h = o.cv.clientHeight, on = o.near?.strong && !o.near.zoom && litAt(o.c.area?.kind, patternOf(o.c) === 'plain', x, y); me.lit = me.art.paint(o.cv, o.c, w, h, on ? on[0] * w : r.left + x * r.width - b.left, on ? on[1] * h : r.top + y * r.height - b.top, o.near || {}); } took = performance.now() - from; again();
  }; requestAnimationFrame(step);
}

// Gives the version that was found, when it isn't the one that was open.
export function closeFinder() {
  if (!open) return null; const { box, from, art, found, start } = open; open = null; dlg.classList.remove('with-joined'); art.end();
  if (calm.matches) box.remove(); else play(box, [{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).finished.finally(() => box.remove());
  from?.focus({ preventScroll: true }); return found && found !== start ? found : null;
}
