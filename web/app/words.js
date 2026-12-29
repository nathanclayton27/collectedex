// A page once more as text, under the binder, or at the end of the front page: what's in it, its cards by name, and links to their Pokémon, sets and artists. build/written.js writes it.
// It's for whoever scrolls down. And search engines keep a page the way it is after its scripts have run: without this they'd know a binder's name and four numbers, but none of its cards.
// A page has its own text from the start. A binder that's opened on another page gets it from its own page, but only when someone scrolls there.
import { getFile } from '../get.js';
import { keyIn, pathOf, PLACES, tabTitle } from '../share.js';

// Only what has a page of its own: nobody's collection, no list someone made.
export const hasWords = b => !b || !b.ids && Object.hasOwn(PLACES, b.key.slice(0, b.key.indexOf('=')));
// begun: the binder this page was made for, null for the front page. root: the path of the site's folder.
export function wordsUnder(app, { begun, root = '/', front = '' }) {
  let box = app.querySelector('.written'), mine = begun ?? ''; const FRESH = 'written to-come';
  // Its pictures wait for the first scroll as well (.seen in app.css). One pixel less than the window: right under the binder isn't in it yet.
  const near = new IntersectionObserver(l => { if (l.some(x => x.isIntersecting)) seen(); }, { root: app, rootMargin: '0px 0px -1px' });
  async function seen() {
    near.disconnect(); const to = box, key = mine; to.classList.add('seen'); if (!to.classList.contains('to-come')) return;
    try {
      const from = new DOMParser().parseFromString(await getFile(key ? pathOf(key) : './', r => r.text()), 'text/html').querySelector('.written'); if (!from) throw new Error(`no text for ${key || 'the front page'}`);
      to.innerHTML = from.innerHTML; to.classList.remove('to-come');
    } catch (e) { console.warn(e); if (box === to) mine = null; to.remove(); } // asked for again the next time that binder is drawn
  }
  return {
    // After each time the page is drawn. b: the binder, nothing on the front page.
    show(b) {
      near.disconnect(); if (!hasWords(b)) return; const key = b?.key ?? '';
      if (!box || mine !== key) { box = document.createElement('article'); box.className = FRESH; const h = document.createElement('h1'); h.textContent = b ? tabTitle(b.key, b.name) : front; box.append(h); mine = key; }
      app.append(box); if (!box.classList.contains('seen') || box.classList.contains('to-come')) near.observe(box);
    },
    // The binder one of its links leads to, so it opens like any other without loading a page. null for the rest of them (About, Privacy, every set by year).
    keyOf: a => a.origin === location.origin && a.pathname.startsWith(root) ? keyIn(a.pathname.slice(root.length)) : null,
  };
}
