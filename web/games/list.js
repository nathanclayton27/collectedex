// The games, in the order of the list. The build (build/games.js) makes a page for each one whose script is there, and the pages know their game from here.
// slug: its address (/games/…) and the name of its data. file: its script and styles. say: what one does in it, for the list. about: for search engines and links in a chat.
export const GAMES = [
  { slug: 'nine-pockets', file: 'pockets', name: 'Nine pockets', say: 'Nine empty pockets, with a rule for every row and column. You come up with the cards.', about: 'A page of nine empty pockets with a rule for every row and every column. Name a Pokémon card that fits both. A new page every day.' },
  { slug: 'mixed-up-foils', file: 'foils', name: 'Mixed-up foils', say: 'Six cards, and every foil is on the wrong one. Put them back.', about: 'Six Pokémon cards, and every foil is on the wrong one. Put each foil back on its card. New cards every day.' },
  { slug: 'lights-off', file: 'lights', name: 'Lights off', say: 'A card in the dark, and only its foil glimmers. Which Pokémon is it?', about: 'A Pokémon card in the dark, and only its foil glimmers. Five tries to say which Pokémon is on it. A new card every day.' },
  { slug: 'not-a-cent-over', file: 'cent', name: 'Not a cent over', say: 'Up to five cards, as close to the amount as you can. You don’t see the prices.', about: 'Twelve Pokémon cards without their prices. Lay down up to five and get as close to the amount as you can, but not a cent over. New cards every day.' },
];
