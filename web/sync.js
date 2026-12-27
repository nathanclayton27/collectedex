// Optional: the cards someone has, the same on every device they sign in on. Only used when site/cloud.json names a Supabase project.
// The browser's own copy always comes first; the account's copy follows it.
const LIBRARY = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm';
const SAVE_AFTER = 700; // ms after the last tick
const TRY_AGAIN = 30_000; // ms after a save that failed
const GIVE_UP = 20_000; // ms for one request
const KEY = 'binder-sync'; // { user, last }: whose account this browser matched with, and what that account had then

// Both sides' changes since the last time they matched. With nothing to compare to, a card ticked on either side stays ticked.
export function merge(last, mine, theirs) {
  const before = new Set(last), here = new Set(mine), out = new Set(theirs);
  for (const id of here) if (!before.has(id)) out.add(id);
  for (const id of before) if (!here.has(id)) out.delete(id);
  return [...out].sort();
}

const same = (a, b) => a.length === b.length && [...a].sort().join() === [...b].sort().join();

// The page's address without what a sign-in leaves in it.
function address() {
  const url = new URL(location.href);
  for (const k of ['code', 'error', 'error_code', 'error_description']) url.searchParams.delete(k);
  url.hash = '';
  return url.href;
}

export async function startSync({ cloud, store, have, redraw }) {
  const { createClient } = await import(LIBRARY);
  const db = createClient(cloud.url, cloud.key, {
    auth: { flowType: 'pkce' }, // comes back with a one-time code, never with the keys to the account in the address
    global: { fetch: (url, options) => fetch(url, { ...options, signal: AbortSignal.timeout(GIVE_UP) }) }, // one that never answers would hold up every later save
  });
  const rows = () => db.from('collections');
  const node = document.getElementById('sync');
  let user, timer, matched = {}, problem, queue = Promise.resolve();

  function remember(value) {
    matched = value; // for browsers that refuse localStorage
    store.set(KEY, JSON.stringify(value));
  }
  function remembered() {
    try { return JSON.parse(store.get(KEY)) ?? matched; } catch { return matched; }
  }

  async function match() {
    const me = user;
    if (!me) return;
    const { data, error } = await rows().select('cards, updated_at').eq('user_id', me.id).maybeSingle();
    if (error) throw error;
    if (user !== me) return; // signed out, or in as someone else, while waiting

    const saved = remembered(), mine = have.list(), theirs = data?.cards ?? [], known = new Set(theirs);
    const extra = saved.user && saved.user !== me.id ? mine.filter(id => !known.has(id)) : [];
    if (extra.length && document.visibilityState !== 'visible') return; // a tab nobody is looking at can't ask
    // Someone else's ticks, or the same person's from another account. Only they know.
    const all = extra.length && !confirm(`This browser has ${extra.length} ticked ${extra.length === 1 ? 'card that isn\'t' : 'cards that aren\'t'} in ${me.email}'s account. Add ${extra.length === 1 ? 'it' : 'them'}?\n\nCancel shows only the cards from the account.`)
      ? theirs
      // An account without a row has nothing to compare to, whatever this browser remembers.
      : merge(data && saved.user === me.id ? saved.last : [], mine, theirs);
    if (!same(all, mine)) {
      have.replace(all);
      redraw();
    }
    remember({ user: me.id, last: theirs });
    if (same(all, theirs)) return;

    // Only on top of the version just read. No row back means another device saved in between: take that in and try again.
    const saving = data ? rows().update({ cards: all }).eq('user_id', me.id).eq('updated_at', data.updated_at) : rows().insert({ user_id: me.id, cards: all });
    const { data: done, error: failed } = await saving.select('user_id');
    if (failed && failed.code !== '23505') throw failed;
    if (!done?.length) return match();
    remember({ user: me.id, last: all });
  }

  // One save at a time, also across tabs, so a slow one can't finish after a newer one.
  const alone = () => navigator.locks ? navigator.locks.request(KEY, match) : match();
  function run() {
    clearTimeout(timer);
    timer = undefined;
    return queue = queue.then(alone).then(
      () => { if (user && !timer) say(`Your ticks are saved to ${user.email}.`); },
      e => {
        console.warn(e);
        if (!user) return;
        say("Your account can't be reached right now. Your ticks are still saved in this browser.");
        timer ??= setTimeout(run, TRY_AGAIN);
      });
  }

  const say = text => { node.querySelector('span').textContent = text; };
  function draw() {
    node.innerHTML = `<span role="status"></span><button type="button">${user ? 'Sign out' : 'Sign in with Google'}</button>${user ? '<button type="button" class="drop">Delete my account</button>' : ''}`;
    node.hidden = false;
    say(user ? 'Getting your cards…' : problem ?? 'Sign in to have your ticks on every device.');
    const button = node.querySelector('button');
    button.addEventListener('click', async () => {
      button.disabled = true;
      if (user) {
        if (timer) await run();
        await db.auth.signOut({ scope: 'local' });
      } else {
        const { error } = await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: address() } });
        if (error) say(`That didn't work: ${error.message}`);
      }
      button.disabled = false;
    });
    node.querySelector('.drop')?.addEventListener('click', async () => {
      if (!confirm(`Delete the account of ${user.email} and the cards saved in it? The ticks in this browser stay.`)) return;
      const { error } = await db.rpc('delete_my_account');
      if (error) return say(`That didn't work: ${error.message}`);
      remember({});
      await db.auth.signOut({ scope: 'local' });
    });
  }

  function signedIn(session) {
    if (user?.id === session?.user.id && !node.hidden) return;
    user = session?.user;
    if (user) problem = undefined;
    draw();
    if (user) run();
  }

  // Back from Google without an account: say why, and don't leave it in the address.
  const { error } = await db.auth.initialize();
  if (error) {
    problem = `You're not signed in: ${error.message}`;
    history.replaceState(history.state, '', address());
  }
  // Supabase asks for no calls to it from inside this callback, hence the timeout.
  db.auth.onAuthStateChange((_event, session) => setTimeout(() => signedIn(session)));
  addEventListener('online', () => user && run());
  // Coming back to the page gets what other devices changed. Leaving it saves what's still waiting.
  document.addEventListener('visibilitychange', () => { if (user && (timer || document.visibilityState === 'visible')) run(); });

  return {
    changed() {
      if (!user) return;
      say('Saving…');
      clearTimeout(timer);
      timer = setTimeout(run, SAVE_AFTER);
    },
  };
}
