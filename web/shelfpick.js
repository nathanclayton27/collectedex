// Which binders stand on the shelf (shelf.js, stand.js): first what's off it, so it's easy to put back, then what stands there, each with a switch. The search finds every other binder.
import { line, putOn, stand, stands, takeOff } from './stand.js';
import { made, nameless } from './made.js';
import { read } from './pages.js';

const count = n => n.toLocaleString('en-US');
// data: app/data.js. sets(): the ones someone has cards of. name(key): what a spine says, if there is one. changed(): the shelf has to be drawn again.
export function picker({ data, sets, esc, name, changed }) {
  const dlg = document.getElementById('onshelf'), box = dlg.querySelector('.lns'), field = dlg.querySelector('input'), undo = new Map(); let turn = 0;
  const own = key => key.startsWith('made=') && made().find(m => `made=${m.id}` === key), some = key => sets().find(s => s.key === key);
  async function about(key) {
    const m = own(key), s = some(key); if (key.startsWith('made=')) return m && { key, name: m.name || nameless, note: `${count(m.slots.filter(Boolean).length)} card${m.slots.filter(Boolean).length === 1 ? '' : 's'}`, b: data.binderOf(key) };
    const b = await data.findBinder(key).catch(() => null); return b && { key: b.key, name: name(key) ?? data.titleOf(b), note: s ? `${count(read('prints', true) !== false ? s.own : s.have)} of ${count(read('prints', true) !== false ? s.all : s.cards)}` : b.type, b };
  }
  const row = ({ key, name, note, b }) => `<button type="button" class="ln" role="switch" aria-checked="${stands(key, !!some(key))}" data-key="${esc(key)}"><i class="bit" style="--c:${b.hero};--d:${b.heroDark}"></i><span><b>${esc(name)}</b><small>${esc(note)}</small></span><i class="sw"></i></button>`;
  async function draw() {
    const mine = ++turn, text = field.value.trim();
    if (text) { const seen = new Set(), l = (data.search(text)?.list ?? []).filter(x => !x.card && !x.kind && !/^(plan|cards)=/.test(x.b.key) && !seen.has(x.b.key) && seen.add(x.b.key)).slice(0, 24), all = (await Promise.all(l.map(x => about(x.b.key)))).filter(Boolean); if (mine === turn) box.innerHTML = all.map(row).join('') || '<p>No binder found.</p>'; return; }
    const v = stand(), on = line(made(), sets(), v).map(x => x.key), pins = read('pins', []).map(p => p?.key).filter(k => typeof k === 'string' && !/^(made|plan|cards)=/.test(k)), gone = [...new Set([...Object.keys(v).filter(k => v[k] === false), ...pins])].filter(k => !on.includes(k)), [a, b] = await Promise.all([gone, on].map(async l => (await Promise.all(l.map(about))).filter(Boolean))); if (mine !== turn) return;
    box.innerHTML = `${a.length ? `<h3>Not on your shelf</h3>${a.map(row).join('')}` : ''}${b.length ? `${a.length ? '<h3>On your shelf</h3>' : ''}${b.map(row).join('')}` : ''}`;
  }
  // A row stays where it is after a press: it may have been a mistake.
  box.addEventListener('click', e => { const el = e.target.closest('[data-key]'); if (!el) return; const { key } = el.dataset, on = el.getAttribute('aria-checked') !== 'true'; if (!on) undo.set(key, takeOff(key)); else if (undo.has(key)) { undo.get(key)(); undo.delete(key); if (!stands(key, !!some(key))) putOn(key, !!some(key)); } else putOn(key, !!some(key)); el.setAttribute('aria-checked', on); changed(); });
  let later; field.addEventListener('input', () => { clearTimeout(later); later = setTimeout(draw, 180); }); dlg.querySelector('form').addEventListener('submit', e => { e.preventDefault(); clearTimeout(later); draw(); });
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.close')) dlg.close(); });
  return { async open() { field.value = ''; box.innerHTML = ''; await draw(); if (!dlg.open) dlg.showModal(); box.scrollTop = 0; } };
}
