# How the site keeps itself up to date

Short version: you don't have to do anything. If the site ever needs you, GitHub mails you an issue. No mail means all is well.

## What happens by itself

The prices are updated every day around 20:05 UTC. GitHub is asked at 14:37, 17:11 and 21:23 UTC to build the site and publish it; it starts such runs 4 to 8 hours late (December 2026), and one that finds no new prices stops after a few seconds. If that doesn't work, it tries again at 01:41 and at 08:17. If the first two failed, the last one starts from nothing, in case the saved data is what's broken. Days like that show as green runs that published nothing; only a push or a run by hand turns red.

**A new set** goes through this:

1. TCGplayer lists its first cards, often weeks before it comes out. That day it has a page with its name, code, series, date, cards and prices. While only boxes and packs are listed, it isn't shown.
2. Each card gets the first scan that exists: from TCGdex, from the open Pokémon TCG list on GitHub, or from Scrydex. Cards without one show as text and are looked for again every day. TCGdex's own scan takes over once it's there.
3. The logo comes from the same places. Artist and card texts follow from TCGdex, up to 300 cards a day.
4. On most holos the Pokémon isn't foil, only what's around it. The build finds its outline in the scan, up to 40 cards a day, and leaves out what looks wrong. Those cards shine all over.
5. When the set is out and most of its cards have a picture, it becomes the newest set on the front page.

The same goes for a new series of sets, new promos, sets sold inside another set, collections of stamped cards, new Pokémon (from PokéAPI, with the starters and the Pokédex of a new region), new regional forms, and a new rarity, which gets a page of its own.

When TCGdex is slow, a visitor's browser takes the same scan from Scrydex. For a new set the build checks up to 40 cards a day until every card is covered (`site/twins.json`).

To recognize cards held up to the camera, the build looks at the picture of every new card once and turns it into 64 numbers (`site/scan/prints.txt`): up to 400 pictures a day, the newest cards first. Without a picture a card can't be recognized yet.

When there are pages the site didn't have before, Bing hears of them right after the upload, through [IndexNow](https://www.indexnow.org) (`build/newpages.js`). DuckDuckGo and a few others get them from there. Only the addresses are sent. The key in `site/settings.json` is no secret; without one nothing is sent.

[Pinterest](https://help.pinterest.com/en/business/article/auto-publish-pins-from-your-rss-feed) reads `pins.xml` and makes a pin of everything new in it. The pins are in `site/pins.json`, their pictures (1000 × 1500) in `web/icons/pins/`; each joins the feed the day before its `day` (`build/pins.js`).

**When a source fails**, the site uses what it had:

| What | If it's away or sends nonsense |
| --- | --- |
| tcgcsv.com (cards and prices) | Older prices and card lists stay. The pages say what day the prices are from. Issue after 3 days. |
| TCGdex (scans, texts) | The older list stays; new cards wait. Issue after 7 days. |
| A picture site | After 3 days its pictures are replaced where another site has the same one (`site/spare.json`). It's used again once it's back. Issue. |
| Open card list, PokéAPI | Nothing happens; new cards wait a little longer. |

Before publishing, the build counts cards, sets, pictures and prices. If there are clearly fewer than on the last good day, it publishes nothing and yesterday's site stays up.

**The issue** opens when the site has stood still for a day and a half, or a source has been silent for days. It says what's wrong and closes itself.

**Every day** today's prices also join those of the last month, and once a week (on Thursday, or the first good build after it) all the past ones, for the lines in a card's details and on Profile. See “Past prices”.

**Once a month** the build saves what it has learned to the project (a commit named "Learned this month"). GitHub switches off the timer of a public project in which nothing happens for 60 days, and this keeps the project going.

## What needs a person

Rare, and nothing breaks if you wait:

- **"Not published, because it would be worse…"** and the numbers are right, because TCGplayer really removed something: after a week it's published by itself. To have it at once: Actions → site → Run workflow → tick *Publish even if there is less than yesterday*.
- **The issue stays open for more than a week**: a source has probably changed its format. The error in the issue names the source. Prices and card lists are read in `build/prices.js` and `build/sources.js`, card texts in `build/facts.js`, new sets in `build/newsets.js`.
- **tcgcsv.com is gone for good**: it's the only source of prices. The site stays up with the last ones. The replacements to look at are TCGdex, which has TCGplayer prices per card, and a paid service such as JustTCG.
- **A run shows a warning that an action is out of date**: raise its number in `.github/workflows/site.yml`. It keeps working for months after the first warning.
- **The timer was switched off anyway**: Actions → site → Enable workflow.
- What no source says and only a look at the card tells: which cards are gold, where an unusual card is foil, pictures that show another printing, which pictures connect (`joined.json`), and the smaller themes in `collections.json`, such as cats or new trios of legendary Pokémon.

## Adding or correcting something

All of it is in `site/`. The number in a card's TCGplayer address is its product number: `tcgplayer.com/product/726510` → `726510`. Change the file on GitHub (the pencil), commit, and the site is rebuilt within minutes.

| To change | File | How |
| --- | --- | --- |
| A picture | `pictures.json`, under `products` | `"726510": "https://images.scrydex.com/pokemon/me6-3/small"`. Only from assets.tcgdex.net, images.pokemontcg.io or images.scrydex.com. Open the address first: Scrydex shows a card back for what it doesn't have. `""` means no picture on purpose. |
| The picture of one printing | `printings.json` | The same, with the printing behind the number: `"726510-r"` (n normal, h holo, r reverse holo, 1 and 1h 1st Edition, u and uh Unlimited) |
| A note under a picture | `likeness.json` | `"84682": "Picture: the XY printing"` |
| A card's date | `dates.json`, under `cards` | `"127434": 201611` |
| A set's date | `dates.json`, under `sets` | TCGplayer's number for the set: `"1441": 200008` |
| Promo dates of a series | `dates.json`, under `promos` | `[number, month]` of promos you're sure of; the ones in between are worked out |
| Gold, rainbow, full art, shiny, metal | `finish.json` | Add the product number to the list |
| A special version has cosmos foil, but its name doesn't say so | `finish.json`, under `cosmos` | Add the product number. It gets the foil, and “Cosmos holo” in its name. Holos given away since March 2024 have it by themselves (`given-away` in `web/app/foilkinds.js`) |
| A drawn stamp is wrong, or isn't on the card | `stamps.json` | `"274412-h": "logo,r,.97,.478,.32,swsh%2Fswsh10"`: the drawing (`web/stampart.js`), the side, that edge, the lower edge and the width as parts of the card, then words. `""` means none |
| Rarity, kind or type | `finish.json`, under `rarities`, `kinds`, `types` | Add the product number to the right word |
| Where a card is foil | `foil.json` | `"85739": "full"`, or `window`, `frame`, `reverse`, `inner`, `h` (holo), `n` (no foil). The top of `web/foil.js` explains the rest. |
| The foil spares the wrong part of a picture | `masks.json` | `"726510": ""` instead of what's there. The picture shines all over then. |
| A card's name or number | `build/catalog.js` | `NAMES`, `TITLES` and `NUMBERS` at the top |
| Artist, texts, HP | `facts/<set>.json` | One line per card |
| A scan whose copy at Scrydex shows something else | `twins.json`, under `not` | The folder and number from TCGdex's address: `"en/me/me06":"012"` |
| The color of a set’s little bar on “Every set by year” | `years.json`, under `logos` | `"hidden-legends": "red"`, or `gold`, `green`, `blue`, `pink`, `gray`. New sets get theirs from their logo by themselves (`build/years.js`) |
| A new card in a Pokémon’s face (`/face/pikachu`), or a face for another Pokémon | `eyes.json` | `"106521": [363, 282, 449, 287]`: the left eye, then the right one, as one sees them, in thousandths of the card’s width and height. `0`: can’t be used (one eye, from behind, two of them). Another product number: the same picture. A Pokémon drawn from the side (`"pins": "eye-snout"`) has eye and snout there. Cards that would turn by more than 60° or whose face is very small stay out by themselves. From 15 cards on a Pokémon has a page. The build’s log names cards that aren’t in there yet |
| The first lists on the front page | `popular.json` | `set=newest` is always the newest set |

If a file isn't valid afterwards, the build fails, you get a mail, and the site stays as it was.

## Foils

Every kind of foil has a name, like `reverse-sv` or `gold`. Three files belong together:

| File | What's in it |
| --- | --- |
| `web/app/foilkinds.js` | Which cards have it: one row per kind, from the top, and the first row that fits a card counts. It names the pattern. |
| `site/foils.json` | What the real foil looks like, where on the card it is, how we know (`photo`, `scan`, `label`, `text` or `none`) and the sources |
| `web/app/foilart.js` | How each pattern is drawn |

Where on a card the foil is follows from set, rarity and printing (`web/foil.js`). Single cards that differ are in `site/foil.json`, and the outlines of Pokémon that aren't foil in `site/masks.json` (`"726510": ""` takes one away, `"726510": "=86905"` uses another card's).

**When a new set comes out** its cards get the foil of the newest cards before it, which is nearly always right. If they have a rarity nobody has described yet, the site opens an issue. Then:

1. Look at two or three real cards, or photos of them in tilted light. Scans don't show how a foil shines.
2. If it's like a kind there is: add its rarity to that row in `foilkinds.js`, or leave it if it's right already.
3. If it's new: a row in `foilkinds.js`, an entry in `foils.json`, and if no pattern fits, one in `foilart.js`.
4. Add the rarity to `rarities` in `foils.json`. The issue closes with the next build.
5. `npm test` checks that the files agree and that real cards of every other kind still have the foil they had (`test/foils.sample.json`).

### The foil room (/foils)

`site/foilrooms.json` has one line per foil that's shown there: its name, one sentence on what to look for, a card to show it on, the kinds of `foils.json` it covers and its sources. The page, the binder of each foil (`?foil=cosmos`), the foil's name on an opened card and the sentences for “Which one is yours?” all come from it.

- A foil needs two sources from different places and a photo or scan (`foils.json`). Without them the build leaves it out and says so, and `test/foilrooms.test.js` fails.
- `card` is the id of a card whose photo was compared with our drawing. `y` and `x` say where to look at it closely.
- `by: "name"` or `by: "text"` on a kind: its cards have it by the name of the version, or because somebody describes it. `by: "box"`: somebody describes another card from the same box or prerelease. Without it: photos or scans of the same kind of card. The page counts them apart.
- Cards of a kind whose foil nobody has shown go under `not`. They are drawn, but have no name and aren't counted.
- **What may stand in a room.** Cards from packs go by set and rarity. Promos, prereleases, stamped cards and cards from boxes don't follow the foil of their set, not even its reverse holo: in the same month some have the set's foil, some cosmos and some a smooth one. Such a version is only named when one of these is true: its own name says the foil (“Cosmos Holo”), somebody named or showed that very card, somebody described the whole product, or it came in the same box, blister or prerelease (four cards at most) as a card somebody named or showed.
- League, championship and professor cards, Play! Pokémon stamps, Prize Packs and prereleases have hundreds of cards, so one photo doesn't speak for the rest. In `foilrooms.json` a part of a kind is limited with `set`, `version`, `rarity`, `number`, `name`, `tag`, `from` and `before`, `among` for card numbers by set, or `not` for the reverse. Prize Packs from the third on are described on Bulbapedia, except the sixth: cosmos, and cards that are foil all over (ex, V, VMAX, VSTAR, Radiant, ACE SPEC) keep the foil of their set. Which cards are in which one is in the official card lists, linked at elitefourum.com/t/38603. For a new Prize Pack, look there and add its numbers to the parts with `"version": "^Play! Pok"`.
- What isn't named is still drawn the way its set looks, or with the kind `unproven`: bands of light without a pattern. It has no name on the opened card, no room, and “Which one is yours?” doesn't ask by it. A photo of one card in tilted light is enough to add it: a row in `foilkinds.js` or a part in `foilrooms.json`, and the photo as a source in `foils.json`.
- A new set gets into the rooms by itself, with the kind of its cards. A new kind needs a line there, or it isn't shown.
- `tells` has a sentence for every pattern of `foilkinds.js`; the test says when one is missing.

## Which one is yours?

The questions on an opened card (“Is there a stamp on it?”, “Where does it shine?”) are worked out with every build for every card with three versions or more (`build/finder.js`), from the version’s name, its drawn stamp and its foil. The build walks every way through them, and checks that every answer is false for all versions it isn’t given to. A card with a version nobody can be certain about gets no button; the log says how many have one, and names those that don’t fit together (“two answers”: the shop’s name for a version says less than what’s on the card, see `TITLES` in `build/catalog.js`). `site/finder.json` holds what somebody has looked at:

| Entry | What it is |
| --- | --- |
| `until` | The last month whose cards somebody has held or seen in photos. Newer sets are only asked about stamps and whether they shine at all. Look at a holo and a reverse holo of the new set, then raise it: `202703` |
| `code` | Sets of which a photo of a reverse holo shows the small box with the set’s letters black on white (plain cards and holos: white on black). It’s asked about in these alone: “Black letters on white” is a reverse holo, in any light. Look at one reverse holo of a new set, then add the set’s name. The pictures show it on every reverse holo since Scarlet & Violet (`web/smallprint.js`) |
| `pairs` | Two patterns that may be asked about in one question, because somebody has seen them next to each other, and where. In alphabetical order: `"cosmos\|tiles"` |
| `plain`, `foil` | A kind of version with no stamp (`plain`), or whose foil our table has right (`foil`), and how we know |
| `out` | A card that shouldn’t have the button: `"1367-62-85776": "why"` |
| `same` | Versions that look the same, and the sentence that says how they differ |
| `missing` | Versions that exist and that TCGplayer’s list doesn’t have, under the id of the version whose scan can stand for them: `{ "name": "Europe Championships · Staff", "from": "https://…" }`. With `say` and `keys` for what one reads on it if we can’t draw it, or `other: true` for a stamp nobody has shown us. They get the answer that’s true for them, and it ends on “This site doesn’t have yours yet.” Once the catalog has one it’s left out, and the log says that the entry can go |
| `base` | Base Set’s prints, by their name here: shadow beside the picture (`shadow`, Pokémon only), red cheeks (`red`), and the year right before “Nintendo” in the small print (`year`, for Trainers and Energy cards, which never had a shadow: “©1995, 96, 98 Nintendo” on Unlimited ones, “©1995, 96, 98, 99 Nintendo” on Shadowless and 1st Edition ones, read on the scans of all 33) |
| `notes` | A sentence at the end, for versions that only shops list |
| `prize` | Prize Pack cards for which TCGplayer’s “Holofoil” or “Normal” isn’t what Pokémon’s own lists say |
| `maybe` | Stamps that may be on a version, too, as far as anybody has shown |

TCGplayer’s printings come and go with its list of prices, and an id’s ending with them (718145, 718145-n). An entry stays with its version then; the log names entries whose version isn’t in the catalog (“speaks of versions that aren’t in the catalog today”).

The words for each pattern are those of the foil room (`site/foilrooms.json`). `test/finder.test.js` checks 80 real cards. Where a stamp is looked for depends on what a card is (its tags `trainer`, `basic-energy`, `special-energy`), never on its name: a Booster Energy Capsule is a Trainer. The finder’s pictures show the foil stronger than the binders do (`loudOf` in `web/finder-foil.js`), so that one can see in a small picture where it is. On a whole card the light lies where it's foil (`litAt` in `web/finderplan.js`): a plain mirror without light on it looks like a card that isn't foil.

## Games

Every game has its days made ahead. Three of them start over after their last day; “Not a cent over” goes on with new prices. How to add days, and how a day gets its prices, is in [GAMES.md](GAMES.md).

## Past prices

A market price for every printing: one for every day of the last month, and one a week for the time before that.

In a card's details and on Profile the choices of time (1W, 1M, 3M, 6M, 1Y, All) come up one by one, each as soon as there are prices from that far back.

The weekly ones are in `site/prices/`, compressed text; `zcat site/prices/2026.txt.gz | head` shows how it's written.

- `2024.txt.gz`, `2025.txt.gz`…: the years before this was built, made once from tcgcsv.com's archive.
- `2027-01.txt.gz`…: one small file a month (about 0.3 MB), added by the monthly commit. No file is ever changed afterwards.
- Weeks that aren't in a file yet are in the cache, and at `api/weeks.txt` on the site, so a build that has lost its cache gets them back.
- The single days of the last month are never in a file here, only in the cache and at `api/days.txt`.

A missing week or a file that can't be read leaves a gap. The site is published all the same, and an issue says which file it is.

**Fetching the past, once:** done on December 29, 2026. The workflow *past* did it by itself, ten days at a time, 90 seconds between two downloads, and is only started by hand now. It starts with the newest and goes back: the last 8 days, then a day of each week until February 2024, and at the end the other days of the last month. After every run it starts a build of the site, which shows what's there so far. tcgcsv.com turns away whoever is faster (HTTP 429). When that happens the run ends without a failure and the next one goes on where it was; only after three runs in a row that got nothing it fails, and then somebody should look. With all of them there it makes the commit “Prices of the past”, and the next build of the site shows them. What it has before that commit is no longer shown: the step for it in site.yml is gone, too.

By hand: Actions → past → Run workflow. *most* is how many archives to fetch, *commit* whether to add the files when everything is there.

tcgcsv.com gives its archive away and asks that no file is fetched twice. So don't delete the workflow's cache between runs: it has everything fetched so far, and a run that broke off goes on from there. Once the years are in the project, the workflow does nothing but say so.

## Running a build by hand

On GitHub: Actions → site → Run workflow.

On a computer with Node 22 or newer, in the project's folder:

    npm test            # must pass
    npm run build       # writes dist/; about 10 minutes the first time, two after that
    npm run preview     # http://localhost:8090

`cache/` holds what has been fetched. It can be deleted at any time; the next build fetches everything again (about 450 requests to tcgcsv.com and 2,700 quick looks at pictures).

## Setting it up once

1. Settings → Pages → Source: **GitHub Actions**. Without it the first job fails.
2. Settings → General → Features: **Issues** has to be on, since that's how the site calls for help.
3. A domain: put it into `site/settings.json` under `address` *before* people use the site. The cards someone marks are stored per address, so a later move starts everyone with an empty collection.
4. The domain, in GitHub's order: your profile picture → Settings → Pages → *Add a domain* (a TXT record proves it's yours), then the project's Settings → Pages → *Custom domain*, and only then the A, AAAA and CNAME records at the domain shop. **Enforce HTTPS** as soon as GitHub offers it, which can take up to 24 hours. Then run the workflow once more, so the page for wrong addresses knows the domain too. Share the site after that: what people mark on http is gone on https.
5. The first good run also makes a commit named "Learned this month". If `main` is protected, allow GitHub Actions to push to it.
