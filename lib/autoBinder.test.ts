import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { goesIn, HITS, readPicked, SHOWN, sortOf, SORTS } from "./autoBinder";

test("each rarity can be picked by itself", () => {
  const picked = HITS.filter((s) => s !== "ultra");
  assert.deepEqual(["Ultra Rare", "Illustration Rare", "Special Illustration Rare", "Double Rare", "Common"].map((r) => goesIn(picked, r)), [false, true, true, true, false]);
  assert.deepEqual(["Double Shiny Rare", "Shiny Ultra Rare", "Super Rare", "Special Art Rare", "Art Rare", "Mega Hyper Rare", "ACE SPEC Rare", "Holo Rare", "Something New", undefined].map(sortOf), ["shiny", "shiny", "super", "special", "art", "gold", "ace", "rare", "other", "common"]);
  assert.deepEqual([...SHOWN].sort(), SORTS.map((s) => s.id).sort());
});
test("what was chosen before stays chosen", () => {
  assert.deepEqual(readPicked(null), HITS);
  assert.deepEqual(readPicked("off"), []);
  assert.equal(readPicked("art").includes("ultra"), true);
  assert.equal(readPicked("art").includes("double"), false);
  assert.deepEqual(readPicked('["ultra","nonsense"]'), ["ultra"]);
  assert.deepEqual(readPicked("toString"), HITS);
});
test("no common card counts as another special one", () => {
  const prices = JSON.parse(readFileSync("lib/tcg-prices.json", "utf-8")).sets as Record<string, { rare: Record<string, string> }>;
  const other = new Set(Object.values(prices).flatMap((s) => Object.values(s.rare)).filter((r) => r.length > 3 && sortOf(r) === "other"));
  assert.ok([...other].every((r) => !/common|^rare$/i.test(r)), [...other].join());
});
