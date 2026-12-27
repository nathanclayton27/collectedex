// The regression check: the totals of the hand-checked binders, with live prices off. They have to match to the cent.
// Run: node test/regression.js            (builds the site into a temporary folder and reads it back)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from '../build/build.js';
import { layout, onePerCard, payUpTo, sortCards, summarize, totals, withPrices } from '../web/calc.js';

const root = new URL('../', import.meta.url);
const EXPECTED = {
  bulbasaur: [58, 3144.68, 32, 426.37], ditto: [64, 6984.25, 38, 1966.45], drampa: [32, 229.76, 19, 107.66],
  lugia: [54, 6474.10, 37, 3553.61], rayquaza: [78, 30797.60, 57, 21515.25], charmander: [283, 61735.81, 163, 30605.06],
  gible: [120, 4601.30, 63, 3018.88], chimchar: [77, 1272.91, 36, 629.71], torchic: [147, 12390.12, 76, 8475.83],
  mudkip: [85, 7415.84, 43, 4657.17], giratina: [47, 4567.12, 29, 3326.28], bagon: [127, 5563.89, 67, 2613.52],
  beldum: [157, 5445.25, 80, 3189.62], larvitar: [197, 9357.42, 101, 5395.00], deoxys: [71, 8737.35, 43, 5839.89],
  azurill: [99, 2326.88, 53, 1044.18],
};
const GRAND = { pockets: 1696, market: 155101, allIn: 171325, onePerCard: 87501 };

// The lists aren't in the public project, so this only runs where they are.
if (!fs.existsSync(new URL('data/binders.json', root))) { console.log('Skipped: the 16 hand-checked lists are not here.'); process.exit(0); }
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'binder-site-'));
await build({ out, live: false });
const get = file => JSON.parse(fs.readFileSync(path.join(out, file), 'utf8'));
// The pages this was built from aren't in the public repo, so that part only runs where they are.
const reference = fs.existsSync(new URL('reference/pages/', root));

let bad = 0;
const check = (what, got, want) => {
  const ok = got === want;
  if (!ok) bad++;
  return ok ? 'ok' : `WRONG (${what}: got ${got}, expected ${want})`;
};
const cents = n => +n.toFixed(2);

try {
  const all = [];
  const summary = get('api/summary.json');
  for (const [key, [n, total, nOne, totalOne]] of Object.entries(EXPECTED)) {
    const cards = sortCards(withPrices(get(`data/binders/${key}.json`).cards, get(`api/prices/${key}.json`)));
    const one = onePerCard(cards), t = totals(cards), t1 = totals(one);
    const results = [check('pockets', cards.length, n), check('total', cents(t.all), total), check('one per card', one.length, nOne), check('one-per-card total', cents(t1.all), totalOne)];

    // The comparison page has to agree with the binder page.
    const s = summary.binders.find(b => b.key === key);
    results.push(check('compare: pockets', s.cards, n), check('compare: one per card', s.cardsOne, nOne), check('compare: 2×2 pages', s.pages[2], layout(cards, 2).length), check('compare: 3×3 pages', s.pages[3], layout(cards, 3).length),
      check('compare: left to buy, all-in', cents(s.leftAllIn), total), check('compare: market', cents(s.market), cents(t.market)));

    // Same cards, order, prices and "pay up to" as the page this was built from.
    if (reference) {
      const html = fs.readFileSync(new URL(`reference/pages/${key}.html`, root), 'utf8');
      const ref = sortCards(JSON.parse(html.match(/^const B=(.*?);?$/m)[1]));
      results.push(check('order', cards.map(c => c.id).join(), ref.map(c => c.id).join()),
        check('prices', cards.map(c => c.price).join(), ref.map(c => +c.price).join()),
        check('pay up to', cards.map(c => c.owned || payUpTo(c.price)).join(), ref.map((c, i) => cards[i].owned || +c.cap).join()));
    }
    all.push({ key, cards, one });
    const wrong = results.filter(r => r !== 'ok');
    console.log(`${key.padEnd(11)} ${String(n).padStart(4)}  $${total.toFixed(2).padStart(9)}   ${String(nOne).padStart(4)}  $${totalOne.toFixed(2).padStart(9)}   ${wrong.join('; ') || 'ok'}`);
  }

  const sum = f => all.reduce((a, b) => a + f(b), 0), money = list => list.reduce((a, c) => a + c.price, 0);
  const pockets = sum(b => b.cards.length), market = sum(b => money(b.cards));
  const grand = [
    check('pockets', pockets, GRAND.pockets), check('market', Math.round(market), GRAND.market),
    check('with tax and shipping', Math.round(market * 1.0975 + pockets * 0.65), GRAND.allIn),
    check('compare: market', Math.round(summary.binders.reduce((a, b) => a + b.market, 0)), GRAND.market),
    check('compare: with tax and shipping', Math.round(summary.binders.reduce((a, b) => a + b.allIn, 0)), GRAND.allIn),
    check('compare: one per card', Math.round(summary.binders.reduce((a, b) => a + b.marketOne, 0)), GRAND.onePerCard),
  ].filter(r => r !== 'ok');
  console.log(`all 16: ${pockets} pockets, $${Math.round(market).toLocaleString('en-US')} market, $${GRAND.allIn.toLocaleString('en-US')} with tax and shipping, $${GRAND.onePerCard.toLocaleString('en-US')} one per card   ${grand.join('; ') || 'ok'}`);
} finally {
  fs.rmSync(out, { recursive: true });
}
console.log(bad ? `\n${bad} checks failed` : `\nEvery total matches to the cent.${reference ? ' Cards, order, prices and caps match the original pages.' : ''}`);
process.exitCode = bad ? 1 : 0;
