import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { longest, namesOf, readNicknames, roadOf, type FamousData } from "./nicknames";
import type { PokemonSummary } from "./pokeapi";

const read = (file: string) => JSON.parse(readFileSync(join(import.meta.dirname, file), "utf-8"));
const all = read("pokemon-data.json") as PokemonSummary[];
const steps = (id: number) => all.find((p) => p.id === id)!.evolutionSteps!;
const line = [{ id: 1, fromId: null }, { id: 2, fromId: 1 }, { id: 3, fromId: 2 }];

test("a nickname goes along through every evolution", () => {
  assert.deepEqual(roadOf(25, steps(25)), [172, 25, 26]);
  assert.deepEqual(roadOf(2, line), [1, 2, 3]);
  const sparky = { key: "a", id: 172, name: "Sparky" };
  for (const id of [172, 25, 26]) assert.deepEqual(namesOf([sparky], roadOf(id, steps(id))), [sparky]);
});

test("but not to a brother or sister", () => {
  assert.deepEqual(roadOf(135, steps(135)), [133, 135]);
  assert.equal(roadOf(133, steps(133)).length, 9);
  assert.deepEqual(namesOf([{ key: "a", id: 135, name: "Bolt" }], roadOf(134, steps(134))), []);
});

test("a circle in the data doesn't go on forever", () => assert.deepEqual(roadOf(1, [{ id: 1, fromId: 2 }, { id: 2, fromId: 1 }]), [2, 1]));

test("names are as long as the game lets them be", () => {
  assert.deepEqual(["RB", "B2W2", "XY", "SV", "GO"].map(longest), [10, 10, 12, 12, 12]);
});

test("what was saved is read back, and anything else is left out", () => {
  const one = { key: "a", id: 25, name: "Sparky", game: "RB", memory: "First partner" };
  assert.deepEqual(readNicknames(JSON.stringify([one, { key: "b", id: 25, name: " " }, null, 7])), [one]);
  for (const bad of [null, "", "{}", "[", "null"]) assert.deepEqual(readNicknames(bad), []);
});

test("the famous ones are with their own family", () => {
  const data = read("nicknames.json") as FamousData, family = new Map(all.map((p) => [p.id, p.familyId]));
  for (const [id, some] of Object.entries(data)) for (const f of some) assert.ok(family.get(f.id) === Number(id) && f.name.length > 1, `${f.name}`);
  const pikachu = data[family.get(25)!].map((f) => `${f.owner}: ${f.name}`);
  assert.ok(pikachu.includes("Lt. Surge: Volty") && pikachu.includes("Ritchie: Sparky"));
  assert.ok(data[family.get(83)!].some((f) => f.name === "Dux" && f.game === "Red & Blue"));
});
