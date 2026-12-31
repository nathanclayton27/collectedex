// Optional accounts: the same cards, wish list, pins and settings on every device someone signs in on. Only used when site/cloud.json names a Supabase project.
// The browser's own copy always comes first; the account's copy follows it. Nothing is drawn here: account.js connects it to the pages.
import { SESSION } from './pages.js';
import { gamesIn, mergeGames } from './games/record.js';
import { hold, NOT_NOW, spent, wait } from './often.js';

const SAVE_AFTER = 700; // ms after the last change
const TRY_AGAIN = 30_000; // ms after a save that failed
const LATER = 'later', REST = 10_000; // ms without a mark, after which a save that has to wait may use what often.js keeps back. Longer than it takes to look at the next card
const GIVE_UP = 20_000; // ms for one request
const KEY = 'binder-sync'; // { user, last }: whose account this browser matched with, and what that account had then

// The days cards were marked (pages.js), by day in the account: { "20815": ["42345-h", …] }. That's half as long.
export const byDay = o => { const out = {}; for (const [id, d] of Object.entries(o)) (out[d] ??= []).push(id); return out; }, fromDays = o => Object.fromEntries(Object.entries(o).flatMap(([d, ids]) => (Array.isArray(ids) ? ids : []).filter(id => typeof id === 'string').map(id => [id, +d])));

// Both sides' changes since the last time they matched. With nothing to compare to, a card marked on either side stays marked.
export function mergeList(last, mine, theirs) {
  const before = new Set(last), here = new Set(mine), out = new Set(theirs);
  for (const id of here) if (!before.has(id)) out.add(id);
  for (const id of before) if (!here.has(id)) out.delete(id);
  return [...out];
}

// The same for things with a value: a setting, or a pinned binder with its filters. What changed here since the last time wins. With nothing to compare to, the account does.
const tidy = v => Array.isArray(v) ? v.map(tidy) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, tidy(v[k])])) : v;
const word = v => JSON.stringify(tidy(v)) ?? '';
export function mergeMap(last, mine, theirs) {
  if (!last) return { ...mine, ...theirs };
  const changed = k => word(mine[k]) !== word(last[k]), out = {};
  for (const k of Object.keys(mine)) if (!(k in theirs) && changed(k)) out[k] = mine[k]; // new here: first, as the newest pin is
  for (const k of Object.keys(theirs)) { const v = changed(k) ? mine[k] : theirs[k]; if (v !== undefined) out[k] = v; }
  return out;
}

const byKey = pins => Object.fromEntries((Array.isArray(pins) ? pins : []).filter(p => typeof p?.key === 'string').map(p => [p.key, p.filter ?? {}])), asPins = map => Object.entries(map).map(([key, filter]) => ({ key, filter }));
// Their order too: as here if it was changed here since the last time, otherwise as in the account. New ones of the other side come first, as a new pin does.
export function mergePins(last, mine, theirs) {
  const all = mergeMap(last && byKey(last), byKey(mine), byKey(theirs)), keys = l => Object.keys(byKey(l)), m = keys(mine), t = keys(theirs), was = last ? keys(last) : [], line = (l, o) => l.filter(k => o.includes(k)).join('\n'), first = last && line(m, was) !== line(was, m) ? m : t;
  return asPins(Object.fromEntries([...Object.keys(all).filter(k => !first.includes(k)), ...first.filter(k => k in all)].map(k => [k, all[k]])));
}
// Binders someone put together: by their id, each with its name, size and pockets as one thing.
const byId = own => Object.fromEntries((Array.isArray(own) ? own : []).filter(b => typeof b?.id === 'string').map(({ id, ...b }) => [id, b])), asOwn = map => Object.entries(map).map(([id, b]) => ({ id, ...b }));
const object = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, list = v => Array.isArray(v) ? v : [], parsed = t => { try { return JSON.parse(t); } catch { return null; } };
// The settings, each as one thing, except the wall: there every Pokémon’s card is a choice of its own. And someone's trades, pending and done (swaps.js), and the binders on the shelf (stand.js): each counts by itself. The first time a device sends its shelf, the account's counts.
const mergeSettings = (last, mine, theirs) => { const all = mergeMap(last, mine, theirs); for (const k of ['wall', 'swapped', 'pending', 'stand']) if (mine[k] && theirs[k]) all[k] = mergeMap(k === 'stand' && !last?.stand ? null : last && object(last[k]), object(mine[k]), object(theirs[k])); return all; };
export function merge(last, mine, theirs) {
  return {
    cards: mergeList(last?.cards ?? [], mine.cards, theirs.cards), wishes: mergeList(last?.wishes ?? [], mine.wishes, theirs.wishes),
    pins: mergePins(last?.pins, mine.pins, theirs.pins), settings: mergeSettings(last && object(last.settings), mine.settings, theirs.settings),
    own: asOwn(mergeMap(last && byId(last.own), byId(mine.own), byId(theirs.own))), copies: mergeMap(last && object(last.copies), object(mine.copies), theirs.copies), since: mergeMap(last && object(last.since), object(mine.since), object(theirs.since)), games: mergeGames(last?.games, mine.games, theirs.games),
  };
}
// What isn't the same in two of them. The order of cards doesn't count, that of pins does.
const alike = { cards: v => [...v].sort().join(), wishes: v => [...v].sort().join(), pins: v => word(Object.entries(byKey(v))), settings: word, own: v => word(byId(v)), copies: v => word(object(v)), since: v => word(object(v)), games: v => word(object(v)) };
const COLUMN = { pins: JSON.stringify, settings: JSON.stringify, own: JSON.stringify, copies: JSON.stringify, since: v => JSON.stringify(byDay(v)), games: v => JSON.stringify(object(v)) }; // written as text
const ROOM = { pins: 190_000, own: 290_000, copies: 290_000, since: 880_000, games: 290_000 }; // the longest text the database takes for these, with some room
export const differs = (a, b, but) => Object.keys(alike).filter(k => ![].concat(but).includes(k) && alike[k](a[k]) !== alike[k](b[k]));

// createClient: the library's. local: get() and set(state, changed) for what's in this browser, kept(): whether the browser really stored it, bare(): whether it never stored a card. redraw(changed): after something came from the account.
// back: what someone came back from Google with (google.js), if they did. signIn: how to get there.
// ask({ cards, pins, own }, email): whether what's in this browser and not in the account belongs there. Promise of true, false, or undefined for no answer. Left out where nobody can be asked.
// tell({ user, state, problem }): for whoever shows it. problem: cancelled or failed, after a sign-in that didn't work. crowded: which of these are too many to be saved: pins, own, copies. state: out, getting, waiting (for that answer), saving, later (in a few minutes, after a lot of saves), saved or failed.
export async function startSync({ createClient, cloud, back, signIn, store, local, redraw, ask, tell = () => {} }) {
  const db = createClient(cloud.url, cloud.key, {
    auth: { detectSessionInUrl: false, storageKey: SESSION }, // nothing in an address signs anyone in
    global: { fetch: (url, options) => fetch(url, { ...options, signal: AbortSignal.timeout(GIVE_UP) }) }, // one that never answers would hold up every later save
  });
  const rows = () => db.from('collections');
  let user, timer, pause, matched, started = false, problem, putting = false, asking = false, crowded = [], verdict, leaving = false, queue = Promise.resolve();
  const say = state => tell({ user, state, problem, crowded });
  const no = ['since', 'games'].filter(k => !cloud[k]), known = all => Object.fromEntries(Object.entries(all).filter(([k]) => !no.includes(k))); // an account without room for the days, or for the games: they stay in this browser, and nothing is compared or remembered of them

  // Kept in memory when the browser refuses to store it, or has no room left: what's stored is older then.
  function remember(value) { matched = local.kept() === false || store.set(KEY, JSON.stringify(value), false) === false ? value : undefined; return !matched; }
  function remembered() { if (matched) return matched; try { return JSON.parse(store.get(KEY)) ?? {}; } catch { return {}; } }

  const put = (all, changed) => { putting = true; try { local.set(all, changed); } finally { putting = false; } redraw(changed); };
  // Signed out: nothing is compared to the account anymore. Otherwise cards removed from this browser meanwhile would be removed from the account at the next sign-in.
  // What was here before someone signed in and said it isn't theirs comes back.
  function left() {
    const { user: whose, last, aside } = remembered();
    if (!aside) { if (last) remember({ user: whose }); return; }
    // What the account didn't get anymore stays here with it, and whoever signs in next is asked.
    const now = local.get(), unsaved = last && differs(now, last, no).length > 0;
    put(unsaved ? merge(null, aside.mine, now) : aside.mine, Object.keys(alike)); remember({ user: unsaved ? 'nobody' : aside.user });
  }

  // Returns what someone has to be asked about first, if there's anything. rest: often.js.
  async function match(rest) {
    const me = user;
    if (!me) return;
    const { data, error } = await rows().select(`cards, wishes, pins, settings, own, copies, ${['since', 'games'].filter(k => !no.includes(k)).map(k => k + ', ').join('')}updated_at`).eq('user_id', me.id).maybeSingle();
    if (error) throw error;
    if (user !== me) return; // signed out, or in as someone else, while waiting

    const saved = remembered(), mine = local.get(), theirs = { cards: list(data?.cards), wishes: list(data?.wishes), pins: list(parsed(data?.pins)), settings: object(parsed(data?.settings)), own: list(parsed(data?.own)), copies: object(parsed(data?.copies)), since: no.includes('since') ? mine.since : fromDays(object(parsed(data?.since))), games: no.includes('games') ? mine.games : gamesIn(data?.games) };
    // This browser belongs to someone else's account, or never belonged to one while this account has something already.
    const other = saved.user !== me.id && !!(saved.user || data), owned = new Set(theirs.cards), wished = new Set(theirs.wishes), pinned = byKey(theirs.pins);
    const extra = other ? { cards: [...mine.cards.filter(id => !owned.has(id)), ...mine.wishes.filter(id => !owned.has(id) && !wished.has(id))].length, pins: mine.pins.filter(p => !Object.hasOwn(pinned, p.key) && !p.key.startsWith('made=')).length, own: mine.own.filter(b => !Object.hasOwn(byId(theirs.own), b.id)).length } : {}; // the pin of an own binder goes with it
    let all, aside = saved.user === me.id ? saved.aside : undefined;
    if (extra.cards || extra.pins || extra.own) {
      // Someone else's, or the same person's from before or from another account. Only they know.
      if (verdict === undefined) return extra;
      all = verdict.yes ? merge(null, mine, theirs) : merge(verdict.then, mine, theirs); // after a no: the account, with what was marked since
      // Set aside before anything is replaced. With no room for that, nothing is replaced. (A browser that stores nothing at all keeps it in memory.)
      if (!verdict.yes) { aside = { user: saved.user ?? 'nobody', mine: verdict.then }; if (!remember({ user: aside.user, aside }) && !local.bare()) { matched = undefined; throw new Error('No room to set the cards aside.'); } }
    // An account without anything saved has nothing to compare to, whatever this browser remembers.
    // Then what's here is the same person's, unless it came from someone else's account: a day or a game the account doesn't have comes along.
    } else all = other ? { ...theirs, settings: mergeSettings(null, mine.settings, theirs.settings), ...(saved.user && saved.user !== 'nobody' ? {} : { since: { ...mine.since, ...theirs.since }, games: mergeGames(null, mine.games, theirs.games) }) } : merge(data && saved.user === me.id ? saved.last : null, mine, theirs);

    // Too many pins or binders for the database stay in this browser, and don't hold up the cards.
    const here = differs(all, mine), many = Object.keys(ROOM).filter(k => !no.includes(k) && new TextEncoder().encode(JSON.stringify(all[k])).length > ROOM[k]), there = differs(all, theirs).filter(k => !many.includes(k));
    crowded = many;
    if (here.length) put(all, here);
    remember({ user: me.id, last: known(theirs), aside });
    if (!there.length) return;

    // Not too often. What's here is kept, and the next save takes it along.
    if (!leaving && wait(rest && { rest })) return LATER;
    spent(Object.keys(alike).reduce((n, k) => n + (COLUMN[k] ?? JSON.stringify)(all[k]).length, 0));
    // Only on top of the version just read. No row back means another device saved in between: take that in and try again.
    const row = Object.fromEntries(there.map(k => [k, COLUMN[k]?.(all[k]) ?? all[k]])), saving = data ? rows().update(row).eq('user_id', me.id).eq('updated_at', data.updated_at) : rows().insert({ user_id: me.id, ...row });
    const { data: done, error: failed } = await saving.select('user_id');
    if (failed && failed.code !== '23505') throw failed;
    if (!done?.length) return match(rest);
    if (user === me) remember({ user: me.id, last: known({ ...all, ...Object.fromEntries(many.map(k => [k, theirs[k]])) }), aside });
  }

  // One save at a time, also across tabs, so a slow one can't finish after a newer one.
  const alone = rest => navigator.locks ? navigator.locks.request(KEY, () => match(rest)) : match(rest);
  // After the last mark, or when it's this browser's turn again. Whoever stops marking doesn't have to wait for that.
  function soon() {
    const ms = wait();
    clearTimeout(timer);
    clearTimeout(pause);
    timer = setTimeout(run, Math.max(SAVE_AFTER, ms));
    if (ms) pause = setTimeout(() => timer && run(true), Math.max(REST, wait({ rest: true })));
    return ms;
  }
  function run(rest) {
    clearTimeout(timer);
    timer = undefined;
    return queue = queue.then(() => alone(rest)).then(
      open => { if (!user) return; if (open === LATER) { if (!timer) soon(); say(LATER); } else if (open) question(open); else if (!timer) say('saved'); },
      e => {
        console.warn(e);
        if (!user) return;
        if (e?.code === NOT_NOW) { hold(); say(LATER); soon(); return; }
        say('failed');
        timer ??= setTimeout(run, TRY_AGAIN);
      });
  }
  // Nothing is saved until there's an answer, and nothing else waits for it. A page nobody is looking at can't ask.
  async function question(open) {
    say('waiting');
    if (asking || !ask || document.visibilityState !== 'visible') return;
    asking = true;
    const me = user, yes = await ask(open, me.email).finally(() => { asking = false; });
    if (user !== me || yes === undefined) return;
    verdict = { yes, then: local.get() };
    say('saving');
    run();
  }

  function signedIn(session) {
    if (started && user?.id === session?.user.id) return;
    started = true;
    user = session?.user;
    verdict = undefined;
    asking = false;
    if (user) problem = undefined;
    else left();
    say(user ? 'getting' : 'out');
    if (user) run();
  }

  if (back) {
    const { error } = back.token ? await db.auth.signInWithIdToken({ provider: 'google', token: back.token, nonce: back.nonce }) : {};
    if (error) console.warn(error);
    problem = back.problem ?? (error && 'failed');
  }
  // Supabase asks for no calls to it from inside this callback, hence the timeout.
  db.auth.onAuthStateChange((_event, session) => setTimeout(() => signedIn(session)));
  addEventListener('online', () => user && run());
  // Coming back to the page gets what other devices changed. Leaving it saves what's still waiting.
  document.addEventListener('visibilitychange', () => { if (user && (timer && !wait() || document.visibilityState === 'visible')) run(); });

  const settled = () => Promise.race([queue, new Promise(ok => setTimeout(ok, 5000))]);
  return {
    // Something in this browser changed.
    changed() {
      if (!user || putting) return;
      say(soon() > 5000 ? LATER : 'saving');
    },
    // These three give the reason when they don't work.
    async signIn() { try { await signIn(cloud); } catch (e) { problem = 'failed'; /* what's said next about nobody being signed in would wipe it otherwise */ throw e; } },
    // One of the database's own functions, as the person who's signed in. For the binders several people fill (ours-store.js).
    async call(name, args) { const { data, error } = await db.rpc(name, args); if (error) throw error; return data; },
    async signOut() { leaving = true; if (timer) run(); await settled(); leaving = false; return (await db.auth.signOut({ scope: 'local' })).error?.message; },
    async remove() {
      clearTimeout(timer); timer = undefined;
      await settled();
      const { error: failed } = await db.rpc('delete_my_account');
      if (failed) return failed.message;
      clearTimeout(timer); timer = undefined;
      remember({ user: 'nobody', aside: remembered().aside }); // whoever signs in here next is asked whose cards these are
      await db.auth.signOut({ scope: 'local' });
    },
  };
}
