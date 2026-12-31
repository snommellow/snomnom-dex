import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { cp, fits, hp, raidMoves, stars, type GoFile } from "./go";
import type { PokemonSummary } from "./pokeapi";

const read = (file: string) => JSON.parse(readFileSync(join(import.meta.dirname, file), "utf-8"));
const { entries, moves } = read("go.json") as { entries: Record<string, GoFile["entries"]>; moves: GoFile["moves"] };
const perfect = { atk: 15, def: 15, hp: 15 };

test("CP as the game shows it", () => {
  assert.equal(cp(entries[6][""], perfect, 40), 2889);
  assert.equal(cp(entries[6][""], perfect, 50), 3266);
  assert.equal(cp(entries[150][""], perfect, 40), 4178);
  assert.equal(cp(entries[129][""], { atk: 0, def: 0, hp: 0 }, 1), 10);
  assert.ok(hp(entries[242][""], perfect, 50) > 400);
});

test("the appraisal's stars", () => {
  assert.deepEqual([[15, 15, 15], [15, 15, 14], [10, 10, 10], [8, 8, 7], [0, 0, 0]].map(([atk, def, h]) => stars({ atk, def, hp: h })), [4, 3, 2, 1, 0]);
});

test("the best IVs for a league", () => {
  const great = fits(entries[184][""], 1500);
  assert.deepEqual([great[0].ivs, great.length], [{ atk: 0, def: 15, hp: 15 }, 4096]);
  assert.ok(great.every((f) => f.cp <= 1500));
  assert.deepEqual(fits(entries[150][""], Infinity)[0].ivs, perfect);
});

test("moves and forms are complete", () => {
  for (const p of read("pokemon-data.json") as PokemonSummary[]) {
    const own = entries[p.id];
    if (!own) continue;
    assert.ok(own[""], p.name);
    for (const [slug, e] of Object.entries(own)) {
      assert.ok(!slug || p.altForms.some((f) => f.slug === slug), slug);
      for (const m of [...e.fast, ...e.charged, ...Object.values(e.ranks).flatMap((r) => r.moves)]) assert.ok(moves[m], `${p.name}: ${m}`);
    }
  }
  assert.deepEqual(raidMoves(entries[6][""], moves), ["FIRE_SPIN", "BLAST_BURN"]);
  assert.equal(entries[79]["slowpoke-galar"].evolves?.length, 2);
});

test("only what is really missing is called missing", () => {
  for (const id of [1, 132, 292, 789, 849]) assert.ok(!entries[id][""].unreleased, String(id));
  assert.ok(entries[493][""].unreleased);
});
