import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { canFly } from "./fliers";

const all = JSON.parse(readFileSync(join(import.meta.dirname, "pokemon-data.json"), "utf-8")) as { name: string; types: string[]; abilities?: { name: string }[] }[];
const named = (name: string) => all.find((p) => p.name === name)!;

test("birds, ghosts and floating legends fly; walkers stay on the ground", () => {
  for (const name of ["charizard", "pidgey", "gastly", "latias", "mewtwo", "magnemite", "rayquaza"]) assert.ok(canFly(named(name)), name);
  for (const name of ["snom", "snorlax", "doduo", "gyarados", "wailord", "pikachu"]) assert.ok(!canFly(named(name)), name);
});

test("every Pokémon named by hand is a real one", () => {
  const source = readFileSync(join(import.meta.dirname, "fliers.ts"), "utf-8").split("export function")[0];
  assert.deepEqual([...source.matchAll(/"([^"]+)"/g)].map((m) => m[1]).filter((name) => !named(name)), []);
});
