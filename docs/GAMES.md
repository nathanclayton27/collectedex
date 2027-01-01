# The games

`/games` is the list, and each game has a page of its own. Everything is static: a puzzle for every day is made ahead, and what someone has played stays in their browser. Only the results go to the database, see “Score, time and what's stored”.

## Where things are

| File | What it does |
| --- | --- |
| `web/games/list.js` | The games in their order, with address, name and texts. A game whose script isn't there isn't shown. |
| `web/games.html`, `web/games.js`, `web/games/doors.js` | The list and its moving pictures. Their cards are in `site/games/doors.json`. |
| `web/games/page.html`, `web/games/frame.js` | The page around a game: X, name, "Earlier days", "How it works", result, Share, record. |
| `web/games/record.js` | What's saved: one entry in the browser, `binder-games`. |
| `web/games/score.js` | The score out of 1,000, how fast it has to be, and the number of each game in the database. |
| `web/games/results.js` | Sends results to the database (`supabase/results.sql`). |
| `web/games/<file>.js` and `.css` | The game itself: `cent` is "Not a cent over", `pockets` is "Nine pockets" ([GAMES-POCKETS.md](GAMES-POCKETS.md)), `foils` is "Mixed-up foils", `lights` is "Lights off", `hop` is "From card to card". |
| `site/games/<file>.json` | Its days: `{ "days": [ … ] }`, one entry a day, the first one for November 24, 2026. |
| `build/games.js`, `build/games-*.js` | Puts the days into files of one week each, with the cards they need. |

## Days

Day 0 is Tuesday, November 24, 2026, by the player's own clock. The games came online on December 29, so there were 35 earlier rounds to play from the start. After the last day a game starts over, so the number of days is a multiple of seven and a Sunday stays a Sunday. Add days at the end, before they run out: that changes nothing for the days before.

A game with `before` in `web/games/list.js` has so many more earlier rounds, from before day 0. “Lights Off” has 60, back to September 25, 2026. They are the last 60 puzzles of its file, up to number 469 (`ends`), and come up by themselves from January 7, 2028 on. New ones go between them and the ones before, in whole weeks, and `ends` grows by as many. They're kept as day 10001 (the day before day 0), 10002 and so on, their address ends in `#before-1`, and their results aren't sent to the database, which knows no days before the first.

## A game's script

It exports `how` (HTML for "How it works") and `start(stage, env)`, which gives back `{ stop() }`. `env` has:

- `day`, `today`, `puzzle`, `mine` (ids of the cards someone has), `calm` (less motion)
- `card(id)` for the cards named in the puzzle's `cards`, `await cards(ids)` for others, `picture(card, 'small' | 'large')`, `image(card, size)`, `foil(element, card)`, `backdrop(card)`, `file(name)`
- `kept` and `keep(state, result)`: the game as it stands, so a reload or Back loses nothing. With the last move give the result as well (the same as for `done`): then it counts even if the page is left before `done`
- `done({ points, tries, won, title, text, line, row, into })`: the first result of a day counts. `row` (signs, one or more lines) and `line` (one short line) go into the shared text and never give the answer away. The text starts with the game’s `sign` and the number, ends with the address of that day (`#36`), and is copied at once. A link to a game shows its picture `web/icons/games/<slug>.jpg`, 1200×630
- `say(text)` for a notice, `tell(text)` for screen readers only
- `over(what)` opens a window over the game, with an entry in the browser's history. What's in it comes from the game: `start()` also gives back `over(what)` → `{ name, body }`, and `shut()` for when it closes

## Score, time and what's stored

Every game gives its own points to `done()`. `score.js` turns them into up to 800, and speed adds up to a quarter of that for a round that was won: all of it at 0:00, nothing any more after `slow` seconds. The frame runs the clock. It starts when the cards can be seen, and it stands still while the page is hidden or "How It Works" or the calendar is open.

What's kept is the result and the seconds, never the score. So a rule in `score.js` can change, and everybody's old rounds are worth what the new rule says.

With `"results": true` in `site/cloud.json`, each result goes to the database: the game's number, the day, whether it was played on its own day, points × 100, tries, won, seconds. Once without a name into `game_tally`, unless "Count what gets used" is off or the browser asks not to be tracked. Once more into `game_results` for somebody who's signed in. What couldn't be sent goes the next time a game is open. `game_day(which, what)` gives back how a round went for everybody, for percentiles. A new game needs a rule in `score.js` with a number nobody has had yet, up to 50. The database needs no change for it.

## "Not a cent over" and its prices

Prices change every morning, but a day has to be the same for everyone and stay that way.

1. Which cards a day has is fixed: `site/games/cent.json`, 60 weeks, then the same cards again with the prices of that time.
2. What they cost is settled for a whole week at a time, 12 days before it begins, with the market prices of one day (the weekly ones the build keeps anyway). The amount follows from the prices: a round number that at most five of the cards reach to within half a percent.
3. A settled week is never worked out again. It's in the build's cache (`cent.json`), on the site (`api/cent.json`), and once a month in the project (`site/games/cent-prices.json`). The project counts first.

So when the site has stood still for less than 12 days, nobody notices. After that, days from before come again until it's updated.

New cards for more weeks: `node build/games-cent-plan.js 80 dist`. Weeks that are settled in the project keep their cards.

## "Mixed-up foils"

A beta: `beta` in `web/games/list.js` puts the mark beside its name. The foils of six cards lie on the wrong ones. Three checks. After each one the foils that are right turn green and stay (since December 31, 2026; before that there were four checks that only said how many were right, and games begun then keep their four). It draws with the site's own foil (`web/games/foils-gl.js`): any card's foil on any other card. The puzzles are made ahead by programs outside the project and only hold ids, so names and pictures are always today's.

`site/games/foils.json`, one entry a day:

- `cards`: six ids, `foils`: the foil of each (`key` in `site/foilrooms.json`), all different
- `at`: which card's foil lies on each of them at the start (never its own)
- `sure`: the one that's plain to see, exactly one a day, and `why`: `ball` or `balls` (one large ball, or many small ones, on the only card with today's gray border) or `circle` (a type sign in a circle that only one card has as its type). Never the same kind two days running
- `face`: some scans already show their own foil. There the picture of the same card without foil is taken; 0 for all others

No two foils of a day come from the same family (cosmos and starlight, two ball patterns, …), and on every one of the six cards any two of them differ by at least 16 gray levels when each piece of one is laid on the piece of the other it's most like. The same foil on two cards of its own differs by up to 9.

## "Lights off"

It draws with the site's own foil (`web/games/foils-gl.js`, from the patterns in `web/app/foilfx.js`): a card in the dark of which only the foil shines. The puzzles are made ahead by a program outside the project and only hold ids and numbers, so names and pictures are always today's.

`site/games/lights.json`, one entry a day:


- `cards`: one id. Only cards with an exact outline in `site/masks.json` (W or T), and each outline was looked at twice (as a line on the picture, and half lit) before it got in
- `from`, `r`: where the shine starts and how far it reaches at each of the five tries, in card widths. The first one shows between 50 % of the outline on a Monday and 20 % on a Sunday
- `foil`: for the name at the end

`build/games-light.js` adds the foils with their names and years, and the names to answer with. A new foil or outline can't break a day: `test/games-light.test.js` checks every entry.

## "From card to card"

The first and the last card are given, twelve lie on the table, and four or five of those lead from one to the other. Two neighbors share the artist, the set or the Pokémon. A check uncovers the cards that are laid down and says which links are right. The fourth one ends it.

In a wide window the way goes right for artist and set and down for the Pokémon, and the table is beside it. On a phone the way is two rows of four, the second one from right to left, and all cards are cut off below: that's where artist and set are printed. From mid 2003 to early 2007 the artist stood under the picture, so that spot is blurred until the card has been checked.

`site/games/hop.json`, one entry a day:

- `k`: what each two neighbors share. `a` the artist, `s` the set, `p` the Pokémon, `x` the artist or the set (from Friday on)
- `cards`: fourteen ids, the first and the last card outside, the table between them. `by`, `set` and `p`: artist, set and Pokémon of each. They're kept with the day, so a correction in the catalog can't break it
- `way`: which cards lead there, in order

What makes a day fair is in `faults()` in `build/games-hop-make.js`, and `test/games-hop.test.js` checks every day with it: exactly one way holds, two neighbors share one thing only, and no two cards show the same Pokémon by the same artist. The seven or eight other cards are true dead ends: they fit after the first card or before the last one, and then nothing goes on.

An artist is only asked for if the hand can be recognized: `site/games/hop-artists.json` has a mark for each (3 at a glance, 2 with a good look), what the pictures look like, and the years in which they do. An artist is only believed if a second list of cards says the same.

More days: `node build/games-hop-make.js 350 dist <folder>`, with a copy of [github.com/PokemonTCG/pokemon-tcg-data](https://github.com/PokemonTCG/pokemon-tcg-data) as the folder. The days that are there stay as they are. To make single days again, name them at the end: `3,17`, with `SEED=2` before the command. Then look at them: the program can't see whether two pictures look alike.
