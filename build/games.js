// The games: a page for each (web/games/page.html with its name in it), the list of them (web/games.html), and their puzzles.
// The puzzles are made ahead and kept in site/games/<file>.json: { days: [one entry a day, from November 24, 2026 on] }. After the last one it starts over, so their number is a multiple of seven: the weekdays keep how hard they are.
// They go out in files of one week each, with the cards they need, as the catalog has them today. So a page loads one small file and no lists.
// A game that needs the catalog for its puzzles has a module of its own here: games-pockets.js, games-light.js, games-cent.js. Each exports games: { '<slug>': { days(ctx), cards(entry), files(ctx) } }, all of them optional.
import fs from 'node:fs';
import path from 'node:path';
import { GAMES } from '../web/games/list.js';

const ROOT = path.resolve(import.meta.dirname, '..'), WEEK = 7, MAKERS = ['games-pockets.js', 'games-light.js', 'games-cent.js'];
const text = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const there = (f, root = ROOT) => fs.existsSync(path.join(root, f));
export const games = (root = ROOT) => GAMES.filter(g => there(`web/games/${g.file}.js`, root));
const pageOf = g => `games/${g.slug}.html`, FOLDER = 'games/';

// For pages() in build.js. Which file of web/ a page is made from, and what's in it for its game.
export const gamePages = () => games().map(pageOf);
export const gameOf = f => f.startsWith(FOLDER) ? games().find(g => pageOf(g) === f) : undefined;
export const saidOf = () => Object.fromEntries(games().map(g => [pageOf(g), [text(g.name), text(g.about)]]));
export const addresses = () => ['games', ...games().map(g => `${FOLDER}${g.slug}`)];
export const beta = g => g?.beta ? ' <em class="beta">Beta</em>' : '';
// The list, with the names and what one does in each. The moving pictures come with web/games/doors.js.
export const listOf = () => games().map(g => `<li><a href="games/${g.slug}" data-game="${g.slug}"><span class="show" aria-hidden="true"></span><b>${text(g.name)}${beta(g)}</b><small>${text(g.say)}</small><i class="done" hidden></i></a></li>`).join('\n   ');

const makers = async () => Object.assign({}, ...await Promise.all(MAKERS.filter(f => there(`build/${f}`)).map(async f => (await import(`./${f}`)).games)));
const stored = file => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'site/games', `${file}.json`), 'utf8')).days ?? []; } catch (e) { if (e.code === 'ENOENT') return []; throw e; } };
// A card as a set's file has it. Not its price: a game that needs one brings its own.
const bare = ({ price, low, mid, ...c }) => c;

// ctx: what build() has: { pockets, facts, species, sets, artists, past, dir, online, log }. → { 'data/games/…json': data, 'api/…': data }
export async function gameFiles(ctx) {
  const out = {}, by = new Map(ctx.pockets.map(c => [c.id, c])), own = await makers(), told = {};
  for (const g of games()) {
    const m = own[g.slug] ?? {}, base = stored(g.file), days = m.days ? await m.days({ ...ctx, stored: base }) : base, cardsOf = m.cards ?? (e => e.cards ?? []), lack = new Set();
    if (days.length % WEEK) throw new Error(`${g.name}: ${days.length} days, which isn’t a number of whole weeks`);
    for (let i = 0; i < days.length; i += WEEK) {
      const week = days.slice(i, i + WEEK), cards = {}; for (const id of new Set(week.flatMap(cardsOf))) if (by.has(id)) cards[id] = bare(by.get(id)); else lack.add(id);
      out[`data/games/${g.slug}/${i / WEEK}.json`] = { days: week, cards };
    }
    told[g.slug] = days.length;
    for (const [name, data] of Object.entries(await m.files?.(ctx) ?? {})) out[name.includes('/') ? name : `data/games/${g.slug}/${name}.json`] = data;
    ctx.log?.(`${g.name}: ${days.length} days${lack.size ? `, and cards the catalog doesn’t have today: ${[...lack].join(', ')}` : ''}`);
  }
  // The moving pictures on the list. The one with an amount shows what its cards really cost today.
  const { about, ...shown } = JSON.parse(fs.readFileSync(path.join(ROOT, 'site/games/doors.json'), 'utf8')); out['data/games/doors.json'] = Object.fromEntries(games().map(g => [g.slug, (shown[g.slug] ?? []).map(id => by.get(id)).filter(c => c?.img)]));
  // How many days each game has: a day after the last one starts over.
  out['data/games/days.json'] = told; return out;
}
