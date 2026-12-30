// How wide a title is on a results page: Google writes it in Arial, 20 px, and cuts it off at about 580. Letters that aren't here count as middling ones.
const ARIAL = Object.entries({ 191: "'", 222: 'ijl’‘', 278: ' .,:;/I!f[]t', 333: '()-r“”', 355: '"', 500: 'ckxyzsvJ', 556: '0123456789abdeghnopquLé$?_–', 584: '+=', 611: 'FTZ', 667: 'ABEKPSVXY&', 722: 'CDHNRUw', 778: 'GOQ', 833: 'mM', 944: 'W', 1000: '…—' }).reduce((m, [w, l]) => { for (const c of l) m[c] = w / 1000; return m; }, {});
export const ON_RESULTS = 580, across = t => [...t].reduce((a, c) => a + (ARIAL[c] ?? .6), 0) * 20;
// The title with the site's name behind it, or alone where that would be cut off: a results page shows the site's name anyway.
export const withSite = (title, site) => across(`${title} · ${site}`) > ON_RESULTS ? title : `${title} · ${site}`;
