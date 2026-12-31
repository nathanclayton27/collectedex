// The site's pins for Pinterest, as a feed that it reads by itself (Settings → Create Pins in bulk → Auto-publish): pins.xml. It makes a pin of everything new in there within a day.
// site/pins.json: [{ day, to: the page it leads to, pic: its picture in web/icons/pins/, title, text }]. A pin joins the feed the day before and stays: Pinterest takes up to a day, and its address is what tells it from the others.
// Pinterest takes RSS 1 and 2 but not Atom, only links to the site itself, and makes a pin of every picture it finds, so each has one.
const escape = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), DAY = 24 * 3_600_000;

export function pinFeed({ pins, domain, name, now = Date.now(), size = () => 0 }) {
  const until = new Date(+new Date(now) + DAY).toISOString().slice(0, 10), home = `https://${domain}/`;
  const items = pins.filter(p => p.day <= until).sort((a, b) => a.day < b.day ? 1 : -1).map(p => {
    const link = escape(`${home}${p.to}?from=pin`);
    return `<item>
<title>${escape(p.title)}</title>
<link>${link}</link>
<guid isPermaLink="true">${link}</guid>
<description>${escape(p.text)}</description>
<pubDate>${new Date(+new Date(p.day) - DAY).toUTCString()}</pubDate>
<enclosure url="${home}web/icons/pins/${p.pic}" length="${size(p.pic)}" type="image/jpeg"/>
</item>
`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
<title>${escape(name)}</title>
<link>${home}</link>
<description>Checklists and binders for Pokémon cards</description>
<language>en-us</language>
${items.join('')}</channel>
</rss>
`;
}
