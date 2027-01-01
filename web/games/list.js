// The games, in the order of the list. The build (build/games.js) makes a page for each one whose script is there, and the pages know their game from here.
// beta: says so beside its name and in "How It Works".
// before: so many more earlier rounds, from before the first day. They are the last puzzles of its file (record.js says how they're numbered).
// slug: its address (/games/…) and the name of its data. file: its script and styles. sign: in front of the name in a shared result. say: what one does in it, for the list. about: for search engines and links in a chat.
export const GAMES = [
  { slug: 'nine-pockets', file: 'pockets', sign: '🗂️', name: 'Nine Pockets', say: 'Nine empty pockets, with a rule for every row and column. You come up with the cards.', about: 'A page of nine empty pockets with a rule for every row and every column. Name a Pokémon card that fits both. A new page every day.' },
  { slug: 'lights-off', file: 'lights', before: 60, sign: '🌙', name: 'Lights Off', say: 'A card in the dark, and only its foil glimmers. Who’s that Pokémon?', about: 'A Pokémon card in the dark, and only its foil glimmers. Five tries to say which Pokémon is on it. A new card every day.' },
  { slug: 'not-a-cent-over', file: 'cent', sign: '💰', name: 'Not a Cent Over', say: 'Up to five cards, as close to the amount as you can. You don’t see the prices.', about: 'Twelve Pokémon cards without their prices. Lay down up to five and get as close to the amount as you can, but not a cent over. New cards every day.' },
  { slug: 'from-card-to-card', file: 'hop', sign: '🔗', name: 'From Card to Card', say: 'Find the cards that connect the first one with the last one.', about: 'The first and the last Pokémon card are given. Find the ones that connect them, by artist, set and Pokémon. New cards every day.' },
  { slug: 'mixed-up-foils', file: 'foils', sign: '🔀', beta: true, name: 'Mixed-Up Foils', say: 'Six cards, and every foil is on the wrong one. Put them back.', about: 'Six Pokémon cards, and every foil is on the wrong one. Put each foil back on its card. New cards every day.' },
];
