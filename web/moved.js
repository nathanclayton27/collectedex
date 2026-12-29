// Printings the site once showed that were never made (site/not-printed.json), and the card's real one. A mark on the old one counts for the new one, from the moment a list is read (pages.js).
// Cards that were on the site before anyone knew their printing, and their id since then. The build writes them in: { '714878': '714878-h' } (build/addresses.js)
const NAMED = {};
// Sets that TCGplayer renamed, by their address: { 'old-name': 'new-name' }. The build writes them in, too.
const SETS = {};
export const MOVED = new Map(Object.entries({
  // n → h
  '83757-n': '83757-h', '83769-n': '83769-h', '83955-n': '83955-h', '84065-n': '84065-h', '84084-n': '84084-h', '84211-n': '84211-h', '84334-n': '84334-h', '84350-n': '84350-h', '84463-n': '84463-h', '84577-n': '84577-h', '84615-n': '84615-h', '84633-n': '84633-h', '84657-n': '84657-h', '84658-n': '84658-h', '84678-n': '84678-h', '84766-n': '84766-h', '84789-n': '84789-h', '84831-n': '84831-h', '85025-n': '85025-h', '85165-n': '85165-h', '85371-n': '85371-h', '85385-n': '85385-h', '85439-n': '85439-h', '85459-n': '85459-h', '85465-n': '85465-h', '85633-n': '85633-h', '85875-n': '85875-h', '85880-n': '85880-h', '85922-n': '85922-h', '85991-n': '85991-h', '86018-n': '86018-h', '86327-n': '86327-h', '86365-n': '86365-h', '86421-n': '86421-h', '86445-n': '86445-h', '86547-n': '86547-h', '86762-n': '86762-h', '86781-n': '86781-h', '86897-n': '86897-h', '87156-n': '87156-h', '87226-n': '87226-h', '87337-n': '87337-h', '87351-n': '87351-h', '87445-n': '87445-h', '87453-n': '87453-h', '87598-n': '87598-h', '87599-n': '87599-h', '87696-n': '87696-h', '87707-n': '87707-h', '87785-n': '87785-h', '88031-n': '88031-h', '88117-n': '88117-h', '88276-n': '88276-h', '88419-n': '88419-h', '88507-n': '88507-h', '88526-n': '88526-h', '88581-n': '88581-h', '88660-n': '88660-h', '88680-n': '88680-h', '88785-n': '88785-h', '88787-n': '88787-h', '88789-n': '88789-h', '88797-n': '88797-h', '89118-n': '89118-h', '89289-n': '89289-h', '89304-n': '89304-h', '89388-n': '89388-h', '89761-n': '89761-h', '90362-n': '90362-h', '90507-n': '90507-h', '90525-n': '90525-h',
  // r → n
  '85442-r': '85442-n', '85879-r': '85879-n', '86768-r': '86768-n',
  // h → n
  '87281-h': '87281-n',
  ...NAMED,
}));
export const nowOf = ids => ids.map(id => MOVED.get(id) ?? id);
// What a browser has kept about binders (pins, the last one, what was found), as text, with the sets' addresses of today. A binder that's in the list twice then stays once.
export function renamed(text, sets = SETS) {
  if (!text || !Object.keys(sets).length) return text;
  const now = text.replace(/"set=([\w-]+)(?=["&])/g, (all, s) => Object.hasOwn(sets, s) ? `"set=${sets[s]}` : all).replace(/"set":"([\w-]+)"/g, (all, s) => Object.hasOwn(sets, s) ? `"set":"${sets[s]}"` : all); if (now === text) return text;
  try { const l = JSON.parse(now); return Array.isArray(l) ? JSON.stringify([...new Map(l.map(x => [JSON.stringify([x?.key, x?.kind, x?.set, x?.no, x?.id]), x])).values()]) : now; } catch { return text; }
}
export const keyNow = key => JSON.parse(renamed(JSON.stringify(key)));
