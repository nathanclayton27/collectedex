// What the first view doesn't need: the drawing of foils (foilfx.js) and the pages in 3D (glass.js). Both come when something asks for them. Until then, or when they can't be loaded, the pages are plain, as in a browser without 3D.
import { lazy } from '../get.js';
const FILES = ['balls.js', 'beside.js', 'cosmos.js', 'foilart.js', 'foilfx.js', 'foilkinds.js', 'glass.js', 'mosaic.js', 'pace.js', 'rings3d.js', 'typesheet.js']; // test/later.test.js keeps this right
let real = null, loading = null, lost = false, lean = null, call = 0, asked = false;
const all = () => { if (asked) return; asked = true; for (const f of FILES) document.body.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: new URL(f, import.meta.url).href })); };
const load = () => loading ??= (all(), lazy(() => import('./glass.js'))).then(m => { real = m.Glass; real.lean = lean; }).catch(e => { lost = true; console.warn('Pages without 3D:', e?.message ?? e); });

export const Glass = {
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
