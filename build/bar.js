// The bar with the five places, as every page has it in its HTML ({{{bar}}}, just before the scripts; on the front page right after the loading screen, which it can lie over): real links, there with the first paint. places.js makes it work, places.css says where it stands.
import { LISTS } from '../web/dear.js';
const svg = (d, w = 1.7) => `<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
// Key, name, address and sign. Where they differ: how thick the lines of the sign are, and what it’s called in full.
const FIVE = [
  ['binders', 'Binders', './', 'M4 10.500L12 4l8 6.500V20h-5.500v-5.500h-5V20H4z'],
  ['search', 'Search', '', 'M10.500 17a6.500 6.500 0 1 0 0-13a6.500 6.500 0 0 0 0 13zM15.500 15.500L20.500 20.500'],
  ['add', 'Add', 'collection#numbers', 'M12 5v14M5 12h14', 1.7, 'Add cards'],
  ['games', 'Games', 'games', 'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM8.700 8.700h.01M15.300 8.700h.01M12 12h.01M8.700 15.300h.01M15.300 15.300h.01', 2],
  ['mine', 'Profile', 'collection', 'M12 12.500a4.200 4.200 0 1 0 0-8.400a4.200 4.200 0 0 0 0 8.400zM4.500 20.500c.8-3.600 3.700-5.300 7.500-5.300s6.700 1.700 7.500 5.300'],
];
// Which of the five a page belongs to. About and Privacy belong to none, and a game’s own page has no bar.
export const PLACE = { 'index.html': 'binders', 'sets.html': 'binders', 'trainers.html': 'binders', 'artists.html': 'binders', 'by.html': 'binders', 'symbols.html': 'binders', 'kinds.html': 'binders', 'most-cards.html': 'binders', ...Object.fromEntries(LISTS.map(l => [`${l.page}.html`, 'binders'])), 'foils.html': 'binders', 'checklist.html': 'binders', 'face.html': 'binders', 'sheet.html': 'binders', 'collection.html': 'mine', 'trade.html': 'mine', 'want.html': 'mine', 'case.html': 'mine', 'wall.html': 'mine', 'games.html': 'games', 'plan.html': 'mine', 'ours.html': 'mine' };
// The way back, at the top left of every page of a computer, on the spot where a binder has its own arrow (look.js): to where someone came from, or else to the page theirs belongs to. In a binder and while putting one together the bar is small, in the corner.
// The arrow leads back to where someone came from on this site, or else to its address. Right behind it in the HTML, so it's right before any other script has loaded.
const BACK = "<script>document.querySelector('.goback').addEventListener('click',function(e){if(e.ctrlKey||e.metaKey||e.shiftKey||history.length<2||document.referrer.indexOf(location.origin+'/')!==0)return;e.preventDefault();history.back()})</script>";
const goback = (file, at) => /^index/.test(file) ? '' : `<a class="goback" href="${at === 'mine' ? 'collection' : './'}"${file === 'collection.html' ? ' data-shut' : ''} draggable="false">${svg('M20 12H5M11 5.500L4.500 12l6.500 6.500')}<b>Back</b></a>${file === 'collection.html' ? '' : BACK}`;
export const bar = (file, at = PLACE[file]) => `${goback(file, at)}<nav class="places${file === 'plan.html' ? ' corner' : ''}" aria-label="Main places"${at ? ` data-at="${at}"` : ''}>${FIVE.map(([k, t, to, d, w, full]) => `<${to ? `a href="${to}" draggable="false"` : 'button type="button" aria-haspopup="dialog"'} data-place="${k}"${full ? ` aria-label="${full}"` : ''}${/binders|mine/.test(k) ? ' aria-keyshortcuts="ArrowUp"' : ''}${k === at ? ' aria-current="page"' : ''}>${svg(d, w)}${k === 'mine' ? '<i class="me-s" aria-hidden="true"></i>' : ''}<span>${t}</span></${to ? 'a' : 'button'}>`).join('')}</nav>`;
