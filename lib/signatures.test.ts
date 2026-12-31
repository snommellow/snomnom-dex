import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { colorsFrom } from "./pictureColors";
import type { PokemonSummary } from "./pokeapi";
import { airOf, signatureOf } from "./signatures";

const pokemon = JSON.parse(readFileSync(join(import.meta.dirname, "pokemon-data.json"), "utf-8")) as PokemonSummary[];
const own = (id: number) => signatureOf(id, pokemon.find((p) => p.id === id)!.genus ?? "");

test("a Pokémon's air carries something of its own", () => {
  assert.equal(own(812), "note"); // Rillaboom, the drummer
  assert.equal(own(815), "ball"); // Cinderace, the striker
  assert.equal(own(104), "bone");
  assert.equal(own(18), "feather");
});

test("names that only look alike don't count", () => {
  assert.equal(own(214), undefined); // Heracross, "Single Horn"
  assert.equal(own(799), undefined); // Guzzlord, "Junkivore"
  assert.equal(own(86), undefined); // Seel, "Sea Lion"
});

test("everyone has at least their types' element", () => {
  for (const p of pokemon) assert.ok(airOf(p.id, p.genus ?? "", p.types).length >= p.types.length, p.name);
});

test("reads the main colours, lightened to show on the dark", () => {
  const px = (r: number, g: number, b: number, n: number) => Array.from({ length: n }, () => [r, g, b, 255]).flat();
  const [first, second] = colorsFrom([...px(230, 90, 40, 60), ...px(30, 80, 200, 30), ...px(0, 0, 0, 50)]);
  assert.match(first, /^hsl\(1\d /);
  assert.match(second, /^hsl\(22\d /);
  assert.deepEqual(colorsFrom([0, 0, 0, 0]), []);
});
