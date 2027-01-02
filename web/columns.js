// What a column of the comparison says (side.js).
import { shortMoney } from './calc.js';

const count = n => n.toLocaleString('en-US'), sum = l => l.reduce((a, n) => a + n, 0);
// "Charizard - 4/102, Unlimited (Base Set)" → ["Charizard", "Base Set"]
export const cardOf = top => { const [, name, set] = top.match(/^(.*) \((.+)\)$/) ?? [, top, '']; return [name.split(', ')[0].replace(/ Star(?= |$)/, ' ★').replace(/ [A-Z]{0,5}\d+[a-z]?$/, ''), set]; };
export const priceOf = v => v ? shortMoney(v) : 'No price'; // a few lists have none at all
// What a column says. side: what data/sides.json has of this binder: picture, two colors, and for a set its master set.
export function columnOf(r, side = []) {
  const [pic = '', a = '#566076', b = '#1d212c', n, whole, none, card, price] = side, set = n !== undefined, priced = sum(r.bands), [name, from] = cardOf(r.top);
  return { key: r.key, name: r.name, pic, a, b, lines: [[set ? 'Master set' : 'Every version', set ? whole : r.all, priceOf], ['One of each card', r.one, priceOf], [set ? 'Cards' : 'Cards, every version', set ? n : r.versions, count], ['Average card', set ? whole / Math.max(1, n - none) : r.all / Math.max(1, priced), priceOf]], card: set ? card : name, from: set || r.key.startsWith('set=') ? '' : from, price: set ? price : r.topPrice };
}
