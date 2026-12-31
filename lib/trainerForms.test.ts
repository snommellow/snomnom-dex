import assert from "node:assert/strict";
import test from "node:test";
import type { PokemonSummary } from "./pokeapi";
import saved from "./pokemon-data.json";
import { formTold, willMega } from "./trainerForms";

const dex = saved as unknown as PokemonSummary[], of = (id: number) => dex.find((p) => p.id === id)!, none = new Map<string, string>();

test("a trainer's form shows by its picture, its types, its name or what it holds", () => {
  assert.equal(formTold(of(479), "", { types: ["electric", "flying"] }, none), "rotom-fan");
  assert.equal(formTold(of(479), "", { types: ["electric", "ghost"] }, none), undefined);
  assert.equal(formTold(of(745), "", { picture: "Lycanroc Midnight SM.png" }, none), "lycanroc-midnight");
  assert.equal(formTold(of(888), "", { item: "Rusted Sword" }, none), "zacian-crowned");
  assert.equal(formTold(of(25), "", {}, none), undefined);
});

test("one Mega Evolves with its own stone only", () => {
  assert.equal(willMega(of(65), "Alakazite"), true);
  assert.equal(willMega(of(65), "Eviolite"), false);
  assert.equal(willMega(of(65), undefined), false);
});
