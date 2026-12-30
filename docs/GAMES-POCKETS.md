# Nine pockets

A page of nine pockets with a rule for every row and every column. How the games work in general is in [GAMES.md](GAMES.md).

## Where things are

| File | What it does |
| --- | --- |
| `web/games/pockets.js`, `pockets.css` | The screen. |
| `web/games/pockets-rules.js` | Every rule: its words, what fits, why something doesn't, the points. The build uses the same file. |
| `web/games/pockets-state.js` | What's saved of a page, the signs to share, the search. |
| `site/games/pockets.json` | The pages, one a day: level, par, three rules for the rows, three for the columns, an example for each. No answers, so a new set only adds some. |
| `site/games/pockets-moves.json` | The attacks of every card and what they do. |
| `build/games-pockets.js` | Makes `cards.json` and `moves.json` with every build: all cards with what the rules ask for. |
| `build/games-pockets-moves.js` | Makes `site/games/pockets-moves.json` from the open card list. By hand, after a few new sets. |
| `build/games-pockets-make.js` | Makes pages and checks them. By hand. |
| `build/games-pockets-examples.js` | Finds the examples: what a rule looks like on a card that isn't an answer. |
| `build/games-pockets-play.js` | Three made-up players who show how hard a page is. |
| `test/games-pockets.test.js` | Every rule on cards that were looked up by hand, and the pages of all days. |

## What a card has to be

A rule says yes, no, or that our data doesn't know: no artist, no attacks, no small text. A card nobody can check isn't used up. Before a rule is changed, look for the gaps: about 900 cards have no artist, 560 Pokémon have no attacks yet, and 2,800 no small text although they might have one.

Attacks come from [pokemon-tcg-data](https://github.com/PokemonTCG/pokemon-tcg-data). Cards of a new set can't be checked for attacks until they're added:

```
node build/games-pockets-moves.js <folder of the list> <folder of a build>
```

## The examples

A tap on a rule shows what it means and a card it's true for, three for a column about three cards. None of them can be put in on that page. If one could be, it's taken out of the page (`out`). They're kept with the pages by the number of the card. A build looks for others where one doesn't fit any more or is missing, so new pages get theirs by themselves. After that:

```
node build/games-pockets-make.js <folder of a build> examples
node build/games-pockets-make.js <folder of a build> check
```

## What makes a page good

`faults()` in `build/games-pockets-make.js` checks all of this.

- Six rules about six different things: who drew it, an attack, a kind of card, a family, a time, a foil. Not more than one is only a number.
- No two rules say nearly the same. If more than 40% of the smaller one lies in the other, they can't be on one page. Neither can two with the same word in them, like a text with “sleep” and an attack that puts someone to sleep.
- At least one crossing surprises: the two meet at most 60% as often as they would by chance.
- Every pocket has several answers and not hundreds (table), from at least five sets and five Pokémon, and one of them is among the best known cards there are.
- The page can be filled with nine different sets and nine different Pokémon, and there's something left for the last card.
- Three made-up players try it 12 times each. The one who has collected since 2016 fills as many pockets as the table says. What they get is the par.
- A pocket comes back once at most, after 30 days or more, and a rule after 6. No two pages share more than three rules.

There are 210 pages, 30 weeks. After the last one it starts over with the first.

| Day | Level | Cards in a pocket | Best known one is among the first | Filled by someone who collects since 2016 |
| --- | --- | --- | --- | --- |
| Monday | Easy | 10 to 120 | 10% | 7.5 to 9 |
| Tuesday, Wednesday | Fair | 8 to 100 | 13% | 6.6 to 8.2 |
| Thursday, Friday | Tricky | 7 to 80 | 15% | 5.6 to 7.3 |
| Saturday | Hard | 5 to 65 | 20% | 4.2 to 6.3 |
| Sunday | Very hard | 4 to 55 | 28% | 2.7 to 5.2 |

Columns about three cards together ("All three by one artist") have up to 170 cards in an empty pocket. The first card there narrows it down.

## New pages

```
npm run build
nice -n 19 node build/games-pockets-make.js dist 30 pages         30 weeks, the pages it tries are kept in the folder "pages"
node build/games-pockets-make.js dist check                       looks through the pages there are, with today's cards
```

It can be stopped and started again, and several can run side by side for different levels (`… dist 30 pages 1,2` and `… dist 30 pages 3`, then `… dist 30 pages 0` to put them together). The seven days of a week always have the same levels, so there are only whole weeks.

A page you don't like: its line from `… dist show`, without the day, level and par in front, goes into `pages/thrown.txt`, then put them together again. That gives other pages on other days, too. `pages/first.txt` keeps the days that should stay: line 1 is day 1, an empty line can be any page.

Once the game is out, the pages of the days that were stay where they are: whoever played a day would find another page there. For more weeks at the end, put the lines of all days into `pages/first.txt` and ask for more weeks than there are (`… dist 40 pages`). The days in `first.txt` don't change, even if the pages they were chosen from are gone.

Run `check` after changing a rule. New sets make pockets bigger, never smaller, except for "10 cards or fewer" and the like.
