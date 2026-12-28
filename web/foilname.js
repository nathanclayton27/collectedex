// The name of an opened card's foil, with a way to its entry in the foil room (/foils). Only for foils that are shown there: about the others we'd be guessing.
// Loaded when a card with foil is opened, not with the page.
import { loadFoils } from './app/data.js';
import { kindOf } from './app/foilkinds.js';
import { esc } from './app/base.js';
import { roomOf } from './foilrooms.js';

// Asked for while the card is on its way, so its name is there when the text is.
export const ahead = () => loadFoils().catch(() => {});
// place: where it goes now; the card's facts may have drawn the text around it anew meanwhile.
export async function foilName(c, el, place = () => el) {
  const rooms = await loadFoils().catch(() => null), room = rooms && roomOf(rooms, kindOf(c), c), to = place(); if (!to) return;
  to.innerHTML = room ? `<a href="foils#${room.key}">Foil: <b>${esc(room.name)}</b></a>` : '';
}
