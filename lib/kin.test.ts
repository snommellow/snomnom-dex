import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { kinOf } from "./kin";
import type { PokemonSummary } from "./pokeapi";

const all = JSON.parse(readFileSync(join(process.cwd(), "lib/pokemon-data.json"), "utf-8")) as PokemonSummary[];
const of = (id: number) => { const own = all.find((p) => p.id === id)!; return kinOf(all.filter((p) => p.familyId === own.familyId), id).map(({ pokemon, form }) => form?.slug ?? String(pokemon.id)); };

test("the family has everyone's regional forms", () => {
  assert.deepEqual(of(195), ["194", "wooper-paldea", "980"]);
  assert.deepEqual(of(37), ["38", "ninetales-alola"]);
  assert.deepEqual(of(902), ["550", "basculin-blue-striped", "basculin-white-striped"]);
  for (const p of all) for (const f of p.altForms.filter((f) => f.displayCategory === "regional")) {
    for (const other of all.filter((x) => x.familyId === p.familyId && x.id !== p.id)) assert.ok(of(other.id).includes(f.slug), `${f.slug} for ${other.name}`);
  }
});

test("and nobody who is only there in a battle", () => {
  assert.deepEqual(of(554).filter((s) => /zen/.test(s)), []);
  assert.deepEqual(of(1), ["2", "3"]);
});
