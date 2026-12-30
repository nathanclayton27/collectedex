# The games

`/games` is the list, and each game has a page of its own. Everything is static: a puzzle for every day is made ahead, and what someone has played stays in their browser.

## Where things are

| File | What it does |
| --- | --- |
| `web/games/list.js` | The games in their order, with address, name and texts. A game whose script isn't there isn't shown. |
| `web/games.html`, `web/games.js`, `web/games/doors.js` | The list and its moving pictures. Their cards are in `site/games/doors.json`. |
| `web/games/page.html`, `web/games/frame.js` | The page around a game: X, name, "Earlier days", "How it works", result, Share, record. |
| `web/games/record.js` | What's saved: one entry in the browser, `binder-games`. |
| `web/games/<file>.js` and `.css` | The game itself: `cent` is "Not a cent over". |
| `site/games/<file>.json` | Its days: `{ "days": [ … ] }`, one entry a day, the first one for December 29, 2026. |
| `build/games.js`, `build/games-*.js` | Puts the days into files of one week each, with the cards they need. |

## Days

Day 0 is Tuesday, December 29, 2026, by the player's own clock. After the last day a game starts over, so the number of days is a multiple of seven and a Sunday stays a Sunday. Add days at the end, before they run out: that changes nothing for the days before.

## A game's script

It exports `how` (HTML for "How it works"), `score(points)` (how the best result reads) and `start(stage, env)`, which gives back `{ stop() }`. `env` has:

- `day`, `today`, `puzzle`, `mine` (ids of the cards someone has), `calm` (less motion)
- `card(id)` for the cards named in the puzzle's `cards`, `await cards(ids)` for others, `picture(card, 'small' | 'large')`, `image(card, size)`, `foil(element, card)`, `backdrop(card)`, `file(name)`
- `kept` and `keep(state, result)`: the game as it stands, so a reload or Back loses nothing. With the last move give the result as well (the same as for `done`): then it counts even if the page is left before `done`
- `done({ points, tries, won, title, text, line, row, into })`: the first result of a day counts. `line` and `row` go into the shared text and never give the answer away
- `say(text)` for a notice, `tell(text)` for screen readers only

## "Not a cent over" and its prices

Prices change every morning, but a day has to be the same for everyone and stay that way.

1. Which cards a day has is fixed: `site/games/cent.json`, 60 weeks, then the same cards again with the prices of that time.
2. What they cost is settled for a whole week at a time, 12 days before it begins, with the market prices of one day (the weekly ones the build keeps anyway). The amount follows from the prices: a round number that at most five of the cards reach to within half a percent.
3. A settled week is never worked out again. It's in the build's cache (`cent.json`), on the site (`api/cent.json`), and once a month in the project (`site/games/cent-prices.json`). The project counts first.

So when the site has stood still for less than 12 days, nobody notices. After that, days from before come again until it's updated.

New cards for more weeks: `node build/games-cent-plan.js 80 dist`. Weeks that are settled in the project keep their cards.
