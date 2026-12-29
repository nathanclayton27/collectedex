// "Which one is yours?": what to ask next, and who is left. The questions of a card are worked out when the site is built (build/finder.js), and checked there with these same few lines.
//   card: { v: [ids of all its versions], q: [question, …], g: [versions this site doesn't have, …], c: { what's the same for all of them }, same: [[places in v, a sentence], …], note: [[place in v, a sentence], …], m: [those that may have more stamped on them than we know] }
//   question: { k: what it asks, a: [[answer, places in v of the versions it's true for, where to look], …], not: [questions that mustn't have been left open before it] }
//   d: those whose scan has the dots of a holo's foil on it
//   g: { n: [their names], of: whose scan can stand for them, st: what's stamped on it (none: nobody has shown us) }. Their places go on after those in v.
// A version that's in none of a question's answers stays, whatever somebody answers: nobody has shown yet what's true for it.
export const everyone = card => Array.from({ length: card.v.length + (card.g?.length ?? 0) }, (_, i) => i);
// is it one of ours?
export const real = (card, i) => i < card.v.length;
const told = q => new Set(q.a.flatMap(a => a[1]));
// When all that shine do so in the same place, it's enough to ask whether it shines at all.
// The first question that leaves somebody out, with the answers that can still be true. skip: the kinds of questions somebody wasn't sure about
export function next(card, left, skip = []) {
  if (!left.some(i => real(card, i))) return null; // only versions this site doesn't have: that's the end
  for (const q of card.q) { if (skip.includes(q.k) || q.not?.some(k => skip.includes(k))) continue; const a = q.a.filter(x => x[1].some(i => left.includes(i))); if (a.length > 1) return a.length === 2 && a[0][0] === 'Nowhere' ? { k: 'shine', a: [['No, or it’s only glossy', ...a[0].slice(1)], ['Yes', ...a[1].slice(1)]], q } : { k: q.k, a, q }; }
  return null;
}
export const keep = (left, q, answer) => { const all = told(q); return left.filter(i => answer[1].includes(i) || !all.has(i)); };
// Those that are left can't be told apart by looking: the sentence that says why
export const alike = (card, left) => left.length < 2 ? '' : card.same?.find(([l]) => left.every(i => l.includes(i)))?.[1] ?? '';

// Everything we know about version i, to compare with the card in somebody's hand: [what, how it is]. What's asked on the way is in it, and what's the same for all versions (plan.c).
const LABEL = { stamp: 'Stamp', rank: 'Stamp', red: 'Cheeks', shadow: 'Shadow', year: 'Small print', code: 'Set letters', sign: 'Behind the words', balls: 'Foil', where: 'Foil', look: 'Pattern' };
export function facts(plan, i) {
  const say = k => plan.q.find(q => q.k === k)?.a.find(a => a[1].includes(i))?.[0], where = say('where') ?? plan.c?.where, only = plan.m?.includes(i) ? '' : ', nothing else';
  const HOW = { stamp: x => /^No stamp/.test(x) ? 'None' : /^No other/.test(x) ? plan.c.stamp + only : /nothing else$/.test(x) ? x : x + only, rank: x => /^Nothing/.test(x) ? 'No rank' : x, shadow: x => x === 'No' ? 'None beside the picture' : 'A dark one beside the picture', year: x => `${x} right before “Nintendo”`, balls: x => /^No,/.test(x) ? '' : x, where: x => x === 'Nowhere' ? 'None, at most a gloss' : x, look: x => where === 'Nowhere' ? '' : x };
  return Object.keys(LABEL).map(k => { const x = say(k) ?? (k === 'stamp' && plan.q.some(q => q.k === 'rank') ? null : plan.c?.[k]); return x && [LABEL[k], HOW[k]?.(x) ?? x]; }).filter(x => x?.[1]);
}
// Which of ours come closest: those that are still possible, then the sibling of the one we don't have, then those with the most answers in common
export const closest = (plan, left) => { const ours = plan.v.map((_, i) => i), at = (i, q) => q.a.findIndex(a => a[1].includes(i)), like = i => Math.max(...left.map(j => plan.q.filter(q => at(i, q) >= 0 && at(i, q) === at(j, q)).length)); const kin = new Set(left.map(i => plan.g?.[i - plan.v.length]?.of)); return ours.toSorted((a, b) => left.includes(b) - left.includes(a) || kin.has(b) - kin.has(a) || like(b) - like(a) || a - b).slice(0, 6); };
// What's drawn on a scan (stamps.js) without our own labels, like "No. 60": somebody could take one for a stamp
export const unlabeled = st => (st ?? '').split(';').filter(l => l && !/^tag,/.test(l)).join(';');
// Where the light lies on a whole card while it's at x, y over all of them, both from 0 to 1: on the card's foil, from the top of that to its foot, in shares of the card's width and height. kind: where it's foil (foil.js), plain: a plain mirror. Its bright bands are above the light, so that's lower there
const LIT = { window: [.16, .46], frame: [.16, .46], reverse: [.52, .84] }, LOW = { reverse: [.56, .88], full: [.3, 1] };
export const litAt = (kind, plain, x, y) => { const [top, foot] = (plain && LOW[kind]) || LIT[kind] || [.2, .8]; return [.12 + .76 * x, top + (foot - top) * y]; };
