import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { cardKey, formsOnCard, galleryFor, isFullArtPrint, pocketPokemonName, type FullArtCard } from "./fullArtCards";
import type { PokemonSummary } from "./pokeapi";

const read = (file: string) => JSON.parse(readFileSync(join(import.meta.dirname, file), "utf-8"));
const dex = read("pokemon-data.json") as PokemonSummary[];
const forms = (id: number, name: string, types?: string[]) => formsOnCard({ name, types }, dex[id - 1]);

test("cards are sorted to the form they show", () => {
  assert.equal(forms(6, "Charizard ex"), undefined);
  assert.deepEqual(forms(6, "Mega Charizard Y ex"), ["charizard-mega-y"]);
  assert.deepEqual(forms(6, "M Charizard-EX", ["Dragon"]), ["charizard-mega-x"]);
  assert.deepEqual(forms(6, "Charizard VMAX"), ["charizard-gmax"]);
  assert.deepEqual(forms(52, "Alolan Meowth"), ["meowth-alola"]);
  assert.deepEqual(forms(479, "Heat Rotom ex"), ["rotom-heat"]);
  assert.deepEqual(forms(898, "Ice Rider Calyrex V"), ["calyrex-ice"]);
});

test("framed secret rares are left out", () => {
  assert.equal(isFullArtPrint({ id: "bw1-115", name: "Pikachu", number: "115", rarity: "Rare Secret" }), false);
  assert.equal(isFullArtPrint({ id: "sv3pt5-199", name: "Charizard ex", number: "199", rarity: "Special Illustration Rare" }), true);
  assert.equal(isFullArtPrint({ id: "sv1-1", name: "Pineco", number: "1", rarity: "Common" }), false);
});

test("Pocket names lose their region, Mega and ex", () => {
  assert.equal(pocketPokemonName("Mega Charizard X ex"), "charizard");
  assert.equal(pocketPokemonName("Alolan Raichu"), "raichu");
});

test("the same card is recognised on every picture host", () => {
  assert.equal(cardKey("https://images.pokemontcg.io/sv3pt5/199_hires.png"), cardKey("https://images.scrydex.com/pokemon/sv3pt5-199/large"));
  assert.equal(cardKey("https://assets.tcgdex.net/en/tcgp/A1/227/high.webp"), cardKey("https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/pocket/A1/A1_227_EN_SM.webp"));
});

test("every gallery starts with the cover card and never repeats one", () => {
  const cards = read("full-art-cards.json") as Record<string, FullArtCard[]>;
  for (const p of dex) {
    const url = p.bgCandidates[0];
    if (!url) continue;
    const keys = galleryFor(cards[p.id] ?? [], undefined, { name: p.name, url, fullArt: true }).map((c) => cardKey(c.url));
    assert.equal(keys[0], cardKey(url));
    assert.equal(new Set(keys).size, keys.length, p.name);
  }
});

test("two cards with one number in the Classic Collection are two", () => {
  assert.notEqual(cardKey("https://images.pokemontcg.io/cel25c/15_A_hires.png"), cardKey("https://images.pokemontcg.io/cel25c/15_B_hires.png"));
  assert.equal(cardKey("https://images.pokemontcg.io/cel25c/15_A1_hires.png").startsWith("cel25c-15"), true);
});
