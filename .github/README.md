# CollecteDex

**[collectedex.com](https://collectedex.com)**

Every English Pokémon card on binder pages you can flip through: one binder for each Pokémon and its family, set, trainer, artist, kind of card and collection, with TCGplayer prices from [tcgcsv.com](https://tcgcsv.com). A static site without a server: GitHub Actions rebuilds it once a day and publishes it on GitHub Pages.

Needs Node 22 or newer and nothing else. No packages, no bundler.

    npm run build        # builds dist/ with today's prices (a few minutes the first time)
    npm run preview      # serves dist/ on http://localhost:8090
    npm test             # everything that can be checked without a browser

**Filling things in:** `site/settings.json` has the name, the address (your domain), the repository for reports ("owner/name"), an email, the GoatCounter code and the partner numbers for TCGplayer and eBay. Nothing shows for what's empty.

**New sets, corrections and what to do when something breaks:** see [docs/UPDATES.md](../docs/UPDATES.md).

## Where things are

- `build/`: fetches prices, products, pictures and card facts, and writes `dist/`. `catalog.js` turns TCGplayer's products into cards with their versions, `tags.js` says what kind of card each one is, `shelves.js` and `collections.js` make the binders, `joined.js` the pictures that go on over several cards, `doors.js` a small page for each card of $10 or more, so a link to it shows the card in a message.
- `site/`: what no source says. Settings, the lists on the front page (`popular.json`), corrections for pictures, dates, forms and foils, lists for the collections, other words people search for (`words.json`), and artist, flavor text and so on for every card (`facts/`).
- `web/`: what the browser gets. The app is in `web/app/`: `main.js` starts it, `data.js` knows the binders, `engine.js` has pages, list, search and addresses, `look.js` the front page and the animations, `glass.js` the 3D pages, `foilfx.js` the foil patterns. Around it: `collection.html` (what someone has, settings, copies), `compare.html`, `about.html` and the games (`games.html`, `web/games/`, described in [docs/GAMES.md](../docs/GAMES.md)).
- `test/`: card titles, prices, tags, binders, search, foils, sharing.

## Addresses

`/pokemon/charizard`, `/pokemon/charizard?line=1&kind=gold`, `/set/delta-reign`, `/trainer/misty`, `/artist/mitsuhiro-arita`, `/kind/gold-star`, `/kind/illustration-rare/paldea-evolved` (one kind of card in one set, `build/pairs.js` says which have a page), `/theme/e-reader-series`, and `/?n=bill` for every print of one card title. The older form (`?p=charizard`, `?set=…`) still works. `/games` has the games, `/games/not-a-cent-over` is one of them. `?mine=all` is someone's own collection, `#cards=…` a shared one (behind `#`, so no server sees the cards; it opens on `/visit`, and with `&binder=1` as a binder). `/checklist/delta-reign` is that set's checklist to print (`build/checklists.js`), `/checklist` lists them all. `/face/gengar` is one Pokémon's face through all its cards (`build/face.js`), `/face` lists who has one.

## What's stored about visitors

Without an account nothing: the cards someone marks, their pins and settings are in their own browser (`localStorage`, keys starting with `binder-`). Whoever signs in has them in the site's database as well (`web/privacy.html` says what and for how long).

## Sources

Prices and card data come from TCGplayer through tcgcsv.com. Pictures aren't copied: they load from [TCGdex](https://tcgdex.dev), [pokemontcg.io](https://pokemontcg.io) and [Scrydex](https://scrydex.com), and a card none of them has shows as text. Not affiliated with Nintendo, The Pokémon Company or TCGplayer.

## License

Copyright (C) 2026 nathanclayton27. The code is free software under the [GNU Affero General Public License, version 3](../LICENSE), without any warranty. Whoever runs a changed version of it as a website has to offer its visitors the full source under the same license.

Not included: the name CollecteDex and its logo, and the card pictures and Pokémon names, which belong to their owners. Libraries and fonts by others keep their own licenses, see [THIRD-PARTY.txt](../THIRD-PARTY.txt).
