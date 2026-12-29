// What the first view doesn't need: the drawing of foils (foilfx.js) and the pages in 3D (glass.js). Both come when something asks for them. Until then, or when they can't be loaded, the pages are plain, as in a browser without 3D.
import { lazy } from '../get.js';
import { $, app, store } from './base.js';
const FILES = ['balls.js', 'beside.js', 'cosmos.js', 'foilart.js', 'foilfx.js', 'foilkinds.js', 'glass.js', 'mosaic.js', 'pace.js', 'rings3d.js', 'typesheet.js']; // test/later.test.js keeps this right
let real = null, loading = null, lost = false, lean = null, call = 0, asked = false;
const all = () => { if (asked) return; asked = true; for (const f of FILES) document.body.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: new URL(f, import.meta.url).href })); };
const load = () => loading ??= (all(), lazy(() => import('./glass.js'))).then(m => { real = m.Glass; real.lean = lean; }).catch(e => { lost = true; console.warn('Pages without 3D:', e?.message ?? e); });

// The switch for the 3D pages at the very bottom, for those who turned them off or whose device is slow with them. It takes room from the page, so it's there as soon as a binder is.
export function strip(off = store.get('3d', true) === false) {
  let el = $('#fx'); if (!(off || store.get('strained', false))) { el?.remove(); return null; }
  if (!el) { el = document.createElement('div'); el.id = 'fx'; el.innerHTML = '<span></span><button type="button" role="switch">3D pages <i aria-hidden="true"></i></button>'; app.after(el); el.querySelector('button').onclick = () => load().then(() => { if (real) { real.room(); el.querySelector('button').click(); } }); }
  el.querySelector('span').textContent = off ? '' : 'Running slowly?'; el.querySelector('button').setAttribute('aria-checked', !off); return el;
}

export const Glass = {
  room() { if (real) real.room(); else strip(); },
  set lean(f) { lean = f; if (real) real.lean = f; },
  get on() { return !!real?.on; },
  get none() { return lost || !!real?.none; },
  prepare() { load().then(() => real?.prepare()); },
  async show() { if (real) return real.show(); const me = ++call; await load(); if (me === call) return real?.show(); }, // not when something hid it in the meantime
  hide() { call++; real?.hide(); },
  turn(o) { return real.turn(o); }, // only asked for when it's on
  trim() { real?.trim(); },
  warm() { real?.warm(); },
};

export const foilOn = (...a) => (all(), lazy(() => import('./foilfx.js'))).then(m => m.foilOn(...a)).catch(e => { console.warn('A card without its foil:', e?.message ?? e); });
