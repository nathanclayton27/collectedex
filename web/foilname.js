// The name of an opened card's foil, with a way to its entry in the foil room (/foils). Only for foils that are shown there: about the others we'd be guessing.
// Loaded when a card with foil is opened, not with the page.
import { loadFoils } from './app/data.js';
import { kindOf } from './app/foilkinds.js';
import { esc } from './app/base.js';
import { roomOf } from './foilrooms.js';

export const STILL = 900; // ms from opening a card until nothing in it moves anymore
// Asked for while the card is on its way, so its name is there when the text is.
export const ahead = () => loadFoils().catch(() => {});
// place: where it goes now; the card's facts may have drawn the text around it anew meanwhile. since: when the card was opened.
export async function foilName(c, el, place = () => el, since = performance.now()) {
  const rooms = await loadFoils().catch(() => null), room = rooms && roomOf(rooms, kindOf(c), c), to = place(); if (!to) return;
  to.innerHTML = room ? `<a href="foils#${room.key}">Foil: <b>${esc(room.name)}</b></a>` : '';
  if (!room && performance.now() - since < STILL) to.classList.remove('due'); // later the place stays free: somebody may be about to press what's under it
}
