// Every card title has a binder of its own for the search. Their cards are spread over this many files.
export const SHARDS = 128;
export const shardOf = slug => { let h = 0; for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % SHARDS; };

// Where the Pokémon of each generation come from. Their Pokédex binders are called first-cards-kanto and so on (build/collections.js).
export const REGION = ['', 'Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unova', 'Kalos', 'Alola', 'Galar', 'Paldea'];

// Binders that are about prize and staff cards. Everywhere else those are left out unless someone wants them.
export const PRIZES = new Set(['prize', 'staff', 'championship', 'world-championships']);

// What a Pokémon and everything it evolves from and into are called together: after its star, the one whose cards are worth most.
// members: [{ slug, name }], from the first stage to the last. worth: Map of slug → what its cards cost together.
const BABIES = new Set('pichu cleffa igglybuff togepi tyrogue smoochum elekid magby azurill wynaut budew chingling bonsly mime-jr happiny munchlax riolu mantyke toxel'.split(' '));
const MIDDLE = new Set(['pikachu', 'electabuzz', 'magmar', 'clefairy', 'jigglypuff', 'marill', 'chansey', 'roselia']); // known better than what they evolve into
export function familyName(members, worth) {
  if (members.some(m => m.slug === 'eevee')) return 'Eeveelutions';
  const of = m => worth.get(m.slug) ?? 0, first = members.find(m => !BABIES.has(m.slug)) ?? members[0], last = members.at(-1);
  // Branches such as Slowbro and Slowking all count as last; only what stands between first and last doesn't.
  const known = members.filter(m => !BABIES.has(m.slug) && (m === first || m === last || MIDDLE.has(m.slug) || members.length > 3 || members.length === 2)), list = known.length ? known : members;
  // The last stage wins unless another one is clearly worth more, so the name doesn't change with the day's prices.
  const top = list.reduce((a, m) => of(m) > of(a) ? m : a);
  return `${(of(top) > of(last) * 1.35 || !list.includes(last) ? top : last).name} family`;
}
