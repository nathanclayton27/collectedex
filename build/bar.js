// The bar with the four places, as every page has it in its HTML ({{{bar}}}, just before the scripts; on the front page right after the loading screen, which it can lie over): real links, there with the first paint. places.js makes it work, places.css says where it stands.
const svg = d => `<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const FOUR = [
  ['binders', 'Binders', './', 'M4 10.500L12 4l8 6.500V20h-5.500v-5.500h-5V20H4z'],
  ['search', 'Search', '', 'M10.500 17a6.500 6.500 0 1 0 0-13a6.500 6.500 0 0 0 0 13zM15.500 15.500L20.500 20.500'],
  ['add', 'Add cards', 'collection#numbers', 'M12 5v14M5 12h14'],
  ['mine', 'My cards', 'collection', 'M7 5.500h8.500a1.500 1.500 0 0 1 1.500 1.500v12.500H7a1.500 1.500 0 0 1-1.500-1.500V7A1.500 1.500 0 0 1 7 5.500zM9 3h9.500A1.500 1.500 0 0 1 20 4.500V16M8.500 12.500l2 2 3.500-4'],
];
// Which of the four a page belongs to. About and Privacy belong to none.
export const PLACE = { 'index.html': 'binders', 'sets.html': 'binders', 'foils.html': 'binders', 'checklist.html': 'binders', 'sheet.html': 'binders', 'compare.html': 'binders', 'collection.html': 'mine', 'trade.html': 'mine', 'want.html': 'mine', 'case.html': 'mine', 'wall.html': 'mine', 'games.html': 'mine', 'plan.html': 'mine', 'ours.html': 'mine' };
// The way back, at the top left of every page of a computer, on the spot where a binder has its own arrow (look.js): to where someone came from (places.js), or else to the page theirs belongs to. In a binder and while putting one together the bar is small, in the corner.
const goback = (file, at) => /^index/.test(file) ? '' : `<a class="goback" href="${at === 'mine' ? 'collection' : './'}"${file === 'collection.html' ? ' data-shut' : ''} draggable="false">${svg('M20 12H5M11 5.500L4.500 12l6.500 6.500')}<b>Back</b></a>`;
export const bar = (file, at = PLACE[file]) => `${goback(file, at)}<nav class="places${file === 'plan.html' ? ' corner' : ''}" aria-label="Main places"${at ? ` data-at="${at}"` : ''}>${FOUR.map(([k, t, to, d]) => `<${to ? `a href="${to}" draggable="false"` : 'button type="button" aria-haspopup="dialog"'} data-place="${k}"${/binders|mine/.test(k) ? ' aria-keyshortcuts="ArrowUp"' : ''}${k === at ? ' aria-current="page"' : ''}>${svg(d)}<span>${t}</span></${to ? 'a' : 'button'}>`).join('')}</nav>`;
