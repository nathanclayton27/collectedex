// Live prices: a once-a-day copy of tcgcsv.com's TCGplayer prices, and the rules for pricing each pocket.
import path from 'node:path';
import { AGENT, ask, DAY, isDown, load, save } from './net.js';

export { AGENT };
const FEED = 'https://tcgcsv.com';
const CATEGORY = 3; // Pokémon. Japanese cards are 85; no list on the site has any.
const PAUSE = 100; // ms between requests
const MOST_FAILURES = 30; // groups that may fail before the whole refresh counts as failed
const DOUBT = 7, GONE = 14, GHOST = 30; // days: see refresh()
export const REF_DATE = '2026-12-26';

// Which of a product's printings to price: the first one on the list. If it has none of them, the one priced closest to the reference.
export function pickType(printings, subTypes, ref) {
  const gap = t => printings[t].market ? Math.abs(printings[t].market - ref) : Infinity;
  return subTypes.find(t => printings[t]) ?? Object.keys(printings).reduce((a, b) => a === null || gap(b) < gap(a) ? b : a, null);
}

// A market price that the copies on sale contradict: far under the cheapest one ('low') or far over the middle one ('high').
// It happens when a card has hardly sold. A gap of a few dollars doesn't count.
// With expensive cards, twice as much and more than $50 is enough.
export function contradicted({ low, mid, market }) {
  if (low && (market < low / 3 && low - market > 5 || market < low / 2 && low - market > 50)) return 'low';
  if (mid && (market > mid * 3 && market - mid > 5 || market > mid * 2 && market - mid > 50)) return 'high';
  return null;
}
// A few dollars, while the cheapest copy costs more than twelve times that and over $20: a slip in the data. Better no price than this one.
export const absurd = ({ low, market }) => !!market && !!low && market < 5 && low > 20 && market < low / 12;
// The only copy for sale costs far more than others sold for. That says little about the card.
export const lonely = ({ low, mid, market }) => !!low && !!mid && mid <= low * 1.03 && low > market * 4;

// References that didn't come from TCGplayer, so they can stand in for a TCGplayer price that can't be right.
export const independent = m => m.source === 'pricecharting';

// ---------- Is an answer worth taking? ----------

const real = rows => rows.filter(r => r.length < 6); // without the printings that only keep their place (see keepPlaces)
const days = (from, to) => (Date.parse(to) - Date.parse(from)) / DAY;
const middle = list => list.sort((a, b) => a - b)[list.length >> 1];

// What's wrong with a group's new prices, next to the ones from before: most of them gone, or all of them suddenly many times higher or lower.
export function suspicious(old, rows) {
  const was = real(old), before = new Map(was.map(r => [`${r[0]} ${r[1]}`, r[4]])), market = list => list.filter(r => r[4]).length;
  if (was.length && !rows.length) return `no prices, there were ${was.length}`;
  if (was.length < 10) return null;
  if (rows.length < was.length * 0.6) return `only ${rows.length} prices, there were ${was.length}`;
  if (market(rows) < market(was) * 0.5) return `market prices for only ${market(rows)} printings, there were ${market(was)}`;
  const moves = rows.filter(r => r[4] && before.get(`${r[0]} ${r[1]}`)).map(r => r[4] / before.get(`${r[0]} ${r[1]}`));
  return moves.length >= 10 && !(middle(moves) < 4 && middle(moves) > 1 / 4) ? 'prices many times higher or lower than before' : null;
}

// A card nobody has for sale today isn't in the feed at all. Its printings keep their place, without a price, because a pocket's id (and with it every tick
// people have put on the card) ends with the printing. If other printings of the card are there and this one never sold, it was a mistake that TCGplayer has corrected. If it did sell, it stays for a month.
export function keepPlaces(old, rows, today) {
  const now = Map.groupBy(rows, r => r[0]);
  for (const [pid, subType, , , market, since] of old) {
    if (now.get(pid)?.some(r => r[1] === subType) || (now.has(pid) && (since ? days(since, today) > GHOST : !market))) continue;
    rows.push([pid, subType, null, null, null, since ?? today]);
  }
  return rows;
}

// Groups that TCGplayer has no date for come with the day of the update instead, another one every day. undated: the first day it was seen.
function markUndated(list, before, updated) {
  const known = new Map(before.sets.map(s => [s.groupId, s])), today = updated.slice(0, 10), last = before.updated?.slice(0, 10);
  for (const s of list) {
    const old = known.get(s.groupId);
    if (s.publishedOn.slice(0, 10) === today && old && (old.undated || (last !== today && old.publishedOn.slice(0, 10) === last))) s.undated = old.undated ?? last;
  }
  return list;
}

export class Prices {
  // map: data/price_map.json. live: false serves the reference prices only.
  constructor({ map, dir, live = true, feed = FEED, pause = PAUSE, log = console.log }) {
    Object.assign(this, { map, live, feed, pause, log, file: path.join(dir, 'prices.json') });
    // sets: the English groups as tcgcsv lists them. groups: "3/604" → { asOf, rows: [[productId, subType, low, mid, market]], doubt }
    this.cache = { updated: null, sets: [], groups: {} };
    this.failed = 0;
    if (live) this.load();
    this.index();
  }

  load() {
    const saved = load(this.file);
    if (saved?.sets && saved.groups) this.cache = saved;
  }

  save() { save(this.file, this.cache); }

  // productId → { subType → prices }
  index() {
    this.products = new Map();
    for (const { asOf, rows } of Object.values(this.cache.groups)) {
      for (const [pid, subType, low, mid, market, since] of rows) {
        if (!this.products.has(pid)) this.products.set(pid, {}); else if (since && this.products.get(pid)[subType]) continue; // only a kept place: the product is in another set now
        this.products.get(pid)[subType] = { subType, low, mid, market, asOf };
      }
    }
  }

  // The answer for one pocket.
  price(id) {
    const m = this.map[id];
    const saved = status => ({ price: m.ref, subType: null, low: null, mid: null, source: m.source, asOf: REF_DATE, status });
    if (!this.live) return saved('off');
    if (m.pin || !m.pid) return saved('pinned');
    const printings = this.products.get(+m.pid);
    if (!printings) return saved('not-listed');

    const hit = printings[pickType(printings, m.subTypes, m.ref)];
    // Never midPrice: asking prices on rare cards can be wildly off.
    if (!hit.market) return { ...saved(m.source === 'tcgplayer-listing' ? 'listing' : 'no-sales'), subType: hit.subType, low: hit.low, mid: hit.mid };
    const odd = contradicted(hit);
    if (odd && independent(m)) return { ...saved('doubtful'), subType: hit.subType, low: hit.low, mid: hit.mid };
    const out = { price: hit.market, subType: hit.subType, low: hit.low, mid: hit.mid, source: 'tcgplayer', asOf: hit.asOf, status: 'live' };
    if (odd) out.review = odd;
    else if (hit.market > m.ref * 3 || hit.market < m.ref / 3) out.review = 'moved';
    return out;
  }

  // All pockets, or one binder's.
  all(binder) {
    const out = {};
    for (const [id, m] of Object.entries(this.map)) if (!binder || m.binder === binder) out[id] = this.price(id);
    return out;
  }

  status() {
    const counts = {};
    let review = 0;
    for (const p of Object.values(this.all())) {
      counts[p.status] = (counts[p.status] || 0) + 1;
      if (p.review) review++;
    }
    return { live: this.live, asOf: this.cache.updated, pockets: counts, review, groups: Object.keys(this.cache.groups).length, failedGroups: this.failed };
  }

  // How old the prices are, in days.
  age() { return this.cache.updated ? days(this.cache.updated, new Date().toISOString()) : Infinity; }

  async get(url) {
    try {
      const { ok, status, body } = await ask(this.feed + url, { pause: this.pause });
      if (!ok) throw new Error(`HTTP ${status}`);
      return body;
    } catch (e) { throw new Error(`${url}: ${e.message}`); }
  }

  async results(url) {
    const body = await this.get(url);
    let results;
    try { ({ results } = JSON.parse(body)); } catch { /* a web page, or cut off */ }
    if (!Array.isArray(results)) throw new Error(`${url}: no results in the answer`);
    return results;
  }

  async priceRows(key) {
    const rows = (await this.results(`/tcgplayer/${key}/prices`)).map(r => [r.productId, r.subTypeName, ...[r.lowPrice, r.midPrice, r.marketPrice].map(n => n <= 0 ? null : n ?? null)]);
    if (rows.some(r => !Number.isInteger(r[0]) || typeof r[1] !== 'string' || r.slice(2).some(n => n !== null && typeof n !== 'number'))) throw new Error(`/tcgplayer/${key}/prices: not the format it used to be`);
    return rows;
  }

  // Fetches every group that isn't from the newest update yet. A group that fails, or whose answer can't be right, keeps its older prices.
  // An odd answer is believed once it has been the same for DOUBT days. A group that's no longer listed stays for GONE days, unless its products have moved to another one.
  async refresh() {
    const said = Date.parse((await this.get('/last-updated.txt')).trim()), before = this.cache;
    if (!said) throw new Error('/last-updated.txt: no date in the answer');
    const updated = new Date(said).toISOString();
    const list = (await this.results(`/tcgplayer/${CATEGORY}/groups`)).map(({ groupId, name, abbreviation, isSupplemental, publishedOn, modifiedOn }) => ({ groupId, name: String(name ?? '').slice(0, 300), abbreviation, isSupplemental, publishedOn: Date.parse(publishedOn) > Date.parse('1996') ? String(publishedOn) : updated, modifiedOn }));
    if (!list.every(s => Number.isInteger(s.groupId))) throw new Error('the list of sets isn’t in the format it used to be');
    if (list.length < before.sets.filter(s => !s.gone).length * 0.9) throw new Error(`only ${list.length} sets in the list, there were ${before.sets.length}`);
    markUndated(list, before, updated);

    const groups = {}, listed = new Set(list.map(s => s.groupId));
    let fetched = 0, failed = 0;
    for (const { groupId } of list) {
      const key = `${CATEGORY}/${groupId}`, old = before.groups[key];
      if (old) groups[key] = old;
      if (old?.asOf === updated) continue;
      try {
        const rows = await this.priceRows(key), odd = old && suspicious(old.rows, rows);
        if (odd) {
          const doubt = old.doubt ?? updated;
          groups[key] = { ...old, doubt };
          if (days(doubt, updated) < DOUBT) throw new Error(`/tcgplayer/${key}/prices: ${odd}`);
          this.log(`believed after ${DOUBT} days: ${key}, ${odd}`);
        }
        groups[key] = { asOf: updated, rows: old ? keepPlaces(old.rows, rows, updated) : rows };
        fetched++;
      } catch (e) {
        failed++;
        if (failed <= 5) this.log(`kept older prices for a group: ${e.message}`);
      }
    }
    const everywhere = new Set(list.flatMap(s => groups[`${CATEGORY}/${s.groupId}`]?.rows.map(r => r[0]) ?? []));
    const gone = before.sets.filter(s => !listed.has(s.groupId)).map(s => ({ ...s, gone: s.gone ?? updated })).filter(s => {
      const old = before.groups[`${CATEGORY}/${s.groupId}`], pids = new Set(old?.rows.map(r => r[0]));
      return pids.size && days(s.gone, updated) < GONE && [...pids].filter(pid => everywhere.has(pid)).length < pids.size * 0.8;
    });
    for (const s of gone) { groups[`${CATEGORY}/${s.groupId}`] = before.groups[`${CATEGORY}/${s.groupId}`]; this.log(`no longer listed, kept for now: ${s.name}`); }

    this.failed = failed;
    const enough = failed <= MOST_FAILURES;
    // What did arrive is kept either way, so the next try has less to ask for.
    this.cache = enough ? { updated, sets: [...list, ...gone], groups } : { ...before, groups: { ...before.groups, ...groups } };
    this.save();
    this.index();
    if (!enough) throw new Error(`${failed} groups failed${isDown(this.feed) ? ', the feed has stopped answering' : ''}`);
    this.log(`prices from ${updated}: ${fetched} groups fetched, ${failed} failed`);
  }
}
