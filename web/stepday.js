// The card of the day: which one it is, and the addresses of "Step back" (step.js). Small, because the front page always has it (stepdoor.js).
export const STEPS = ['card', 'page', 'binder', 'all'];
// #step=giratina, …/page, …/binder, …/all. A card's id at the end when it isn't the one that Pokémon has by itself.
export const toHash = ({ p, c, at = 0 }) => `#step=${[p, at && STEPS[at], c].filter(Boolean).join('/')}`;
export function fromHash(hash) {
  const [, p, rest = ''] = /^#step=([\w-]+)((?:\/[\w-]+){0,2})$/.exec(hash) ?? []; if (!p) return null; let at = 0, c; for (const x of rest.split('/').filter(Boolean)) if (STEPS.includes(x)) at = STEPS.indexOf(x); else if (/^\d+(-\w+)?$/.test(x)) c = x;
  return { p, at, ...(c && { c }) };
}
// days: data/step.json, whose first card is the one of the day "from". now: a date on this device. When the site hasn't been built for weeks, it starts over with the cards it has.
export const dayIn = (from, now = new Date()) => Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.parse(`${from}T00:00Z`)) / 864e5);
export const cardOf = (days, now) => { const n = dayIn(days.from, now), l = days.of; return l.length ? l[(n % l.length + l.length) % l.length] : null; };
// What somebody has of their own on the front page. Without any of it, and until they've gone on to the binders once, it starts with the card of the day. build.js asks the same before the page has a script.
export const OWN = ['have', 'wish', 'pins', 'last', 'stepped'], filled = text => !/^(\[\]|null|false|)$/.test(text ?? '');
