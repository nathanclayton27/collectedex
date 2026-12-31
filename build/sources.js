// What the all-Pokémon lists are made from: TCGplayer's product lists (through tcgcsv.com) and TCGdex's card pictures.
// Both are kept in cache/ and only fetched again when there's something new. An answer that can't be right is left out, and the one from before stays.
import path from 'node:path';
import { own as address } from '../web/pictures.js';
import { ask, askJson, DAY, load, save } from './net.js';

const PICTURES = 'https://api.tcgdex.net/v2/en/cards';
const FIELDS = ['Number', 'Rarity', 'Card Type', 'HP'];
const DOUBT = 7 * DAY; // an answer with far less in it than before is believed once it has said the same for a week

const LONG = 300; // letters; more than that isn't a name
const product = p => {
  if (!Number.isInteger(p.productId) || typeof p.name !== 'string' || !Array.isArray(p.extendedData)) throw new Error('a product list isn’t in the format it used to be');
  return { id: p.productId, name: p.name.slice(0, LONG), ext: Object.fromEntries(p.extendedData.filter(e => FIELDS.includes(e?.name)).map(e => [e.name, String(e.value ?? '').slice(0, LONG)])) };
};

// Every English set with its products. feed: a Prices with today's prices in it.
export async function loadProducts({ feed, dir, log = console.log }) {
  const file = path.join(dir, 'products.json'), cache = load(file) ?? {}, { sets, updated } = feed.cache;
  let fetched = 0, failed = 0, news = false;
  for (const { groupId, modifiedOn, gone } of sets) {
    const old = cache[groupId], known = new Set(old?.products.map(p => p.id));
    // The rows with a sixth part only keep a printing's place; their product may be gone.
    const priced = (feed.cache.groups[`3/${groupId}`]?.rows ?? []).filter(r => r.length < 6);
    if (old && (gone || (old.modifiedOn === modifiedOn && !old.doubt && priced.every(([pid]) => known.has(pid))))) continue;
    try {
      const products = (await feed.results(`/tcgplayer/3/${groupId}/products`)).map(product);
      if (old && products.length < old.products.length * 0.8) {
        const doubt = old.doubt ?? updated;
        if (!old.doubt) { cache[groupId] = { ...old, doubt }; news = true; }
        if (Date.parse(updated) - Date.parse(doubt) < DOUBT) throw new Error(`only ${products.length} products in ${groupId}, there were ${old.products.length}`);
      }
      cache[groupId] = { modifiedOn, products };
      fetched++;
    } catch (e) {
      failed++;
      if (failed <= 5) log(`${old ? 'kept the older' : 'no'} product list for a set: ${e.message}`);
    }
  }
  if (fetched || news) save(file, cache);
  log(`product lists: ${fetched} fetched, ${failed} failed`);
  // TCGplayer moves a product to another set now and then. The set it left isn't marked as changed, so its list here still has it: it belongs where it has a price today.
  const homes = new Map();
  for (const { groupId } of sets) {
    const sold = new Set((feed.cache.groups[`3/${groupId}`]?.rows ?? []).filter(r => r.length < 6).map(r => r[0]));
    for (const { id } of cache[groupId]?.products ?? []) if (!homes.has(id) || sold.has(id) && !homes.get(id).sold) { if (homes.has(id)) log(`moved to another set: ${id}`); homes.set(id, { groupId, sold: sold.has(id) }); }
  }
  return sets.filter(s => cache[s.groupId]).map(s => ({
    id: s.groupId, name: s.name, code: s.abbreviation, date: (s.undated ?? s.publishedOn).slice(0, 10), ...(s.undated && { undated: true }), products: cache[s.groupId].products.filter(p => homes.get(p.id).groupId === s.groupId),
  }));
}

// Capital letters are the phone game's sets.
const printed = cards => cards.filter(c => !/^[A-Z]/.test(c.id));

// Rows that aren't a card are left out, and addresses that aren't one of TCGdex's scans: they end up in the pages.
const SCAN = /^https:\/\/assets\.tcgdex\.net\/[\w.!?%\/-]+$/;
const valid = answer => !Array.isArray(answer) ? [] : answer.filter(c => [c?.id, c?.localId, c?.name].every(x => typeof x === 'string' && x.length < LONG)).map(({ image, ...c }) => SCAN.test(image) ? { ...c, image } : c);

// TCGdex's index of English cards: one request, at most once a day.
export async function loadPictures({ dir, url = PICTURES, log = console.log }) {
  const file = path.join(dir, 'pictures.json'), old = load(file), pictures = cards => cards.filter(c => c.image).length;
  if (old && Date.now() - Date.parse(old.fetched) < 0.8 * DAY) return old.cards;
  try {
    const cards = valid(await askJson(url, { timeout: 60_000 }));
    if (!(cards.length > 10_000)) throw new Error(`only ${cards.length} cards in the answer`);
    if (old) {
      const was = printed(old.cards), now = printed(cards);
      if (now.length < was.length * 0.97 || pictures(now) < pictures(was) * 0.97) {
        const doubt = old.doubt ?? new Date().toISOString();
        if (!old.doubt) save(file, { ...old, doubt });
        if (Date.now() - Date.parse(doubt) < DOUBT) throw new Error(`${now.length} cards and ${pictures(now)} pictures, there were ${was.length} and ${pictures(was)}`);
      }
    }
    save(file, { fetched: new Date().toISOString(), cards });
    log(`picture index: ${cards.length} cards`);
    return cards;
  } catch (e) {
    if (!old) throw new Error(`no picture index: ${e.message}`);
    log(`kept the older picture index of ${old.fetched.slice(0, 10)}: ${e.message}`);
    return old.cards;
  }
}

// Sets whose scans at TCGdex have the wrong colors, all of them the same way: from the outside they look like any others, so they were found by laying them next to the same pictures elsewhere. Scrydex's code of the set.
// (All 151 sets were compared on December 31, 2026. Scans of 2003 to 2009 differ a little, as they're two scans of a real card. This one is a picture file turned to other colors: brown is orange, blue turquoise.)
const OFF = { 'sm/sm5': 'sm5' }, GOOD = Object.fromEntries(Object.entries(OFF).map(([home, code]) => [code, home]));
const DEX = /^https:\/\/assets\.tcgdex\.net\/en\/([^/]+\/[^/]+)\/([^/]+)$/, SCRY = /^https:\/\/images\.scrydex\.com\/pokemon\/([^/-]+)-([^/]+)\/small$/;
export const goodColors = src => { const [, home, n] = src?.match(DEX) ?? [], code = OFF[home]; return code ? `https://images.scrydex.com/pokemon/${code}-${n.replace(/^0+(?=\d)/, '')}/small` : src; };
// "sm/sm5" of a picture from there or of the one instead of it, else null
export const homeOf = src => { const at = src?.match(DEX); if (at) return at[1]; const [, code] = src?.match(SCRY) ?? []; return GOOD[code] ?? null; };

// Scrydex answers with a card back, or a standard logo, for what it doesn't have. This is how to tell: the same address with a card that can't exist.
const NOTHING = [[/^(https:\/\/images\.scrydex\.com\/pokemon\/)[^/]+(\/(?:small|medium|large))$/, '$1none-0$2'], [/^(https:\/\/images\.scrydex\.com\/pokemon\/)[^/]+(\/logo)$/, '$1none0-logo$2']];
const mark = res => res.headers.get('etag') ?? res.headers.get('content-length');
const DRAWING = /\/(logo|symbol)(\.\w+)?$/;
const LOOKS = 3; // at once per site
const HOSTS = 3, TRIED = 8; // days in a row that a picture site has to be away, and how many of its pictures are asked for a day

// Whether a picture really exists: the indexes list a few that don't. A picture that was there once isn't asked about again.
export function pictureCheck({ dir, log = console.log, pause = 50 }) {
  const file = path.join(dir, 'seen.json'), seen = new Set(load(file)), gone = new Set(), unsure = new Set(), nothing = new Map();
  const head = url => ask(url, { method: 'HEAD', pause, tries: 2, timeout: 10_000, wait: 1000, atOnce: LOOKS });
  const there = async url => {
    const res = await head(url), like = NOTHING.find(([pattern]) => pattern.test(url));
    if (!res.ok || !like) return res.ok;
    const none = url.replace(...like);
    if (!nothing.has(none)) nothing.set(none, head(none).then(r => r.ok ? mark(r) : null));
    return mark(res) !== await nothing.get(none);
  };
  // true, false, or null when there's no answer.
  const look = async src => {
    if (seen.has(src)) return true;
    if (gone.has(src)) return false;
    try {
      const ok = await there(address(src));
      (ok ? seen : gone).add(src);
      return ok;
    } catch { unsure.add(src); return null; }
  };
  // No answer doesn't mean no picture. Cards come from an index that says it's there; a set's logo is a guess.
  const loads = async src => await look(src) ?? !DRAWING.test(src);
  loads.look = look;
  // Whether that's known without asking.
  loads.known = src => seen.has(src) || gone.has(src);
  // For an address nobody has promised anything about: only if it was seen.
  loads.sure = async src => await look(src) === true;
  // Asks about a whole list, the sites next to each other.
  loads.all = async list => { await Promise.all([...Map.groupBy(new Set(list.filter(Boolean)), src => new URL(src).host).values()].flatMap(mine => Array.from({ length: LOOKS }, async () => { while (mine.length) await loads(mine.pop()); }))); };
  loads.save = () => { save(file, [...seen]); log(`pictures checked: ${seen.size} there, ${gone.size} missing, ${unsure.size} without an answer`); };

  // Asks each picture site for a few pictures it had before, other ones every day. → the sites that have been away for three days in a row. They count as gone until they're back.
  loads.watch = async pictures => {
    const away = new Set(), book = path.join(dir, 'hosts.json'), days = load(book) ?? {}, today = new Date().toISOString().slice(0, 10), turn = Math.floor(Date.now() / DAY);
    for (const [host, list] of Map.groupBy(new Set(pictures.filter(Boolean)), src => new URL(src).host)) {
      let missing = 0;
      const few = Array.from({ length: Math.min(TRIED, list.length) }, (_, i) => list[(turn * TRIED + i * 997) % list.length]);
      for (const src of few) if (!await there(address(src)).catch(() => false)) missing++;
      if (few.length >= 4 && missing > few.length * 0.7) days[host] = [...new Set([...days[host] ?? [], today])]; else delete days[host];
      if (days[host]) log(`${host}: ${missing} of ${few.length} pictures missing, day ${days[host].length}`);
      if (days[host]?.length >= HOSTS) away.add(host);
    }
    save(book, days);
    return away;
  };
  return loads;
}
