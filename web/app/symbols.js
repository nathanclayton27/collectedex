// A symbol for each version a card was printed in, for the small space on a pocket. The words are in the list, the opened card and the legend.
import { esc } from './base.js';

const CARD = 'M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', STAR = 'M12 6l1.700 4.300 4.300 1.700-4.300 1.700L12 18l-1.700-4.300L6 12l4.300-1.700z';
const lines = d => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`, solid = d => `<path d="${d}" fill="currentColor" fill-rule="evenodd"/>`;
// [key, name, what the version's label says, drawing]
const LIST = [
  ['first', '1st Edition', /1st Edition/, `<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.9"/>${lines('M10 9.200l2.600-1.900V17')}`],
  ['shadowless', 'Shadowless', /Shadowless/, lines('M7.500 3h7a1.500 1.500 0 0 1 1.500 1.500v12a1.500 1.500 0 0 1-1.500 1.500h-7A1.500 1.500 0 0 1 6 16.500v-12A1.500 1.500 0 0 1 7.500 3z') + '<path d="M19 8v11.500a1.500 1.500 0 0 1-1.500 1.500H10" fill="none" stroke="currentColor" stroke-width="1.700" stroke-dasharray="1.800 2.600" stroke-linecap="round"/>'],
  ['master', 'Master Ball pattern', /Master Ball pattern/, `<circle cx="12" cy="12" r="8.600" fill="none" stroke="currentColor" stroke-width="1.900"/>${lines('M3.600 13.500h16.800M9 10.500v-3l3 2.400 3-2.400v3')}`],
  ['ball', 'Ball pattern', /Ball pattern/, `<circle cx="12" cy="12" r="8.600" fill="none" stroke="currentColor" stroke-width="1.900"/>${lines('M3.500 12h5.300M15.200 12h5.300')}<circle cx="12" cy="12" r="2.900" fill="none" stroke="currentColor" stroke-width="1.900"/>`],
  ['energy', 'Energy symbol pattern', /Energy Symbol|Energy pattern/i, solid('M13.500 2.500L5.500 13.500h5l-1 8 8.500-11.500h-5.300z')],
  ['cosmos', 'Cosmos holo', /Cosmos/i, '<circle cx="9" cy="9.500" r="4.800" fill="none" stroke="currentColor" stroke-width="1.900"/><circle cx="16.800" cy="16" r="3" fill="currentColor"/><circle cx="17.500" cy="6.500" r="1.500" fill="currentColor"/><circle cx="8" cy="18.500" r="1.500" fill="currentColor"/>'],
  ['ice', 'Cracked ice holo', /Cracked Ice/i, lines('M12 3l7.800 4.500v9L12 21l-7.800-4.500v-9zM12 3l1.500 7.500 6.300-3M13.500 10.500L10 15l-5.800-7.500M10 15l2 6M10 15l9.800 1.500')],
  ['stamp', 'Stamped', /stamp|staff|prerelease(?! kit)|league|champion|winner|place|finalist|regional|national|worlds|city|state|\btop \d/i, '<circle cx="12" cy="9" r="5.800" fill="none" stroke="currentColor" stroke-width="1.900"/>' + lines('M8.400 13.600L6.800 21l5.200-2.800 5.200 2.800-1.600-7.400')],
  ['reverse', 'Reverse holo', /Reverse/i, solid(`${CARD}M8.500 6v6.500h7V6z`)],
  ['unlimited', 'Unlimited', /Unlimited/, lines('M12 12c-1.800-2.600-3.400-3.700-5-3.700a3.700 3.700 0 0 0 0 7.400c1.600 0 3.200-1.100 5-3.700zm0 0c1.800 2.600 3.400 3.700 5 3.700a3.700 3.700 0 0 0 0-7.400c-1.600 0-3.200 1.100-5 3.700z')],
  ['plain', 'Normal', /^Normal$|Non-holo/i, lines(`${CARD}M9 6.500h6v5.500H9z`)],
  ['holo', 'Holo', /holo/i, lines(CARD) + solid(STAR)],
  ['rocket', 'Team Rocket pattern', /Team Rocket pattern/i, lines('M8 20V4h5.500a4.500 4.500 0 0 1 0 9H8m5.500 0L18 20')],
  ['shop', 'Store or product exclusive', /exclusive(?!.*deck)|promo\b|box|tin\b|collection|blister|bundle/i, lines('M5 8.500h14l-1 12H6zM8.500 8.500V7a3.500 3.500 0 0 1 7 0v1.500')],
  ['deck', 'From a deck or kit', /deck|kit|battle academy|starter/i, lines('M9 4h9.500v14H9zM5.500 7v13.500H15')],
  ['special', 'Special version', /./, solid('M12 2.500l2.500 7 7 2.500-7 2.500-2.500 7-2.500-7-7-2.500 7-2.500z')],
];
// Rarities, the most telling first. The plain ones look as they do on the cards: a circle, a diamond, a star.
const star = 'M12 2.500l2.900 6.100 6.700.9-4.900 4.600 1.300 6.600L12 17.500l-6 3.200 1.300-6.600L2.400 9.500l6.700-.9z', few = (...at) => at.map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})">${solid(star)}</g>`).join('');
const one = few([0, 0, 1]), two = few([-.5, 5.500, .54], [11.500, 5.500, .54]), three = few([5.700, .8, .5], [-.3, 11, .5], [11.700, 11, .5]);
const tag = t => c => c.tags?.includes(t), says = r => c => r.test(c.rarity ?? '');
const RARE = [
  ['goldstar', 'Gold Star', tag('gold-star'), one], ['sir', 'Special illustration rare', tag('special-illustration-rare'), two], ['ir', 'Illustration rare', tag('illustration-rare'), one],
  ['gold', 'Gold', c => tag('gold')(c) || says(/Hyper Rare/)(c), solid('M3 8.500l4.700 3.600L12 5l4.300 7.100L21 8.500 19.300 19H4.700z')], ['rainbow', 'Rainbow rare', c => tag('rainbow')(c) || says(/Rainbow/)(c), one],
  ['alt', 'Alternate art', tag('alt-art'), solid('M12 3a9 9 0 1 0 0 18c1.300 0 2-.8 2-1.800 0-1.300-1-1.600-1-2.700 0-.9.7-1.500 1.700-1.500H17a4 4 0 0 0 4-4c0-4.600-4-8-9-8zM7.300 13.500a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3zm2.600-4.600a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3zm4.700.2a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3z')],
  ['amazing', 'Amazing rare', tag('amazing'), few([0, 0, 1])], ['radiant', 'Radiant', tag('radiant'), solid('M12 7.500a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9z') + lines('M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300L19 19M19 5l-1.700 1.700M6.700 17.300L5 19')],
  ['shiny', 'Shiny', c => tag('shiny')(c) || tag('shining')(c), solid('M9 4l1.700 5.300L16 11l-5.300 1.700L9 18l-1.700-5.300L2 11l5.300-1.700zM18 12.500l1 3 3 1-3 1-1 3-1-3-3-1 3-1z')],
  ['gallery', 'Gallery card', tag('gallery'), lines('M4 4h16v16H4z') + solid('M7 17l3.500-5 2.500 3 2-2.200 2.500 4.200z')], ['classic', 'Classic Collection', c => tag('classic-collection')(c) || says(/Classic/)(c), lines('M4 12a8 8 0 1 0 2.600-5.900M4 4v4h4M12 8v4.500l3 1.700')],
  ['prism', 'Prism Star', says(/Prism/), lines('M12 3l6.500 9L12 21l-6.500-9z')], ['ace', 'ACE SPEC', says(/ACE|Rare Ace/), solid('M12 3l8 17h-3.700l-1.500-3.400H9.200L7.700 20H4zm0 6.300l-1.700 4.300h3.400z')], ['break', 'BREAK', says(/BREAK/), solid('M13.500 2L5 13.500h5.500L9 22l10-12.500h-6z')],
  ['full', 'Full art', tag('full-art'), solid(CARD)], ['secret', 'Secret rare', c => tag('secret-rare')(c) || says(/Secret/)(c), three], ['ultra', 'Ultra rare', c => tag('ultra-rare')(c) || says(/Ultra|Futuristic|Attack|Black White|RGB/)(c), two], ['double', 'Double rare', says(/Double Rare/), two],
  ['pikachu', 'Pikachu rare', says(/Pikachu Rare/), one], ['promo', 'Promo', says(/Promo/), few([0, 0, 1])], ['holorare', 'Holo rare', says(/Holo Rare/), one], ['rare', 'Rare', says(/Rare/), one],
  ['uncommon', 'Uncommon', says(/Uncommon/), solid('M12 3.500l7 8.500-7 8.500L5 12z')], ['common', 'Common', says(/Common/), '<circle cx="12" cy="12" r="6.500" fill="currentColor"/>'],
];
export const rarityOf = c => RARE.find(r => r[2](c)) ?? null;
const rare = r => `<i class="r r-${r[0]}"><svg viewBox="0 0 24 24" aria-hidden="true">${r[3]}</svg></i>`;
export const rarity = c => { const r = rarityOf(c); return r ? `<span class="ver">${rare(r)}${r[1]}</span>` : ''; };
const BY = new Map(LIST.map(x => [x[0], x]));
const seen = new Map();

// The symbols for a version, at most two: what was added to the card, and how it was printed.
export function symbolsOf(variant) {
  if (!variant) return [];
  if (!seen.has(variant)) {
    const found = variant.split(' · ').map(part => LIST.find(x => x[2].test(part))[0]);
    // A stamp or pattern matters more than "special version".
    const list = [...new Set(found)].filter((k, i, all) => k !== 'special' || all.length === 1).slice(0, 2);
    seen.set(variant, list);
  }
  return seen.get(variant);
}
export const drawing = key => `<svg viewBox="0 0 24 24" aria-hidden="true">${BY.get(key)[3]}</svg>`;
// The version's symbols on a pocket. Rarities aren't shown there, only in the list and on the opened card.
export function badge(c, prints = true) {
  const list = prints ? symbolsOf(c.variant) : [];
  return list.length ? `<span class="sym" title="${esc(c.variant)}">${list.map(k => `<i class="s-${k}">${drawing(k)}</i>`).join('')}</span>` : '';
}
// The same symbols as one picture, for the 3D pages: 26 units each, 3 between them and around them. 'tick' is the mark of a card someone has.
const INK = { first: ['#ffd54a', '#1b1300'], reverse: ['url(#p)', '#10131a'], holo: ['url(#p)', '#10131a'], cosmos: ['url(#p)', '#10131a'], ice: ['url(#p)', '#10131a'], tick: ['rgba(9,11,15,.8)', '#fff'] };
export function badgePicture(keys) {
  const w = keys.length * 29 + 3, one = (k, i) => { const [bg, ink] = INK[k] ?? ['#0a0c11', '#fff'], art = k === 'tick' ? '<path d="M7 12.4l3.4 3.4L17 8.8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' : BY.get(k)[3]; return `<g transform="translate(${3 + i * 29} 3)"><circle cx="13" cy="13" r="13" fill="${bg}"/><circle cx="13" cy="13" r="13.6" fill="none" stroke="#fff" stroke-width="1.7"/><g color="${ink}" transform="translate(${k === 'tick' ? '1 1' : '3.4 3.4'}) scale(${k === 'tick' ? 1 : .8})">${art}</g></g>`; };
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 3}" height="96" viewBox="0 0 ${w} 32"><defs><linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff9ed0"/><stop offset=".34" stop-color="#ffe48f"/><stop offset=".58" stop-color="#a6f5d4"/><stop offset=".8" stop-color="#94c8ff"/><stop offset="1" stop-color="#cdb0ff"/></linearGradient></defs>${keys.map(one).join('')}</svg>`);
}
// The version in words, with its symbols: for the list and the opened card.
export const spelled = variant => variant ? `<span class="ver">${symbolsOf(variant).map(k => `<i class="s-${k}">${drawing(k)}</i>`).join('')}${esc(variant).replaceAll(' · ', '\u00a0· ')}</span>` : '';
// How to recognize a version on the card itself.
const MEANS = {
  first: 'From the first print run. It has a small “Edition 1” stamp, on most old cards left below the picture.',
  shadowless: 'An early Base Set printing without the shadow right of the picture’s frame.',
  master: 'Master Balls shine in the card’s background.', ball: 'Poké Balls or other balls shine in the card’s background.', energy: 'Energy symbols shine in the card’s background.', rocket: 'Team Rocket’s R shines in the card’s background.',
  cosmos: 'The picture shines with circles of all sizes and small stars, like outer space.', ice: 'The picture shines like broken glass.',
  stamp: 'The same card with an extra stamp, for example from a league, an event or a prerelease.', reverse: 'The card shines around the picture instead of in it.', unlimited: 'Printed after the first run, without the 1st Edition stamp.',
  plain: 'No foil.', holo: 'The picture shines.', shop: 'Came with a certain product, or from a certain store.', deck: 'The version printed for a ready-made deck or kit.', special: 'A version of its own. Open the card to read which.',
};
export const meaning = key => `${BY.get(key)[1]}: ${MEANS[key]}`;
// The same as a list to read: [key, name, how to recognize it], in the legend's order.
export const wordsFor = keys => LIST.filter(x => keys.includes(x[0])).map(([key, name]) => [key, name, MEANS[key]]);
// Which symbols a list of cards uses, in a fixed order.
export function legend(cards, prints = true) {
  const used = new Set(prints ? cards.flatMap(c => symbolsOf(c.variant)) : []);
  return LIST.filter(x => used.has(x[0])).map(([key, name]) => `<li><button data-symbol="${key}" title="${esc(MEANS[key])}"><i class="s-${key}">${drawing(key)}</i>${name}</button></li>`).join('');
}
