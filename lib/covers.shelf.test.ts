import assert from "node:assert/strict";
import { test } from "node:test";
import data from "./pokemon-data.json";
import places from "./places.json";
import { homeOf, homePictures, type Place } from "./places";
import { oneEach, toGridPokemon } from "./pokedexDetails";
import { cardName, plainCard, plainCardOf } from "./plainCards";
import type { PokemonSummary } from "./pokeapi";

const dex = data as unknown as PokemonSummary[];

test("no Pokémon has the same card on two of its books", () => {
  for (const p of dex) {
    const cards = [p.bgCandidates[0] ?? p.regularCardUrl, ...oneEach(p).map((f) => f.tcgUrl ?? f.regularCardUrl)].filter(Boolean);
    assert.equal(new Set(cards).size, cards.length, p.name);
  }
});

test("two Gigantamax that look the same are one book, other forms all stay", () => {
  const toxtricity = dex.find((p) => p.id === 849)!, urshifu = dex.find((p) => p.id === 892)!, lycanroc = dex.find((p) => p.id === 745)!;
  assert.deepEqual(oneEach(toxtricity).filter((f) => f.category === "gmax").map((f) => f.displayName), ["Gigantamax Toxtricity"]);
  assert.equal(oneEach(urshifu).length, urshifu.altForms.length);
  assert.equal(oneEach(lycanroc).length, lycanroc.altForms.length);
});

test("a cover knows where its Pokémon lives", () => {
  assert.deepEqual(homePictures(homeOf({ scene: "forest", name: "", photo: "a/ab/X.png", left: true })), {
    left: true, urls: ["https://www.pokepedia.fr/images/thumb/a/ab/X.png/640px-X.png", "https://www.pokepedia.fr/images/a/ab/X.png", "https://play.pokemonshowdown.com/sprites/gen6bgs/bg-forest.jpg"],
  });
  assert.equal(homePictures(homeOf({ scene: "city", name: "" })).urls.length, 1);
  assert.ok(dex.every((p) => toGridPokemon(p, places as unknown as Record<string, Place>).home));
});

test("the regular card is the newest plain one with that name", () => {
  const card = (id: string, name: string) => ({ id, name, image: `https://x/en/${id}` });
  const list = (...cards: ReturnType<typeof card>[]) => new Map(cards.map((c) => [cardName(c.name), cards.filter((o) => o.name === c.name)]));
  const newest = (c: { id: string }) => Number(c.id);
  assert.equal(plainCard(["Mew", "Mew ex"], [list(card("1", "Mew"), card("3", "Mew")), list(card("9", "Mew ex"))], newest), "3");
  assert.equal(plainCard(["Mew", "Mew ex"], [list(card("1", "Mewtwo")), list(card("9", "Mew ex"))], newest), "9");
  assert.ok(plainCardOf(25));
  assert.equal(plainCardOf("no-such-form"), null);
});
