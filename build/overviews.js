// The pages with lists, all together: Trainers, artists (and what else is in lists.js), from the build's own lists.
import fs from 'node:fs';
import { others } from './lists.js';
import { artistsPage } from './artists.js';
import { kindsPage } from './kinds.js';
import { wallList, wallsOf } from './by.js';
import { symbolsPage } from './symbols.js';
import { racePage } from './race.js';
import { dearestPages } from './dearest.js';
import { stripOf, strips, trainersPage } from './strips.js';

const json = f => JSON.parse(fs.readFileSync(new URL(`../site/${f}`, import.meta.url), 'utf8'));
// shelves: data/shelves.json. trainers, artists, kinds, collections: with their cards. tones: two colors of every card, by product number.
// → { pages: { trainers: { html, count, … }, …, walls: what build/by.js makes its pages of }, by: Pokémon → how many artists, for those with a wall, strip: slug → the photo strip for a Trainer's own binder, ways: the links from the binders' texts to these pages, sides: for data/sides.json (dearest.js) }
// pokemon: data/pokemon.json's. pockets: every card.
export function overviewsOf({ shelves, sets = [], trainers, artists, kinds = [], collections = [], pokemon = [], pockets = [], facts, tones = {}, asOf, rows, log = () => {} }) {
  const faces = json('faces.json').cards, hung = strips({ trainers, facts, faces, hand: json('strips.json'), log }), walls = wallsOf({ pokemon, pockets, facts, faces, artists: shelves.artists }), many = new Map(walls.map(w => [w.slug, w.l.length])), race = racePage({ pokemon, pockets, faces }), symbols = symbolsPage({ sets, shelved: shelves.sets, eras: shelves.eras, log });
  const dearest = dearestPages({ sets, trainers, artists, kinds, collections, pokemon, pockets, faces, tones, asOf, rows });
  return { sides: dearest.sides, strip: slug => stripOf(hung.get(slug)), pages: { trainers: trainersPage({ trainers: shelves.trainers, strips: hung }), artists: artistsPage({ artists, shelved: shelves.artists, faces, tones, walls: wallList(walls) }), symbols: { ...symbols, more: others('symbols') }, kinds: { ...kindsPage({ kinds: shelves.kinds, pockets, hand: json('lens.json'), log }), more: others('kinds') }, 'most-cards': race, ...dearest.pages, walls: { list: walls, artists: artists.length, tones } }, by: many,
    ways: { kind: (slug, b) => [[`kinds#${slug}`, `${b.name} among all kinds of card`]], t: (slug, b) => [[`trainers#${slug}`, `${b.name} among all photo strips`]], artist: (slug, b) => [[`artists#${slug}`, `${b.name} among all card artists`]], set: slug => symbols.html.includes(` id="${slug}"`) ? [[`symbols#${slug}`, 'All set symbols']] : [[`symbols`, 'All set symbols']], p: (slug, b) => [...(many.has(slug) ? [[`artists/${slug}`, `${b.name} by ${many.get(slug)} artists`]] : []), ...(race.places.has(slug) ? [[`most-cards#${slug}`, `No. ${race.places.get(slug)} of all Pokémon by number of cards`]] : [])] } };
}
