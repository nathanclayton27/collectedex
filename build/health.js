// Is this build good enough to publish? It's measured and held against the last good one. A site that's clearly worse than yesterday's isn't published: yesterday's stays up.
// What's written here goes to api/health.json too, so a build that has lost its cache can ask the site itself.
import fs from 'node:fs';
import path from 'node:path';
import { ask, askJson, DAY, load, save } from './net.js';

// The least there may be, for a build that has nothing to compare with. About nine tenths of what there was on December 26, 2026.
const FLOOR = { pockets: 36_000, cards: 19_500, sets: 180, pictures: 36_000, priced: 35_000, pokemon: 1000, artists: 18_000, value: 400_000 };
// What has to be left of the last good build, and of the best one there has been. It doesn't have to be exact: whole sets and whole sources are what goes missing.
const LEAST = { pockets: 0.98, cards: 0.98, sets: 0.98, pictures: 0.97, priced: 0.95, pokemon: 0.99, covers: 0.9, artists: 0.95 }, SLOW = 0.94;
const NAMES = { pockets: 'versions of cards', cards: 'cards', sets: 'sets', pictures: 'pictures', priced: 'prices', pokemon: 'Pokémon with cards', covers: 'covers', artists: 'cards with an artist' };
const count = n => Number(n ?? 0).toLocaleString('en-US');
const host = src => new URL(src).host;

// shelves: what goes into data/shelves.json. index: data/pokemon.json. facts: from factFiles.
export function measure({ pockets, shelves, index, facts }) {
  const hosts = {}, sizes = {};
  for (const p of pockets) { sizes[p.gid] = (sizes[p.gid] ?? 0) + 1; if (p.img) hosts[host(p.img)] = (hosts[host(p.img)] ?? 0) + 1; }
  return {
    pockets: pockets.length, cards: new Set(pockets.map(p => p.grp)).size, sets: shelves.sets.length,
    pictures: pockets.filter(p => p.img).length, priced: pockets.filter(p => p.price != null).length,
    pokemon: index.pokemon.filter(p => p.cards).length, covers: index.pokemon.filter(p => p.img).length + shelves.sets.filter(s => s.cover.length).length,
    artists: Object.values(facts).flatMap(f => Object.values(f)).filter(f => f.artist).length,
    // Ids without a printing: ticks people have put on those cards could be lost.
    bare: pockets.filter(p => !String(p.id).includes('-')).length,
    value: Math.round(pockets.filter(p => p.odd !== 'high').reduce((a, p) => a + (p.price ?? 0), 0)),
    hosts, sizes,
  };
}

export const raritiesOf = pockets => { const out = {}; for (const p of pockets) { const r = out[p.type || ''] ??= { count: 0, card: `${p.name} from ${p.set}` }; r.count++; } return out; };

// Why this build shouldn't be published: a list of sentences, empty if it's fine. before: the last good build's measures, or null.
export function problems(now, before) {
  const out = [];
  if (!before) {
    for (const [k, least] of Object.entries(FLOOR)) if (!(now[k] >= least)) out.push(`Only ${count(now[k])} ${NAMES[k] ?? 'dollars for everything together'}, there should be at least ${count(least)}.`);
    return out;
  }
  for (const [k, share] of Object.entries(LEAST)) {
    const was = before[k] ?? 0, top = before.high?.[k] ?? 0;
    if (now[k] < was * share && was - now[k] > 3) out.push(`Only ${count(now[k])} ${NAMES[k]}, there were ${count(was)} in the last good build.`);
    else if (now[k] < top * SLOW) out.push(`Only ${count(now[k])} ${NAMES[k]}, there have been ${count(top)}.`);
  }
  if (now.bare > (before.bare ?? 0) + now.pockets * 0.02) out.push(`${count(now.bare)} versions don’t say which printing they are, there were ${count(before.bare)}.`);
  if (before.value && (now.value < before.value * 0.6 || now.value > before.value * 1.7)) out.push(`All cards together cost $${count(now.value)}, it was $${count(before.value)}.`);
  const shrunk = Object.entries(before.sizes ?? {}).filter(([gid, n]) => n >= 10 && (now.sizes[gid] ?? 0) < n * 0.7).map(s => s[0]);
  if (shrunk.length >= 3) out.push(`${shrunk.length} sets have lost many of their cards (TCGplayer groups ${shrunk.slice(0, 5).join(', ')}${shrunk.length > 5 ? ', …' : ''}).`);
  return out;
}

// What a person should know although the site is fine. These open an issue, so only what goes on for days is here. now: this build's measures.
// rarities: how many cards have each one, and those somebody has looked at real cards of (site/foils.json).
export function remarks({ prices, dir, now, rarities = {}, seen = Object.keys(rarities) }) {
  const out = [], pictures = load(path.join(dir, 'pictures.json')), days = date => Math.floor((Date.now() - Date.parse(date)) / DAY);
  if (prices.age() > 3) out.push(`The prices are ${Math.floor(prices.age())} days old. tcgcsv.com has had nothing newer since ${prices.cache.updated.slice(0, 10)}, or doesn’t answer.`);
  if (pictures && days(pictures.fetched) > 7) out.push(`TCGdex’s card list is ${days(pictures.fetched)} days old. Scans of new cards may be missing.`);
  for (const [site, list] of Object.entries(load(path.join(dir, 'hosts.json')) ?? {})) if (list.length >= 3 && now.hosts[site]) out.push(`${site} hasn’t shown its pictures since ${list[0]}, and ${count(now.hosts[site])} cards have no other one.`);
  // A rarity nobody has described yet: its foil is drawn like that of the other cards of its time, which may be wrong.
  for (const [name, { count: n, card }] of Object.entries(rarities)) if (name && !seen.includes(name)) out.push(`There’s a new kind of card: “${name}”, ${count(n)} so far, such as ${card}. Its foil is drawn like that of other new cards. How to check it is in docs/UPDATES.md, under “Foils”.`);
  return out;
}

// The ids of the cards on the site, so they stay what they are (addresses.js), with those that were once shown without a printing.
export async function idsOnline(live, log = console.log) {
  try {
    const { sets, rest } = await askJson(`${live}data/all.json`), once = await ask(`${live}api/once.json`, { tries: 2 }).then(r => r.ok ? JSON.parse(r.body) : []);
    return [...new Set([...[...sets.map(s => s[1]), rest].join(';').split(';').map(x => x.split('|')[0]).filter(Boolean), ...once.map(String)])];
  } catch (e) { log(`the ids of the cards online couldn’t be read: ${e.message}`); return null; }
}

// Judges the build and keeps its measures for the next one. accept: publish it anyway, because someone looked and it's right.
export function judge({ now, dir, before, accept = false, notes = [], asOf, log = console.log }) {
  const why = problems(now, before), file = path.join(dir, 'refused.json');
  // What is still so after a week is how things are now: TCGplayer has put a few sets together, say. But never less than the least there may be.
  const since = load(file)?.since ?? new Date().toISOString(), believed = why.length > 0 && Date.now() - Date.parse(since) > 7 * DAY && !problems(now, null).length;
  if (believed) { accept = true; notes = [...notes, `Published although there’s less than before, because it has been so for a week: ${why.join(' ')}`]; }
  if (why.length && !accept) save(file, { since }); else fs.rmSync(file, { force: true });
  if (why.length && !accept) throw Object.assign(new Error(`Not published, because it would be worse than what’s online:\n- ${why.join('\n- ')}`), { problems: why });
  for (const w of why) log(`accepted: ${w}`);
  const high = Object.fromEntries(Object.keys(LEAST).map(k => [k, Math.max(now[k], accept ? 0 : before?.high?.[k] ?? 0)]));
  const health = { built: new Date().toISOString(), asOf, ...now, high, notes };
  save(path.join(dir, 'health.json'), health);
  return health;
}

// The measures of the last good build: from the cache or, if that's lost, from the site itself. live: the site's address, ending in a slash.
// Then the list of pictures that have been looked at comes from there too, so the picture sites aren't asked about thousands of them again.
export async function lastGood({ dir, live, log = console.log }) {
  const kept = load(path.join(dir, 'health.json'));
  if (kept?.pockets || !live) return kept;
  try {
    const res = await ask(`${live}api/health.json`, { tries: 2 });
    if (!res.ok) { log(`nothing online yet to compare with: HTTP ${res.status}`); return null; }
    const health = JSON.parse(res.body), seen = path.join(dir, 'seen.json');
    try {
      const lists = [];
      for (const f of ['pokemon', 'shelves']) lists.push(await askJson(`${live}data/${f}.json`));
      const all = new Set(JSON.stringify(lists).match(/https:\/\/(?:assets\.tcgdex\.net|images\.pokemontcg\.io|images\.scrydex\.com)\/[^"\\]+/g));
      if (!fs.existsSync(seen)) save(seen, [...all]);
      // The sets' addresses, so a renamed one keeps its old one (addresses.js).
      health.addresses = lists[1].sets.map(({ slug, was, groups }) => ({ slug, was, groups }));
      log(`the cache is gone; taken from the site: its measures and ${all.size} pictures`);
    } catch (e) { log(`the pictures have to be looked at again: ${e.message}`); }
    return health.pockets ? health : null;
  } catch (e) { log(`couldn’t compare with what’s online: ${e.message}`); return null; }
}
