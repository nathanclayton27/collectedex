// Which features get used, so the site can get better where people are. Only a name from this list goes out, once per visit and tab: never a card, a word someone typed, an address, or anything that says who it was.
// Not with the switch in the settings off, and not for browsers that ask not to be tracked (visit in build.js). Pages with an address of their own are counted there already.
export const USED = [
  ['Search', '[data-place=search]'], ['A search result', '#seek [data-open]'], ['Find a set by its symbol', '[data-signs]'], ['A random binder', '[data-random]'],
  ['Open a card', '.pocket[data-card]'], ['I have it', '.have-it,[data-tick]'], ['Wish for a card', '.wish-it'], ['Wish for a whole binder', '[data-wish-all]'], ['Buy the rest of a binder', '[data-buy-rest]'], ['Buy a list', '.buybar .go'], ['Share a card', '[data-send]'], ['Which one is yours', '[data-which]'], ['Prices over time', '.past [data-span]'],
  ['Shop: TCGplayer', '.shops a[href*="tcgplayer"]'], ['Shop: eBay', '.shops a[href*="ebay"]'], ['Shop: Cardmarket', '.shops a[href*="cardmarket"]'], ['Shop: PriceCharting', '.shops a[href*="pricecharting"]'],
  ['List instead of pages', '[data-mode=list]'], ['Filter a binder', '[data-filter]'], ['Every version or one per card', '[data-prints]'], ['Pocket size', '[data-size]'], ['All pages at once', '[data-far]'], ['Mark many cards', '[data-marking]'],
  ['Pin a binder', '[data-pin]'], ['Change the shelf', '[data-shelf],.cap .off,#onshelf [data-key]'], ['Copy as a binder of my own', '[data-keep]'], ['Print paper cards', '[data-go-print]'], ['Print a list', 'button[data-print]'], ['Print a checklist', '.top .print'], ['Picture of a page', '[data-poster-do]'],
  ['Add cards by number', '[data-place=add]'], ['Scan cards', '#how [data-scan]'], ['A list from another app', '#csv', 'change'], ['Save a copy', '#save,#sheet'], ['Sign in', '#in,[data-in]'], ['Share my cards', '#link [type=submit]'], ['Send cards back from a link', '.visit[data-scene=send] .go'],
  ['Search only what I have', '#seek .only'], ['Send a trade', '.end .send'], ['Pokemon binder from a card', '[data-all]'], ['Crossroads', '[data-over=cross]'], ['Goes together', '[data-over=match]'], ['Keep a walk or a page', '.cross-keep,.match-keep'], ['Share a game', '[data-do=share]'], ['Flipbook', 'a[href^="face"]'], ['Flipbook video', '.f-film'],
  ['Show me around', '[data-tour]'], ['Switch 3D pages', '[data-switch="3d"]'], ['Report a mistake', '.wrong'],
];
const KEY = 'binder-used', told = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) ?? []; } catch { return []; } };
export function using(name) { const l = told(); if (!Array.isArray(l) || l.includes(name)) return; try { sessionStorage.setItem(KEY, JSON.stringify([...l, name])); } catch { return; } globalThis.visit?.(name, true); }
// From the page's own point of view nothing happens here: it only listens, and it's over before the click gets where it goes.
if (globalThis.document) for (const type of ['click', 'change']) addEventListener(type, e => { for (const [name, where, on = 'click'] of USED) if (on === type && e.target?.closest?.(where)) using(name); }, { capture: true, passive: true });
