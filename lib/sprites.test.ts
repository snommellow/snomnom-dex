import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { GameFacts } from "./gameFacts";
import type { PokemonSummary } from "./pokeapi";
import { BACK, FEMALE, hasView, SHINY, SPRITE_SETS, spriteName, spritesOf, spriteUrl } from "./sprites";

// Someone who has only just come out may not have everything yet (see scripts/generate-all.ts).
const SETTLED = 1025;

const pokemon = JSON.parse(readFileSync("lib/pokemon-data.json", "utf-8")) as PokemonSummary[];
const all = JSON.parse(readFileSync("lib/sprites.json", "utf-8")) as Record<string, Record<string, number>>;
const by = (id: number) => pokemon.find((p) => p.id === id)!;
const set = (key: string) => SPRITE_SETS.find((s) => s.key === key)!;

test("everyone has a sprite", () => {
  assert.deepEqual(pokemon.filter((p) => p.id <= SETTLED && !Object.keys(all[p.id] ?? {}).length).map((p) => p.name), []);
});

test("the views each game had", () => {
  assert.ok(hasView(all[6].rb, BACK) && !hasView(all[6].rb, SHINY));
  assert.ok(hasView(all[6].c, SHINY) && hasView(all[6].c, BACK | SHINY));
  assert.ok(hasView(all[25].sv, FEMALE) && !hasView(all[6].sv, FEMALE));
});

test("the moving one where there is one", () => {
  assert.match(spriteUrl(set("c"), all[6].c, SHINY, "6"), /crystal\/animated\/shiny\/6\.gif$/);
  assert.match(spriteUrl(set("c"), all[6].c, BACK, "6"), /crystal\/transparent\/back\/6\.png$/);
});

test("fan-made ones of a game it wasn't in are left out", () => {
  const facts = {} as GameFacts, found = spritesOf(by(1025), { 1025: { bw: 1, sv: 1 } }, { "": { SV: facts } });
  assert.deepEqual(Object.keys(found[""].sets), ["sv"]);
});

test("forms filed under a name or another number", () => {
  const name = (id: number, slug: string) => spriteName(by(id), by(id).altForms.find((f) => f.slug === slug));
  assert.equal(name(412, "burmy-sandy"), "412-sandy");
  assert.equal(name(888, "zacian-crowned"), "10188");
  assert.equal(name(6, "charizard-mega-x"), "10034");
});
