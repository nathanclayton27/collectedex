// What the page of a shared binder (ours.js) asks the database: the functions of supabase/shared.sql, each with one of a few answers. call(name, args): from sync.js, as the person who's signed in.

// What a "no" means, by the words of shared.sql or the code of the database. line: nothing came back, so it's worth trying again. later: too much for now (savelimit.sql).
const WHY = { 'not yours': 'gone', 'not signed in': 'out', 'ten already': 'ten', full: 'full', taken: 'taken', 'not allowed': 'first' };
const CODE = { 23505: 'again', 42501: 'out', PGRST301: 'out', PGRST303: 'out', PT429: 'later' }, LIMIT = { name_fits: 'name', title_fits: 'title' }; // 23514: one of the limits of the tables, and which one is in the message
export const reason = e => WHY[e?.message] ?? (e?.code === '23514' ? LIMIT[/"(\w+)"$/.exec(e.message)?.[1]] : CODE[e?.code]) ?? (e?.code ? 'again' : 'line');
export class No extends Error { constructor(why, cause) { super(why, { cause }); this.why = why; } }

export function shared(call) {
  const ask = async (name, args) => { try { return await call(name + '_shared', args); } catch (e) { throw new No(reason(e), e); } };
  return {
    list: () => ask('list', {}),
    // null: nothing has changed since `known`.
    open: (which, known = null) => ask('open', { which, known }),
    start: (what, called, me) => ask('start', { what, called, me }),
    invite: which => ask('invite', { which }),
    async join(pass, me) { const a = await ask('join', { pass, me }); if (a?.no) throw new No(a.no); return a.id; },
    save: (which, own) => ask('save', { which, own }),
    look: (which, card, yes) => ask('look', { which, card, yes }),
    leave: (which, who = null) => ask('leave', { which, who }),
    // Every open invite of a binder stops working. shared.sql does that whenever somebody's taken out, so this takes out nobody: an id that no member can have.
    recall: which => ask('leave', { which, who: '00000000-0000-0000-0000-000000000000' }),
    end: which => ask('end', { which }),
  };
}
