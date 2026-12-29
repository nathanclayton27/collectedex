// Keeps the want list (want.html) on the device of someone who asked for it there: the page with its files, and the pictures of the cards on the list. Nothing else of the site is kept or changed.
// Any other page still comes from the network. Only when that can't be reached, the want list opens in its place.
// The build writes in which files the page needs, each with its fingerprint (build/offline.js). A new version is taken as a whole or not at all.
const FILES = {{{files}}}, PAGE = 'want-page-{{version}}', PICTURES = 'want-pictures';
const at = file => new URL(file, registration.scope).href, bare = url => url.split('#')[0], KEPT = new Set(Object.keys(FILES).map(at));
const isWant = url => /^want(\.html)?$/.test(url.split(/[?#]/)[0].slice(registration.scope.length));

addEventListener('install', e => e.waitUntil(caches.open(PAGE).then(c => c.addAll(Object.entries(FILES).map(([f, integrity]) => new Request(at(f), { cache: 'reload', integrity })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('want-page-') && name !== PAGE) await caches.delete(name);
  await registration.navigationPreload?.[/Firefox/.test(navigator.userAgent) ? 'disable' : 'enable'](); /* in Firefox a page whose early request fails never gets here, so without internet nothing would open */ await clients.claim();
})()));

const kept = async (name, url) => (await caches.open(name)).match(url, { ignoreVary: true });
const page = async e => { e.waitUntil(Promise.resolve(e.preloadResponse).catch(() => {})); return await kept(PAGE, at('want.html')) ?? fetch(e.request); };
async function elsewhere(e) {
  try { return await e.preloadResponse ?? await fetch(e.request); } catch { return Response.redirect(`${at('want')}#from=${encodeURIComponent(bare(e.request.url).slice(registration.scope.length))}`); }
}
// Only the want list gets the files that were kept: another page may already be a newer version.
async function file(e, name) {
  const who = e.clientId && await clients.get(e.clientId); return who && isWant(who.url) && await kept(name, bare(e.request.url)) || fetch(e.request);
}
addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  if (r.mode === 'navigate') e.respondWith(isWant(r.url) ? page(e) : elsewhere(e));
  else if (KEPT.has(bare(r.url))) e.respondWith(file(e, PAGE));
  else if (r.destination === 'image') e.respondWith(file(e, PICTURES));
});

// The page asks for one picture at a time: { save: address, or: the same picture elsewhere }. The answer says whether it's there now.
async function save({ save, or }) {
  for (const url of [save, or]) if (url) try { const res = await fetch(url, { mode: 'cors', credentials: 'omit' }); if (res.ok) { await (await caches.open(PICTURES)).put(save, res); return true; } } catch {}
  return false;
}
addEventListener('message', e => { if (e.data?.save) e.waitUntil(save(e.data).then(ok => e.ports[0]?.postMessage(ok))); });
