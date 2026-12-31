import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GAME_DEXES, dexFrom, dexNumbers, dexPokemon } from "./gameDexes";
import { DEX_REGIONS } from "./dexRegions";
import { MAPS } from "./regionMaps";
import { searchPokedex } from "./pokedexSearch";
import type { PokemonSummary } from "./pokeapi";

const all = JSON.parse(readFileSync("lib/pokemon-data.json", "utf-8")) as PokemonSummary[];
const open = (choice: string) => { const { dex, part } = dexFrom(choice)!; return { list: dexPokemon(all, dex, part), numbers: dexNumbers(part) }; };

test("every dex is complete, has a map, and its hosts are in it", () => {
  for (const dex of GAME_DEXES) for (const part of dex.parts) {
    const numbers = dexNumbers(part);
    assert.equal(dexPokemon(all, dex, part).length, numbers.size, part.list);
    // A new region has no map for a while.
    assert.ok(MAPS[part.map] || DEX_REGIONS.slice(10).some((r) => r.name === part.map), part.map);
    for (const host of part.hosts) assert.ok(numbers.has(host), `${part.list} ${host}`);
  }
});

test("each game has its own numbers", () => {
  assert.equal(open("RB").list.length, 151);
  assert.equal(open("GS").numbers.get(152), 1);
  assert.equal(open("BW").numbers.get(494), 0);
  assert.equal(open("SwSh 1").numbers.get(79), 1);
  assert.equal(dexFrom("SwSh 9")!.part, dexFrom("SwSh")!.part);
  assert.equal(dexFrom(""), null);
  assert.equal(dexFrom("nonsense"), null);
});

test("forms only show in the games they are in", () => {
  const forms = (choice: string, id: number) => open(choice).list.find((p) => p.id === id)!.altForms.map((f) => f.slug);
  assert.ok(open("RB").list.every((p) => !p.altForms.length));
  assert.deepEqual(forms("SM", 27), ["sandshrew-alola"]);
  assert.ok(forms("SwSh", 25).includes("pikachu-gmax"));
  assert.ok(!open("SV").list.some((p) => p.altForms.some((f) => f.displayCategory === "mega" || f.displayCategory === "gmax")));
});

test("a number searches the open dex", () => {
  const { list, numbers } = open("GS");
  assert.deepEqual(searchPokedex(list, "1", null, numbers).map((e) => e.pokemon.id), [152]);
});

test("every game shows its own box Pokémon in the list, and only the spin-offs are numbered nationally", () => {
  const faces = Object.fromEntries(GAME_DEXES.map((d) => [d.code, d.face]));
  assert.equal(faces.XY, 716);
  assert.equal(faces.SV, 1007);
  assert.deepEqual(GAME_DEXES.filter((d) => d.national).map((d) => d.code), ["Champ", "GO", "Sleep"]);
});
