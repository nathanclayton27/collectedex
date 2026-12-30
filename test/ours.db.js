// A stand-in for the database of the shared binders: what supabase/shared.sql does, once more in JavaScript, for the tests and for trying the page before that script has been run. It isn't part of the site.
// It takes its limits and patterns from the script itself, so the two can't drift apart. What only a real database can show, rights and rules on rows and two people at the same moment, it can't.
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const SQL = readFileSync(new URL('../supabase/shared.sql', import.meta.url), 'utf8');
const pattern = (name, op) => { const line = SQL.match(new RegExp(`constraint ${name}\\s+check (.*)`))[1], all = [...line.matchAll(new RegExp(`${op} '([^']*)'`, 'g'))].map(m => new RegExp(m[1].replace(/\\U([0-9a-f]{8})/g, (_, h) => `\\u{${parseInt(h, 16).toString(16)}}`), 'u')); return { test: s => all.some(r => r.test(s)) }; }, most = name => +SQL.match(new RegExp(`constraint ${name}\\s+check [^\\n]*?(?:<= |between 1 and )(\\d+)`))[1];
export const RULES = { address: pattern('address_is_one', '~'), title: pattern('title_fits', '!~'), name: pattern('name_fits', '!~'), ids: pattern('cards_are_ids', '~'), cards: most('cards_are_ids'), looks: most('looks_are_ids'), titleLong: most('title_fits'), nameLong: most('name_fits'), people: most('six_people'), binders: most('ten_binders'), tries: +SQL.match(/if n > (\d+) then/)[1], codes: +SQL.match(/order by o\.ends desc offset (\d+)/)[1] + 1 };

// As Postgres says it.
const limit = (name, table = 'shared_members') => stop(`new row for relation "${table}" violates check constraint "${name}"`, '23514');
const stop = (message, code = 'P0001') => { throw Object.assign(new Error(message), { code }); }, print = s => createHash('sha256').update(String(s ?? '')).digest('hex'), copy = x => structuredClone(x);
export function database({ now = () => Date.now() } = {}) {
  let binders = new Map(), members = [], codes = [], tries = new Map(), order = 0;
  const day = () => new Date(now()).toISOString().slice(0, 10), inside = b => members.filter(m => m.binder === b).sort((x, y) => x.joined - y.joined), text = l => `{${l.join()}}`;
  const fits = m => { if (typeof m.name !== 'string' || ![...m.name].length || [...m.name].length > RULES.nameLong || m.name !== m.name.replace(/^ +| +$/g, '') || RULES.name.test(m.name)) limit('name_fits'); if (!Array.isArray(m.cards)) stop('null value', '23502'); for (const [k, n] of [['cards', RULES.cards], ['looks', RULES.looks]]) if (text(m[k]).length > n || !RULES.ids.test(text(m[k]))) limit(`${k}_are_ids`); };
  const changed = b => { const x = binders.get(b); if (!x) return; x.changes++; if (!inside(b).length) { binders.delete(b); } };
  const drop = list => { const ids = new Set(list.map(m => m.id)); members = members.filter(m => !ids.has(m.id)); codes = codes.filter(c => !ids.has(c.member)); for (const m of list) changed(m.binder); };
  const free = (n, taken) => { for (let i = 1; i <= n; i++) if (!taken.includes(i)) return i; return null; };
  const lock = (who, b) => members.find(m => m.binder === b && m.user === who) ?? stop('not yours'), first = b => inside(b)[0];
  const change = (m, o) => { const next = { ...m, ...o }; fits(next); Object.assign(m, next); changed(m.binder); };
  const join = (who, binder, name) => { const m = { id: randomUUID(), binder, user: who, seat: free(RULES.people, inside(binder).map(x => x.seat)), nth: free(RULES.binders, members.filter(x => x.user === who).map(x => x.nth)), name, cards: [], looks: [], seen: day(), joined: ++order }; fits(m); members.push(m); changed(binder); return m; };
  const say = m => ({ id: m.id, seat: m.seat, name: m.name });
  const does = {
    list_shared: who => members.filter(m => m.user === who).map(m => ({ ...pick(binders.get(m.binder)), me: m.id, cards: m.cards, members: inside(m.binder).map(say) })).sort((a, b) => a.title < b.title ? -1 : 1),
    open_shared(who, { which, known = null }) { const me = members.find(m => m.binder === which && m.user === who), b = binders.get(which); if (!me || !b) stop('not yours'); return known === b.changes ? null : { ...pick(b), changes: b.changes, me: me.id, members: inside(which).map(m => ({ ...say(m), cards: m.cards, looks: m.looks, seen: m.seen })) }; },
    start_shared(who, { what, called, me }) { if (free(RULES.binders, members.filter(x => x.user === who).map(x => x.nth)) === null) stop('ten already'); if (!RULES.address.test(what)) limit('address_is_one', 'shared_binders'); if (typeof called !== 'string' || !called || called.length > RULES.titleLong || called !== called.trim() || RULES.title.test(called)) limit('title_fits', 'shared_binders'); const id = randomUUID(); binders.set(id, { id, address: what, title: called, changes: 0 }); try { join(who, id, me); } catch (e) { binders.delete(id); throw e; } return id; },
    invite_shared(who, { which }) { const me = lock(who, which); if (inside(which).length >= RULES.people) stop('full'); const mine = new Set(inside(which).map(m => m.id)); codes = codes.filter(c => !mine.has(c.member) || c.ends > now()); const own = codes.filter(c => c.member === me.id).sort((a, b) => b.ends - a.ends || b.n - a.n).slice(RULES.codes - 1); codes = codes.filter(c => !own.includes(c)); const fresh = randomUUID().replaceAll('-', ''); codes.push({ print: print(fresh), member: me.id, ends: now() + 864e5, n: ++order }); return fresh; },
    join_shared(who, { pass, me }) {
      const t = tries.get(who), old = !t || t.since < now() - 36e5, n = old ? 1 : Math.min(t.n + 1, 1000); tries.set(who, { since: old ? now() : t.since, n }); if (n > RULES.tries) return { no: 'slow' };
      const c = codes.find(x => x.print === print(pass) && x.ends > now()), b = c && members.find(m => m.id === c.member)?.binder; if (!b) return { no: 'code' }; if (inside(b).some(m => m.user === who)) return { id: b };
      if (inside(b).length >= RULES.people) return { no: 'full' }; if (members.filter(m => m.user === who).length >= RULES.binders) return { no: 'ten' }; try { join(who, b, me); } catch (e) { if (/^2350|^23514/.test(e.code)) return { no: 'name' }; throw e; } codes = codes.filter(x => x !== c); return { id: b };
    },
    save_shared(who, { which, own }) { const m = lock(who, which); if (!Array.isArray(own)) stop('null value', '23502'); if (text(m.cards) !== text(own) || m.seen !== day()) change(m, { cards: [...own], seen: day() }); return binders.get(which).changes; },
    look_shared(who, { which, card, yes }) { const m = lock(who, which); if (yes && inside(which).some(x => x !== m && x.looks.includes(card))) stop('taken'); change(m, { looks: [...m.looks.filter(x => x !== card), ...(yes ? [card] : [])] }); return binders.get(which).changes; },
    leave_shared(me, { which, who = null }) { const m = lock(me, which); if (who === null || who === m.id) { drop([m]); return null; } if (first(which) !== m) stop('not allowed'); const all = new Set(inside(which).map(x => x.id)); codes = codes.filter(c => !all.has(c.member)); drop(inside(which).filter(x => x.id === who)); return null; },
    end_shared(who, { which }) { const m = lock(who, which); if (first(which) !== m) stop('not allowed'); const all = inside(which); binders.delete(which); drop(all); return null; },
  };
  const pick = ({ id, address, title }) => ({ id, address, title });
  return {
    // As the person `who`, or as somebody who isn't signed in.
    call(who, name, args = {}) { if (!Object.hasOwn(does, name)) stop(`Could not find the function public.${name}`, 'PGRST202'); if (!who) stop(`permission denied for function ${name}`, '42501'); return copy(does[name](who, copy(args))); },
    as(who) { return async (name, args) => this.call(who, name, args); },
    // "Delete my account": everything of this person goes, as with "on delete cascade".
    gone(who) { drop(members.filter(m => m.user === who)); tries.delete(who); },
    rows: () => ({ binders: binders.size, members: members.length, codes: codes.length, tries: tries.size }), inside: b => copy(inside(b)),
  };
}
