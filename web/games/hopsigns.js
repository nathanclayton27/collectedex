// The signs of "From card to card", for the game and for its moving picture on the list.
const I = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
// A brush, a booster pack, a Pokémon's head, and the one that doesn't say which.
export const SIGN = {
  a: I('<path d="M19.500 4.500c-4 1.500-8 5-10.200 8.600l1.900 1.900c3.600-2.200 7.100-6.200 8.300-10.500z"/><path d="M9 13.500c-2.600-.3-3.900 1.300-4 3.200-.1 1.300-.6 2-1.500 2.500 3 .9 7.200.4 7.400-3.600"/>'),
  s: I('<path d="M6.500 5.500h11v13h-11z"/><path d="M6.500 5.500l1-2h9l1 2M6.500 18.500l1 2h9l1-2"/><path d="M12 9l.9 2 2.100.2-1.600 1.400.5 2.100L12 13.600l-1.900 1.100.5-2.100L9 11.200l2.100-.2z" stroke-width="1.500"/>'),
  p: I('<path d="M6.200 11.500L4.500 3.500l5.300 4.200a8 8 0 0 1 4.400 0l5.300-4.200-1.700 8c.5 1 .7 2 .7 3 0 3.600-2.900 6-6.500 6s-6.500-2.400-6.500-6c0-1 .2-2 .7-3z"/><path d="M9.300 13.500v.2M14.700 13.500v.2M10.800 16.800c.8.6 1.600.6 2.400 0"/>'),
  x: I('<path d="M8.600 9.200c.2-2 1.600-3.200 3.500-3.200 2 0 3.500 1.300 3.500 3.100 0 2.600-3.500 2.700-3.500 5.200M12.100 18v.1" stroke-width="2.400"/>'),
};
