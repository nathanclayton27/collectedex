// Trades: one's own spares with a link for others, and with someone else's link what the two could swap. Nothing is sent anywhere: the other list is in the link (copies.js).
import { have, lost, SESSION, store, wish } from './pages.js';
import { $, $$, copyText, count, esc, picture, usd } from './app/base.js';
import { byId } from './app/data.js';
import { cardsWith } from './findcards.js';
import { copies, copiesOf, fit, fromTrade, MANY, setCopies, spares, tradeLink } from './copies.js';

const cloud = JSON.parse($('#cloud')?.textContent || 'null'), read = (k, d) => { try { return JSON.parse(store.get('binder-' + k)) ?? d; } catch { return d; } }, some = (n, one) => `${count(n)} ${n === 1 ? one : one + 's'}`;
const them = () => /^#trade=/.test(location.hash) ? fromTrade(new URLSearchParams(location.hash.slice(1)).get('trade')) : null;
let their = null, on = new Set(), match = null;
const dear = l => l.filter(([id]) => byId.has(id)).sort((x, y) => (byId.get(y[0]).price ?? 0) - (byId.get(x[0]).price ?? 0)), sum = ids => ids.reduce((a, id) => a + (byId.get(id)?.price ?? 0), 0), nameOf = c => [c.name, c.no].filter(Boolean).join(' '), about = c => [c.set, c.variant].filter(Boolean).join(', ');
const pic = c => c.img ? `<img crossorigin="anonymous" loading="lazy" src="${esc(c.img.split('#')[0])}"${c.img.includes('#') ? ` data-v="${esc(c.img)}"` : ''} alt="">` : '<i class="no"></i>';
function pictures(box) { for (const i of $$('img[data-v]', box)) { const src = i.dataset.v; delete i.dataset.v; picture(src).then(p => { if (p && i.isConnected) i.src = p.src; }); } }

// ── two lists ── What fits is chosen from the start; a tap leaves it out, or takes in one of the others.
const row = (id, n, note) => { const c = byId.get(id); return `<button type="button" class="it" data-it="${esc(id)}" aria-pressed="${on.has(id)}">${pic(c)}<span><b>${esc(nameOf(c))}</b><em>${esc(about(c))}</em><em>${[c.price == null ? '' : usd(c.price) + (n > 1 && note == null ? ' each' : ''), note ?? (n > 1 ? `${n} spare` : '')].filter(Boolean).join(' · ')}</em></span><i class="tick" aria-hidden="true"></i></button>`; };
const part = (l, head, note) => l.length ? `${head ? `<h3>${head}</h3>` : ''}${l.map(([id, n]) => row(id, n, note)).join('')}` : '';
function two() {
  const who = their.name || 'They', whose = their.name ? esc(their.name) : 'they', has = their.name ? 'has' : 'have', wants = their.name ? 'wants' : 'want', { give, take } = match, only = dear(match.only.map(id => [id, 1])), other = dear(match.new);
  $('h1').textContent = their.name ? `You and ${their.name}` : 'What you could swap';
  $('#t-give').textContent = `You have spare, ${whose === 'they' ? 'they want' : `${who} wants`}`; $('#t-take').textContent = `${who} ${has} spare, you want`;
  const none = (el, t) => { el.previousElementSibling.textContent = t; el.previousElementSibling.hidden = !t; };
  $('#give').innerHTML = part(dear(give), '') + part(only, `${esc(who)} also ${wants} these. You have just one of each.`, 'your only one'); none($('#give'), give.length ? '' : spares().length ? 'None of your spares are on their wish list.' : 'You haven’t marked any spares yet. Open a card you own and set how many you have.');
  $('#take').innerHTML = part(dear(take), '') + part(other.slice(0, 60), `${their.name ? `${esc(their.name)}${/s$/i.test(their.name) ? '’' : '’s'}` : 'Their'} other spares you don’t have${other.length > 60 ? `, the 60 most expensive of ${count(other.length)}` : ''}`); none($('#take'), take.length ? '' : wish.list().length ? 'None of their spares are on your wish list.' : 'Your wish list is empty. Put the cards you want on it, and they show up here.');
  pictures($('#both')); add();
}
const chosen = q => $$(`${q} [data-it][aria-pressed=true]`).map(e => e.dataset.it);
function add() { const g = chosen('#give'), t = chosen('#take'), side = l => l.length ? `${some(l.length, 'card')} (${usd(sum(l)) || 'no price'})` : 'nothing'; $('#sum p').innerHTML = g.length || t.length ? `You give <b>${side(g)}</b>, you get <b>${side(t)}</b>` : 'Tap the cards you’d like to swap.'; $('#message').disabled = !g.length && !t.length; }
$('#both').addEventListener('click', e => { const b = e.target.closest('[data-it]'); if (!b) return; const id = b.dataset.it, now = b.getAttribute('aria-pressed') !== 'true'; now ? on.add(id) : on.delete(id); b.setAttribute('aria-pressed', now); add(); });
$('#message').addEventListener('click', async e => {
  const b = e.currentTarget, lines = l => l.map(id => { const c = byId.get(id); return `- ${nameOf(c)}, ${about(c)}${c.price == null ? '' : `, ${usd(c.price)}`}`; }), g = chosen('#give'), t = chosen('#take'), text = [g.length ? `I’d give you (${usd(sum(g))}):` : '', ...lines(g), t.length ? `${g.length ? '\n' : ''}For yours (${usd(sum(t))}):` : '', ...lines(t)].filter(Boolean).join('\n');
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ text }); return; } catch (x) { if (x.name === 'AbortError') return; } }
  b.textContent = await copyText(text) ? 'Copied' : 'Copying didn’t work'; setTimeout(() => { b.textContent = 'Copy as a message'; }, 2500);
});

// ── one's own ──
function own() {
  const l = dear(spares()), n = l.reduce((a, x) => a + x[1], 0), box = $('#spares'); box.hidden = false; $('.sub', box).textContent = l.length ? `${some(n, 'card')} you can give away, ${usd(l.reduce((a, [id, k]) => a + (byId.get(id).price ?? 0) * k, 0))} at today’s market prices. One of each stays with you.` : 'None yet. Open a card you own and set how many you have. With “Add cards by number” on My collection, cards you have already can become spares too.';
  $('#own').innerHTML = l.map(([id, k]) => { const c = byId.get(id); return `<div class="it" data-own="${esc(id)}">${pic(c)}<span><b>${esc(nameOf(c))}</b><em>${esc(about(c))}</em><em>${c.price == null ? '' : usd(c.price)}</em><span class="step" role="group" aria-label="Copies of ${esc(nameOf(c))}"><button type="button" data-by="-1" aria-label="One less">−</button><b>${k + 1}</b><button type="button" data-by="1" aria-label="One more"${k + 1 >= MANY ? ' disabled' : ''}>+</button></span></span></div>`; }).join(''); pictures($('#own'));
}
$('#own').addEventListener('click', e => { const b = e.target.closest('[data-by]'); if (!b) return; const it = b.closest('[data-own]'), c = byId.get(it.dataset.own), n = copiesOf(c) + +b.dataset.by; setCopies(c.id, n); $('#made').hidden = true; if (n < 2) { own(); lead(); } else { $('.step b', it).textContent = n; own(); lead(); $(`[data-own="${CSS.escape(c.id)}"] [data-by="${b.dataset.by}"]`)?.focus({ preventScroll: true }); } });
$('#link').addEventListener('submit', e => {
  e.preventDefault(); const l = spares(), w = wish.list(); if (!l.length && !w.length) { $('#said').textContent = 'There’s nothing to trade yet: no spares, and no cards on your wish list.'; return; }
  const home = cloud?.home ?? new URL('./', document.baseURI).href; $('#url').value = `${home}trade#${tradeLink({ spares: l, wishes: w, name: $('#who').value })}`; $('#made').hidden = false; $('#said').textContent = `${some(l.length, 'different spare')} and ${count(w.length)} ${w.length === 1 ? 'wish' : 'wishes'} are in it.`; $('#url').select();
});
$('#copy').addEventListener('click', async e => { const b = e.currentTarget; b.textContent = await copyText($('#url').value) ? 'Copied' : 'Press Ctrl+C'; $('#url').select(); setTimeout(() => { b.textContent = 'Copy'; }, 2500); });
if (navigator.share) { $('#send').hidden = false; $('#send').addEventListener('click', () => navigator.share({ title: 'My spare Pokémon cards', url: $('#url').value }).catch(() => {})); }

function lead() { const l = spares(); $('#lead').textContent = their ? (their.cut ? 'The end of this link is missing, so this isn’t the whole list. Ask for it again. ' : '') + (match.give.length || match.take.length ? `${some(match.give.length, 'card')} for ${their.name || 'them'}, ${some(match.take.length, 'card')} for you.` : 'Nothing fits right away. Have a look at the rest of the list.') : l.length ? 'Your spares and your wish list, in one link.' : 'Cards you have more than once are your spares. Share them, and find out who has what you’re missing.'; }
let turn = 0;
async function start() {
  const me = ++turn; have.list(); copies(); their = them(); if (/^#trade=/.test(location.hash) && !their) $('#said').textContent = 'That link is incomplete. Ask for it again.';
  const mine = spares(), wishes = wish.list(), owned = have.list(); match = their && fit({ spares: mine, wishes, owned }, their); if (match) on = new Set([...match.give, ...match.take].map(x => x[0]));
  try { await cardsWith([...mine.map(x => x[0]), ...(their ? [...their.spares.map(x => x[0]), ...match.only] : [])]); } catch (e) { console.error(e); if (me === turn) $('#lead').textContent = lost('The cards didn’t load. Please reload the page.'); return; } if (me !== turn) return;
  $('#both').hidden = !their; $('#mine').hidden = false; if (their) { $('#t-mine').textContent = `Send ${their.name || 'them'} your list`; two(); } own(); $('#spares').hidden = !!their; lead();
}
addEventListener('hashchange', start); addEventListener('pageshow', e => { if (e.persisted) start(); }); addEventListener('storage', e => { if (/^binder-(have|wish|copies)$/.test(e.key)) start(); });
globalThis.fits = true; try { sessionStorage.removeItem('binder-again'); } catch {}
await start();
if (cloud && store.get(SESSION)) import('./account.js').then(m => m.account({ cloud, redraw: start })).catch(console.warn);
