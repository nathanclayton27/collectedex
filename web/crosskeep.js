// "Keep": what's on the screen becomes a binder of someone's own (made.js), pinned to the front page like every binder that's kept. Pressed again after a change it's still the same binder. Used by Crossroads and by pages that go together.
import { read, store } from './pages.js';
import { keepMade, madeOne, newId } from './made.js';

// what() → { name, ids }: the cards in their order, '' for an empty pocket.
export function keepAs(button, what, { before = button.textContent, after = 'Open the binder' } = {}) {
  const me = { id: null, done: false, at: -1e9, changed(same = false) { me.done = same && !!madeOne(me.id); say(); } };
  const enough = () => new Set(what().ids.filter(Boolean)).size > 1, say = text => { button.textContent = text ?? (me.done ? after : before); button.classList.toggle('done', me.done); button.disabled = !enough(); };
  button.addEventListener('click', () => {
    if (me.done) { if (performance.now() - me.at > 500) location.href = new URL(`?made=${me.id}`, document.baseURI).href; return; }
    const { name, ids } = what(), id = me.id && madeOne(me.id) ? me.id : newId(); if (keepMade({ id, name, size: '3', slots: ids.map((x, i) => x && ids.indexOf(x) === i ? x : '').filter((x, i) => x || !ids[i]) }) === false) { say('No room left'); return; }
    const pins = read('pins', []), key = `made=${id}`; if (!pins.some(p => p?.key === key)) store.set('binder-pins', JSON.stringify([{ key, filter: {} }, ...pins])); me.id = id; me.at = performance.now(); me.done = true; say(); me.kept?.(id);
  });
  say(); return me;
}
