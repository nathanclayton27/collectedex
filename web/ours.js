// One binder for all of you (/ours): family or friends fill one binder of the site together. Who has what, what nobody has, and who's already looking for which card.
// It's kept in the account's database (supabase/shared.sql, asked through sync.js and ours-store.js). What someone has comes from their own collection in this browser, each time they open it or mark a card. What can be worked out without the page is in ours-plan.js.
// Only there when site/cloud.json says "shared" (build.js).
import { lazy } from './get.js';
import { have, lost, SESSION, store, wish } from './pages.js';
import { $, $$, calm, copyText, count, esc, picture, play, signs } from './app/base.js';
import { binderOf, load, needIndex, titleOf } from './app/data.js';
import { forget, remember } from './copies.js';
import { address, other } from './pictures.js';
import { swipes } from './swapbook.js';
import { alike, asked, canShare, cellOf, COLORS, countOf, dayOf, fit, leaf, letters, nameFrom, ownIn, pagesOf, PEOPLE, pocketsOf, says, seenIn, shown, stale, titleFrom, whose } from './ours-plan.js';
import { shared } from './ours-store.js';
import { hold, spent, wait as held } from './often.js';

const cloud = JSON.parse($('#cloud')?.textContent || 'null'), main = $('#ours'), plain = $('#plain'), board = $('#board'), ol = $('.cells', board), side = $('#side'), dlg = $('#sheet'), h1 = $('h1'), wide = matchMedia('(min-width:760px),(min-width:560px) and (max-height:520px)'), site = document.title.split(' · ').at(-1), today = () => new Date().toISOString().slice(0, 10); // the database's day too
const line = (d, w = 24) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`, GLASS = line('M10.500 17a6.500 6.500 0 1 0 0-13a6.500 6.500 0 0 0 0 13zM15.500 15.500l5 5');
const GOOGLE = '<svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M17.640 9.205c0-.638-.057-1.252-.164-1.841H9v3.481h4.844a4.140 4.140 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/><path fill="#34A853" d="M9 18c2.430 0 4.467-.806 5.956-2.180l-2.908-2.259c-.806.540-1.837.859-3.048.859-2.344 0-4.328-1.583-5.036-3.710H.957v2.332A8.997 8.997 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.964 10.710A5.410 5.410 0 0 1 3.682 9c0-.593.102-1.170.282-1.710V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/><path fill="#EA4335" d="M9 3.580c1.321 0 2.508.454 3.440 1.345l2.582-2.580C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.290C4.672 5.163 6.656 3.580 9 3.580z"/></svg>';
const NO = { code: 'This invite doesn’t work any more. Ask for a new one.', full: 'There are six people in it already.', ten: 'You’re in ten shared binders. Leave one first.', slow: 'Too many tries. Wait an hour.', name: 'Just a first name, up to 20 letters.', title: 'The binder can’t have that name. Please take another.', later: 'That’s a lot in a short time. Please try again in a few minutes.', gone: 'This binder isn’t there any more, or you’re not in it.', out: 'Please sign in again.', first: 'Only the one who’s been in it the longest can do that.', line: 'That didn’t work. Check your internet.', again: 'That didn’t work. Please try again.' }, no = e => NO[e?.why] ?? NO.again;

// box: the shared binder as the database has it. pockets: all its pockets, list: those that show, who: who has each of them. st: what's open, kept in the browser's history, so Back closes it and a reload finds it again.
let db, box = null, pockets = [], list = [], who = [], cells = [], names = {}, state = 'getting', matched = false, choosing = false, sure = null, invite = null, turn = 0, top = 0;
const pair = () => wide.matches && board.clientHeight > 260 && board.clientWidth > board.clientHeight * 1.05; // room for two pages side by side
const none = { view: 'all', at: null, sel: null, sheet: null }, st = { ...none }, mine = () => box.members.find(m => m.id === box.me), first = () => box.members[0], color = m => COLORS[m.seat - 1] ?? COLORS[0], kept = store.get('binder-first');
const disc = (m, tag = 'i') => `<${tag}${names[m.id]?.length > 1 ? ' class="long"' : ''} style="--c:${color(m)}">${esc(names[m.id])}</${tag}>`;

// ── a page without cards ──
// The way back: the arrow in the page's head on a phone, the bar's own (places.js) everywhere else.
const way = (href, name) => { Object.assign($('.back'), { href, ariaLabel: name }); const bar = $('.goback'); if (bar) bar.href = href; };
// The title beside the buttons: two lines, three for the longest, and no word in two parts. The letters get narrower, then smaller.
function fitTitle() {
  Object.assign(h1.style, { fontStretch: '', fontSize: '', overflowWrap: '' }); if (!h1.clientWidth) return; const size = parseFloat(getComputedStyle(h1).fontSize), line = document.createRange(); line.selectNodeContents(h1); h1.style.overflowWrap = 'normal';
  for (const [wide, k, most = 2] of [[112, 1], [100, 1], [90, 1], [80, 1], [72, 1], [66, 1], [60, .94], [72, 1, 3], [64, .94, 3], [56, .86, 3], [50, .76, 3]]) { h1.style.fontStretch = `${wide}%`; h1.style.fontSize = `${(size * k).toFixed(1)}px`; if (line.getBoundingClientRect().width <= h1.getBoundingClientRect().width && h1.offsetHeight < size * k * (most * 1.15 + .3)) return; }
  h1.style.overflowWrap = '';
}
new ResizeObserver(fitTitle).observe($('.top')); document.fonts?.ready.then(fitTitle);
function say(html, title = 'Shared binders') { main.dataset.show = 'plain'; plain.hidden = false; board.hidden = side.hidden = true; for (const x of $$('.right>*,#out')) x.hidden = true; $('.back').hidden = false; $('#sum').textContent = ''; h1.textContent = title; fitTitle(); plain.innerHTML = html; box = null; if (asked(location.hash).id) way('ours', 'Shared binders'); else way('collection', 'Profile'); }
function signedOut() {
  if (dlg.open) dlg.close(); const q = asked(location.hash); say(`<p>${'start' in q ? 'Sign in to fill this binder with others.' : 'join' in q ? 'Sign in to open this invite.' : 'Sign in to see your shared binders.'}</p><button type="button" class="google">${GOOGLE}Sign in with Google</button>`);
  // Google sends people back to Profile. From there it goes on to here (ours-send.js).
  $('.google', plain).addEventListener('click', async e => { e.target.disabled = true; try { sessionStorage.setItem('binder-after', 'ours' + location.hash); } catch {} try { if (await (await lazy(() => import('./google.js'), true)).toGoogle(cloud) === false) e.target.disabled = false; } catch (x) { console.warn(x); e.target.disabled = false; told('That didn’t load. Please try again.'); } });
}
async function all() {
  const l = await db.list(); note(l.length); await needIndex(); const cover = b => { const src = binderOf(b.address)?.src; return src ? `<img crossorigin="anonymous" src="${esc(address(src))}" alt="">` : '<span class="none"></span>'; };
  say(l.length ? `<ul class="mine">${l.map(b => { names = letters(b.members); return `<li><a href="ours#${b.id}">${cover(b)}<span><b>${esc(b.title)}</b><span class="dots" role="img" aria-label="${esc(b.members.map(m => m.id === b.me ? 'You' : m.name).join(', '))}">${b.members.map(m => disc(m, 'b')).join('')}</span></span></a></li>`; }).join('')}</ul>` : '<p>No shared binders yet.</p><a class="white" href="./">All binders</a>');
}
// How many there are, for ours-send.js: without any, nothing is asked after a mark elsewhere on the site.
const note = n => store.set('binder-ours', JSON.stringify({ n, day: today() }), false);
let quiet = 0; function told(text, link) { const t = $('#told'); t.innerHTML = esc(text) + (link ? ` <a href="collection#settings">${esc(link)}</a>` : ''); t.hidden = false; clearTimeout(quiet); quiet = setTimeout(() => { t.hidden = true; }, link ? 9000 : 4500); }

// ── opening one ──
async function binder(key) { await needIndex(); const b = binderOf(key); if (!canShare(b)) return null; await load(b); paint(b.src); return Object.assign(pocketsOf(b.all, b), { title: titleOf(b) }); }
async function paint(src) { const i = src && await picture(address(src)), c = $('#art'); if (!i) return; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); c.classList.add('in'); }
async function open(id, my) {
  const b = await db.open(id); if (my !== turn) return; const got = await binder(b.address); if (my !== turn) return;
  if (!got) { say('<p>This binder isn’t on the site any more.</p><a class="white" href="ours">Shared binders</a>', b.title); return; }
  pockets = got; Object.assign(st, none, history.state?.ours); if (st.sheet === 'start' || st.sheet === 'join') st.sheet = null; adopt(b, true);
}
// b: as the database has it now. What's mine comes from this browser, as soon as it's known whose cards are in it.
function adopt(b, anew) {
  const had = box?.id; box = b; names = letters(b.members); if (box.id) sent = [...mine().cards]; if (matched || !box.id) mine().cards = ownIn(pockets, have.has);
  const now = shown(pockets, b.members); if (anew || had !== b.id || now.length !== list.length) { list = now; build(); }
  if (st.view !== 'all' && st.view !== 'none' && !b.members.some(m => m.id === st.view)) st.view = 'all'; if (st.sel >= list.length) st.sel = null;
  main.dataset.show = 'board'; plain.hidden = true; board.hidden = side.hidden = false; way('ours', 'Shared binders'); h1.textContent = b.title; fitTitle(); document.title = `${b.title} · ${site}`;
  again(anew); render(anew ? null : st); if (matched) push(0); if (anew && box.id && state === 'waiting') mayMark();
}
function build() {
  ol.innerHTML = list.map(({ card: c }, i) => `<li data-i="${i}"><button type="button" class="cell"><span class="pic">${signs(c.name)}${c.img ? `<img crossorigin="anonymous" loading="lazy" decoding="async" src="${esc(c.img)}" alt="" draggable="false">` : ''}</span><span class="dots"></span></button></li>`).join(''); cells = [...ol.children];
}
// A picture that isn't there is asked for at its other address, once. After that the name under it shows.
board.addEventListener('error', e => { const i = e.target, twin = i.tagName === 'IMG' && !i.dataset.twin && other(i.src); if (twin) { i.dataset.twin = 1; i.src = twin; } else if (i.tagName === 'IMG') i.remove(); }, true);
document.addEventListener('load', e => { const i = e.target; if (i.tagName === 'IMG' && i.src.includes('#v=')) lazy(() => import('./stamps.js')).then(m => m.dress(i)).catch(() => {}); }, true);

// ── what's on it ── The dots, the people, the numbers and the box of the chosen card. Only what has changed is drawn.
const put = (el, html) => { if (el.drawn === html) return; const a = document.activeElement, at = el.contains(a) && Object.entries(a.dataset).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`)[0]; el.drawn = html; el.innerHTML = html; if (at) $(at, el)?.focus({ preventScroll: true }); };
function again(anew) {
  who = whose(list, box.members);
  cells.forEach((li, i) => {
    const w = who[i], b = li.firstChild, c = list[i].card, key = w.has.map(m => m.id + names[m.id]).join() + '|' + (w.looks?.id ?? ''); b.ariaLabel = `${c.name}${c.no ? `, ${c.no}` : ''}. ${says(w, box.me)}`; if (li.key === key) return; const had = new Set(li.had ?? []); li.key = key; li.had = w.has.map(m => m.id);
    $('.dots', b).innerHTML = w.has.map(m => disc(m, 'b')).join(''); if (!anew) $$('.dots b', b).forEach((x, k) => x.classList.toggle('new', !had.has(w.has[k].id))); $('em', b)?.remove(); if (w.looks) b.insertAdjacentHTML('beforeend', `<em style="--c:${color(w.looks)}">${GLASS}</em>`);
  });
  const me = mine(), l = [me, ...box.members.filter(m => m !== me)], tile = m => { const n = countOf(m.id, who); return `<button type="button" data-view="${m.id}" aria-pressed="${st.view === m.id}" style="--c:${color(m)}" aria-label="${m === me ? 'You' : esc(m.name)}, ${count(n)} card${n === 1 ? '' : 's'}">${disc(m)}<b>${m === me ? 'You' : esc(m.name)}</b><small>${count(n)}${m !== me && stale(m.seen, today()) ? `<span>${dayOf(m.seen, today())}</span>` : ''}</small></button>`; };
  put($('.who', side), l.map(tile).join('') + (l.length < PEOPLE ? '<button type="button" class="ask" data-do="invite"><i>+</i><b>Invite</b></button>' : '')); for (const b of $$('.seg [data-view]', side)) b.ariaPressed = st.view === b.dataset.view;
  head(); info(); if (dlg.open && st.sheet === 'people') people();
}
function head() {
  const n = list.length, m = box.members.find(x => x.id === st.view), k = st.view === 'none' ? n - countOf(null, who) : countOf(m?.id, who), two = pair(), pages = pagesOf(n), open = st.at !== null || st.sel !== null;
  put($('#sum'), st.at !== null ? `${two && st.at + 2 <= pages ? `Pages <b>${st.at + 1}</b> and <b>${st.at + 2}</b>` : `Page <b>${st.at + 1}</b>`} of ${pages}` : st.view === 'none' ? `<b>${count(k)}</b> to go` : `<b>${count(k)}</b> of ${count(n)}${m && m.id !== box.me && dayOf(m.seen, today()) !== 'today' ? ` · ${dayOf(m.seen, today())}` : ''}`); $('.howfar i').style.transform = `scaleX(${n ? (st.view === 'none' ? n - k : k) / n : 0})`;
  $('#out').hidden = !open; $('.back').hidden = open; $('#people').hidden = !box.id || st.at !== null; $('#out').ariaLabel = st.at !== null ? 'Back to the whole binder' : 'Close'; for (const b of $$('[data-turn]')) { b.hidden = st.at === null; b.disabled = +b.dataset.turn < 0 ? !st.at : st.at + (two ? 2 : 1) >= pages; }
}
function info() {
  const box2 = $('.info', side), p = list[st.sel]; box2.hidden = !p; if (!p) return;
  const w = who[st.sel], has = p.all.some(have.has), c = p.card, taken = w.has.length || w.looks && w.looks.id !== box.me; put($('p', box2), `<b>${signs(c.name)}</b> ${esc(c.no)}<br>${esc(says(w, box.me, p))}`); $('.do', box2).classList.toggle('many', choosing);
  // A card with several versions: which one is it?
  put($('.do', box2), choosing ? p.all.map(v => `<button type="button" class="soft" data-own="${esc(v.id)}" aria-pressed="${have.has(v)}">${esc(v.variant || 'Regular')}</button>`).join('') : `<button type="button" class="soft" data-do="have" aria-pressed="${has}">I’ve got it</button><button type="button" class="soft" data-do="look" aria-pressed="${w.looks?.id === box.me}"${taken ? ' disabled' : ''}>I’ll look for it</button>`);
}

// ── where the cards lie ── glide: from where they were.
function lay(glide, turned = 0) {
  const W = board.clientWidth - 8, H = board.clientHeight - 14; if (!box || W < 1 || H < 1) return; const two = pair(), was = new Map(); if (glide && !calm.matches) for (const li of cells) if (!li.hidden) { const r = li.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) was.set(li, r); }
  if (st.at !== null) st.at = Math.min(st.at, pagesOf(list.length) - 1), two && (st.at -= st.at % 2); const on = st.at !== null ? list.slice(st.at * 9, (st.at + (two ? 2 : 1)) * 9).map((_, i) => st.at * 9 + i) : seenIn(st.view, who), there = new Set(on); let w, g;
  cells.forEach((li, i) => { li.hidden = !there.has(i); li.style.gridArea = ''; }); ol.classList.toggle('leaf', st.at !== null); ol.classList.toggle('two', st.at !== null && two); let scrolls = false;
  if (st.at !== null) { const f = leaf(W - 14, H - 14, two); ({ w, g, scrolls } = f); ol.style.setProperty('--mid', f.mid + 'px'); on.forEach(i => { const [r, c] = cellOf(i, two); cells[i].style.gridArea = `${r}/${c}`; }); }
  else { const f = fit(on.length, W, H, { min: wide.matches ? 44 : 24, most: wide.matches ? 230 : 170 }); ({ w, g, scrolls } = f); ol.style.setProperty('--all', f.cols * w + (f.cols - 1) * g + 1 + 'px'); step = f.cols; }
  ol.style.setProperty('--w', w + 'px'); ol.style.setProperty('--g', g + 'px'); ol.classList.toggle('tiny', w < 46); board.classList.toggle('scrolls', scrolls); if (st.at === null && !on.length) ol.style.setProperty('--all', '100%');
  // Tab goes to one card of the whole binder, and the arrow keys from there. On an open page to each of its cards.
  const one = there.has(st.sel) ? st.sel : on[0]; cells.forEach((li, i) => { li.firstChild.tabIndex = st.at !== null || i === one ? 0 : -1; i === st.sel ? li.firstChild.setAttribute('aria-current', 'true') : li.firstChild.removeAttribute('aria-current'); });
  if (turned && !calm.matches) play(ol, [{ transform: `translateX(${turned * 70}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340, fill: 'none' });
  if (glide !== undefined) { const li = scrolls && st.at !== null && there.has(st.sel) && cells[st.sel]; board.scrollTop = li ? ol.offsetTop + li.offsetTop + li.offsetHeight + 14 - board.clientHeight : st.at === null && st.view === 'all' ? top : 0; }
  if (!glide || calm.matches) return; let n = 0;
  for (const i of on) { const li = cells[i], b = li.getBoundingClientRect(), a = was.get(li); if (b.bottom < 0 || b.top > innerHeight || n > 240) continue; n++; const o = { duration: a ? 620 : 380, delay: a ? 0 : (n % 17) * 6, easing: 'cubic-bezier(.3,.9,.25,1)', fill: 'backwards' }; li.animate(a ? [{ transform: `translate(${a.x + a.width / 2 - b.x - b.width / 2}px,${a.y + a.height / 2 - b.y - b.height / 2}px) scale(${a.width / b.width})` }, { transform: 'none' }] : [{ transform: 'scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], o); }
}
let step = 1; new ResizeObserver(() => { if (box) { lay(); info(); head(); } }).observe(board);

// ── what's open ── go: something else is open now. on: with an entry of its own in the browser's history, so Back closes it.
function go(change, on) { const was = { ...st }; if (st.at === null && st.view === 'all') top = board.scrollTop; Object.assign(st, change); if (!('sel' in change) || change.sel !== was.sel) choosing = false; const { deep = 0 } = history.state ?? {}; history[on ? 'pushState' : 'replaceState']({ ...history.state, ours: { ...st }, deep: deep + !!on }, ''); render(was); }
function back() { if (history.state?.deep) history.back(); else go({ at: null, sel: null, sheet: null }); }
function render(was) {
  if (!box) return; sure = null; const moved = !was || was.at !== st.at || was.view !== st.view, turned = was && was.at !== null && st.at !== null && was.at !== st.at ? Math.sign(st.at - was.at) : 0;
  for (const b of $$('[data-view]', side)) b.ariaPressed = st.view === b.dataset.view; info(); head(); if (moved) lay(!!was && !turned, turned); else for (const [i, li] of cells.entries()) i === st.sel ? li.firstChild.setAttribute('aria-current', 'true') : li.firstChild.removeAttribute('aria-current');
  if (st.sheet) { ({ people, invite: inviting })[st.sheet]?.(); if (!dlg.open && dlg.innerHTML) dlg.showModal(); } else if (dlg.open) { dlg.close(); if (was?.sheet === 'invite') reread(); }
}
addEventListener('popstate', () => { if (typeof history.state?.seek === 'string' || history.state?.add) return; const q = asked(location.hash); if (!box || q.id !== box.id && box.id) return route(); if (!box.id) return; const was = { ...st }; choosing = false; Object.assign(st, none, history.state?.ours); render(was); });
const turnTo = by => { if (st.at === null) return; const to = st.at + by * (pair() ? 2 : 1); if (to >= 0 && to < pagesOf(list.length)) go({ at: to, sel: null }); }; swipes(board, turnTo);
board.addEventListener('click', e => {
  const i = +(e.target.closest('li')?.dataset.i ?? -1); if (i < 0) return; if (st.at !== null) return go({ sel: st.sel === i ? null : i }); if (st.view === 'all') return go({ at: Math.floor(i / 9), sel: i }, true);
  if (st.sel === i) back(); else go({ sel: i }, st.sel === null);
});
addEventListener('keydown', e => {
  if (!box || dlg.open || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented || e.target.matches?.('input')) return; if (e.key === 'Escape' && (st.at !== null || st.sel !== null)) { e.preventDefault(); back(); return; }
  const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -step, ArrowDown: step }[e.key]; if (!by) return; if (st.at !== null) { if (Math.abs(by) === 1 && !e.target.closest('.places,#side')) { e.preventDefault(); turnTo(by); } return; }
  const li = e.target.closest('.cells li'); if (!li) return; e.preventDefault(); const on = cells.filter(x => !x.hidden), to = on[on.indexOf(li) + by]; if (to) { li.firstChild.tabIndex = -1; to.firstChild.tabIndex = 0; to.firstChild.focus(); }
});
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !box) return; const { view, do: act, own, turn: by } = b.dataset;
  if (b.id === 'out') return back(); if (b.id === 'people') return go({ sheet: 'people' }, true); if (by) return turnTo(+by);
  if (view) { const v = view === st.view && view !== 'all' ? 'all' : view; if (st.at !== null || st.sel !== null) go({ view: v, at: null, sel: null }); else go({ view: v }); return; }
  if (act === 'invite') return go({ sheet: 'invite' }, true); const p = list[st.sel]; if (!p) return;
  if (act === 'have') { if (!mayMark()) return; if (p.all.length > 1) { choosing = true; info(); $('.do button', side)?.focus({ preventScroll: true }); } else mark(p, p.all[0]); } else if (own) { const c = p.all.find(v => v.id === own); if (c && mayMark()) mark(p, c); } else if (act === 'look') look(p, b.ariaPressed !== 'true');
});

// ── my cards ── Marked here, they're marked in the collection. From there they go to the others.
let sent = [], wait = 0, work = Promise.resolve(); const later = f => work = work.then(f).catch(failed); // one after the other
const mayMark = () => { if (state !== 'waiting') return true; told('First: are the cards in this browser yours?', 'Answer'); return false; };
function mark(p, c) {
  const on = !have.has(c); have.mark(c, on); on ? remember([c.id]) : forget([c.id]); if (on && wish.has(c)) wish.mark(c, false); if (!have.kept()) told('This browser isn’t saving your cards.');
  const l = on && mine().looks.length && who[st.sel]?.looks?.id === box.me; local(); if (l) look(p, false, true); push();
}
function local() { if (!box || !matched && box.id) { if (box && state !== 'waiting') { mine().cards = ownIn(pockets, have.has); again(); } return; } mine().cards = ownIn(pockets, have.has); again(); }
function push(ms = 500) { clearTimeout(wait); wait = setTimeout(() => later(save), ms); }
async function save() {
  if (!box?.id || !matched) return; const id = box.id, own = ownIn(pockets, have.has), me = mine(); if (alike(own, sent) && me.seen === today()) return;
  const ms = held({ rest: true }); if (ms) return push(ms); spent(JSON.stringify(own).length); const n = await db.save(id, own); if (box?.id !== id) return; sent = own; me.seen = today(); await next(n);
}
// n: how many changes the binder has after mine. One more than I knew of: it's only mine that's new. Otherwise somebody else did something in between.
const next = async n => { if (n === box.changes || n === box.changes + 1) box.changes = n; else await fetchAgain(); };
async function fetchAgain() { if (!box?.id) return; const id = box.id, b = await db.open(id, box.changes); if (b && box?.id === id) adopt(b); }
let last = -1e4, soon = 0; const reread = () => { clearTimeout(soon); if (!box?.id) return; const left = last + 1500 - performance.now(); if (left > 0) { soon = setTimeout(reread, left); return; } last = performance.now(); later(fetchAgain); }; // focus and visibility come together
function failed(e) { console.warn(e); if (!box) return; if (e?.why === 'gone') { if (dlg.open) dlg.close(); say(`<p>${NO.gone}</p><a class="white" href="ours">Shared binders</a>`, h1.textContent); note(-1); return; } if (e?.why === 'out') return; if (e?.why === 'later') { hold(); return push(held({ rest: true })); } told(e?.why === 'line' ? 'Can’t reach the others right now.' : NO.again); clearTimeout(wait); wait = setTimeout(() => later(save), 30_000); }
function look(p, yes, aside) { // aside: it only goes along with a mark, so there's nothing to say about it
  const m = mine(), was = m.looks, id = was.find(x => p.all.some(c => c.id === x)) ?? p.id; m.looks = yes ? [...was, id] : was.filter(x => x !== id); again(); if (!box.id) return;
  later(async () => { try { const n = await db.look(box.id, id, yes); await next(n); } catch (e) { m.looks = was; if (e.why !== 'taken') { again(); if (e.why === 'later' && !aside) told(NO.later); throw e; } await fetchAgain(); again(); told(`${who[list.indexOf(p)]?.looks?.name ?? 'Somebody else'} is already looking for it.`); } });
}

// ── the windows over it ──
const X = '<button type="button" class="x" aria-label="Close" data-shut></button>', win = (title, html) => { dlg.innerHTML = `${X}<h2 id="sheet-name">${esc(title)}</h2>${html}`; dlg.setAttribute('aria-labelledby', 'sheet-name'); };
dlg.addEventListener('cancel', e => { e.preventDefault(); shut(); }); dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-shut]')) shut(); });
const shut = () => { if (box?.id) back(); else { dlg.close(); location.hash = ''; if (!asked(location.hash).start) route(); } };

function people() {
  const boss = first().id === box.me, alone = box.members.length === 1, row = m => { const n = countOf(m.id, who), d = dayOf(m.seen, today()); return `<li>${disc(m)}<span><b>${m.id === box.me ? `${esc(m.name)} (you)` : esc(m.name)}</b><small>${count(n)} of ${count(list.length)} · ${d}</small></span>${boss && m.id !== box.me ? `<button type="button" class="soft" data-out="${m.id}" aria-label="Remove ${esc(m.name)}">Remove</button>` : ''}</li>`; };
  const ask = sure && { out: [`Remove ${esc(box.members.find(m => m.id === sure.who)?.name)}?`, 'Remove'], leave: alone ? ['Delete this binder?', 'Delete it'] : [`Leave ${esc(box.title)}?${boss ? ` ${esc(box.members[1].name)} takes over.` : ''}`, 'Leave'], end: [`End it for all ${box.members.length} of you?`, 'End it'] }[sure.what];
  const at = document.activeElement?.closest?.('#sheet') && document.activeElement.dataset; win(box.title, `<div class="in"><ul class="folk">${box.members.map(row).join('')}</ul>${ask ? `<div class="sure" role="group"><p>${ask[0]}</p><div class="two"><button type="button" class="white" data-yes>${ask[1]}</button><button type="button" class="soft" data-not>Cancel</button></div></div>` : `<div class="two"><button type="button" class="soft" data-ask="leave">${alone ? 'Delete it' : 'Leave'}</button>${boss && !alone ? '<button type="button" class="soft" data-ask="end">End it for all</button>' : ''}</div>`}</div>`);
  if (ask) $('[data-yes]', dlg).focus({ preventScroll: true }); else if (at) ($(at.out ? `[data-out="${at.out}"]` : '[data-ask]', dlg) ?? $('.x', dlg)).focus({ preventScroll: true });
}
dlg.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || st.sheet !== 'people' || !box) return; const { out, ask } = b.dataset;
  if (out) { sure = { what: 'out', who: out }; people(); } else if (ask) { sure = { what: ask }; people(); } else if ('not' in b.dataset) { sure = null; people(); }
  else if ('yes' in b.dataset) { const { what, who: whom } = sure, id = box.id; b.disabled = true; try { if (what === 'end') await db.end(id); else await db.leave(id, whom ?? null); } catch (x) { console.warn(x); sure = null; if (x.why === 'gone') return failed(x); people(); told(no(x)); return; }
    sure = null; if (what === 'out') { await later(fetchAgain); people(); return; } dlg.close(); note(-1); history.replaceState({}, '', location.pathname); Object.assign(st, none); route(); }
});
async function inviting() {
  const id = box.id; win('Let someone in', '<div class="in"><div class="qrbox"></div><p class="until"></p></div>'); if (!dlg.open) dlg.showModal();
  let code; try { code = await db.invite(id); } catch (e) { console.warn(e); if (st.sheet === 'invite') win('Let someone in', `<div class="in"><p class="until">${no(e)}</p></div>`); return; } if (st.sheet !== 'invite') return;
  const link = new URL(`ours#join=${code}`, document.baseURI).href, at = new Date(Date.now() + 864e5).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); invite = link;
  $('.until', dlg).textContent = `Works once, until tomorrow ${at}`; $('.in', dlg).insertAdjacentHTML('beforeend', `<div class="two">${navigator.share ? '<button type="button" class="white" data-send>Send it</button>' : ''}<button type="button" class="${navigator.share ? 'soft' : 'white'}" data-copy>Copy the link</button></div>${first().id === box.me ? '<button type="button" class="soft" data-recall>Take invites back</button>' : ''}`);
  // Sent to the wrong chat: none of the binder's open invites lets anybody in any more, whoever made them. Only the one in charge can, and only here, where there's always one open.
  $('[data-recall]', dlg)?.addEventListener('click', async e => { e.target.disabled = true; try { await db.recall(id); } catch (x) { console.warn(x); e.target.disabled = false; if (x.why === 'gone') failed(x); else told(no(x)); return; } if (st.sheet !== 'invite') return; invite = null; win('Let someone in', '<div class="in"><p class="until" role="status">No invite works any more.</p><button type="button" class="white" data-anew>New invite</button></div>'); $('[data-anew]', dlg).addEventListener('click', inviting); $('[data-anew]', dlg).focus({ preventScroll: true }); });
  $('[data-send]', dlg)?.addEventListener('click', () => navigator.share({ title: `${box.title}, together`, url: link }).catch(() => {})); $('[data-copy]', dlg).addEventListener('click', async e => { e.target.textContent = await copyText(link, dlg) ? 'Copied' : 'It didn’t copy'; });
  lazy(() => import('./swapcode.js'), true).then(m => { if (invite === link && $('.qrbox', dlg)) $('.qrbox', dlg).innerHTML = m.drawn(link); }).catch(() => {});
}
// Someone's first name, before they start one or come into one.
function ask(title, button, more, does) {
  win(title, `<form class="in"><label>Your first name<input name="me" maxlength="24" autocomplete="given-name" autocapitalize="words" spellcheck="false" enterkeyhint="go" required></label>${more}<p class="wrong" role="alert"></p><button class="white">${button}</button></form>`); const f = $('form', dlg), b = $('.white', f); f.noValidate = true; try { f.me.value = nameFrom(JSON.parse(kept)); } catch {}
  f.addEventListener('submit', async e => { e.preventDefault(); const me = nameFrom(f.me.value), bad = $('.wrong', f); if (!me) { bad.textContent = f.me.value.trim() ? 'Letters only, please.' : 'What’s your first name?'; f.me.focus(); return; } f.me.value = me; b.disabled = true; bad.textContent = ''; try { await does(me, f); store.set('binder-first', JSON.stringify(me)); } catch (x) { console.warn(x); bad.textContent = no(x); b.disabled = false; } });
  if (!dlg.open) dlg.showModal(); if (matchMedia('(pointer:fine)').matches) f.me.focus();
}
const enter = async (id, sheet) => { dlg.close(); note(-1); history.replaceState({}, '', `#${id}`); box = null; const my = ++turn; await open(id, my).catch(x => { throw x; }); if (sheet && box) go({ sheet }, true); };
async function begin(key, my) {
  const l = await db.list(); note(l.length); if (my !== turn) return; const there = l.find(b => b.address === key); if (there) { history.replaceState({}, '', `#${there.id}`); return open(there.id, my); }
  const got = await binder(key); if (my !== turn) return; if (!got) { say('<p>There’s no such binder.</p><a class="white" href="./">All binders</a>'); return; }
  pockets = got; Object.assign(st, none); adopt({ id: null, address: key, title: got.title, changes: 0, me: 'me', members: [{ id: 'me', seat: 1, name: 'You', cards: [], looks: [], seen: today() }] }, true);
  ask('Fill it together', 'Start', `<label>Name of the binder<input name="called" maxlength="60" autocomplete="off" value="${esc(got.title)}" required></label>`, async (me, f) => enter(await db.start(key, titleFrom(f.called.value) || got.title, me), 'invite'));
}

// ── who's here ──
async function route() {
  const my = ++turn, q = asked(location.hash); if (!store.get(SESSION)) return signedOut(); if (!db) return; if (dlg.open) dlg.close(); say('<p>Loading…</p>');
  try {
    if (q.id) await open(q.id, my); else if (q.start) await begin(q.start, my);
    else if (q.join) { say(''); ask('You’re invited', 'Join', '<p>The others in it will see your first name and which of its cards you have.</p>', async me => enter(await db.join(q.join, me))); } else if ('join' in q) say('<p>This invite isn’t complete. Ask for it again.</p><a class="white" href="ours">Shared binders</a>'); else await all();
  } catch (e) { if (my !== turn) return; console.warn(e); if (e?.why === 'out') return signedOut(); say(`<p>${e?.why && e.why !== 'line' ? no(e) : lost('It didn’t load. Please try again.')}</p><a class="white" href="ours">Shared binders</a>`); }
}
const tell = ({ user, state: now }) => {
  const was = state; state = now; if (!user) { matched = false; signedOut(); return; } if (now === 'saved') matched = true; if (now === 'waiting') matched = false;
  if (now === 'saved' && box) { if (box.id && was !== 'saved') local(); push(0); } if (now === 'waiting' && was !== 'waiting' && box?.id) mayMark();
};
if (!store.get(SESSION)) signedOut();
else lazy(() => import('./account.js')).then(m => m.account({ cloud, tell, redraw: () => { have.list(); local(); } })).then(sync => { db = shared(sync.call); return route(); }).catch(e => { console.warn(e); say(`<p>${lost('It didn’t load. Please try again.')}</p>`); });
have.watch(() => { have.list(); local(); push(); }); addEventListener('hashchange', () => { if (box?.id ? asked(location.hash).id !== box.id : !dlg.open) route(); });
for (const on of ['focus', 'online']) addEventListener(on, reread); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reread(); });
