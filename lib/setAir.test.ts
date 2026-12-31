import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { setAir } from "./setAir";

const types: string[][] = []; types[6] = ["fire", "flying"]; types[25] = ["electric"]; types[133] = ["normal"]; types[7] = ["water"];

test("a set's name says what drifts around it", () => {
  assert.equal(setAir("Crimson Blaze", [6], types).shapes[0], "flame");
  assert.equal(setAir("Eevee Grove", [133], types).shapes[0], "leaf");
  assert.equal(setAir("Extradimensional Crisis", [], types).shapes[0], "ring");
  assert.equal(setAir("Legend of the Silver Ocean", [], types).shapes[0], "bubble");
  assert.equal(setAir("Research", [], types).shapes[0], "sparkle", "sea is only a word by itself");
});
test("without such a word it is that of its Pokémon, and something of those next to it", () => {
  assert.deepEqual(setAir("Base Set", [6, 7], types).shapes, ["flame", "feather", "bubble"]);
});
test("every set there is has something, and they are not all the same", () => {
  const sets = (JSON.parse(readFileSync("lib/tcg-sets.json", "utf-8")) as { sets: { name: string }[] }).sets, seen = new Set(sets.map((s) => setAir(s.name, [25], types).shapes[0]));
  assert.ok(seen.size > 10);
});
