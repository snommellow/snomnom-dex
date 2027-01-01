import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { allFighters } from "./typeFighters";
import { allOf, dealt, faceOf, fieldOf, inOrder, leftOf, rulesFor, taken, teamOf, verdict } from "./typeMatch";
import { TYPE_CHART, typesIn } from "./typeChart";

const all = allFighters(JSON.parse(fs.readFileSync("lib/pokemon-data.json", "utf-8"))), times = (list: { type: string; times: number }[], type: string) => list.find((h) => h.type === type)?.times;

test("fire and flying is hit four times as hard by rock, and not by ground", () => {
  const own = taken(["fire", "flying"], 9);
  assert.equal(times(own, "rock"), 4);
  assert.equal(times(own, "ground"), 0);
  assert.equal(own.length, typesIn(9).length);
});
test("of two types the better one is used", () => {
  const hit = dealt(["fire", "flying"], 9).find((h) => h.type === "fighting")!;
  assert.deepEqual([hit.by, hit.times], ["flying", 2]);
});
test("the first games had other rules", () => {
  assert.equal(times(taken(["psychic"], 1), "ghost"), 0);
  assert.equal(times(taken(["psychic"], 9), "ghost"), 2);
  assert.equal(times(taken(["steel"], 5), "ghost"), .5);
});
test("every type has a Pokémon of its own on its tab, a field, and a team", () => {
  for (const t of Object.keys(TYPE_CHART)) {
    const face = all.find((f) => f.look === faceOf(t, all));
    assert.ok(face?.types.includes(t), t);
    assert.ok(fieldOf(t));
    const team = teamOf([t], all);
    assert.ok(team.length && team.every((f) => f.types.join() === t), t);
  }
  assert.equal(new Set(Object.keys(TYPE_CHART).map((t) => faceOf(t, all))).size, Object.keys(TYPE_CHART).length);
});
test("forms of another type count as well, and two types mean exactly those", () => {
  assert.ok(allOf(["ice"], all).some((f) => f.slug === "vulpix-alola"));
  assert.ok(allOf(["flying", "fire"], all).some((f) => f.id === 6));
  assert.ok(allOf(["fire", "flying"], all).every((f) => f.types.length === 2));
});
test("a type nobody knows yet comes last, and still has a field and a face", () => {
  assert.equal(inOrder(["new", "fairy", "normal"]).at(-1), "new");
  assert.ok(fieldOf("new") && faceOf("new", all));
});
test("the words and the health go with it", () => {
  assert.match(verdict(4, "Charizard"), /super/);
  assert.match(verdict(0, "Charizard"), /affect Charizard/);
  assert.ok(leftOf(4) < leftOf(2) && leftOf(2) < leftOf(1));
  assert.equal(leftOf(0), 1);
});
test("a type the first games didn’t have goes by the rules of today", () => {
  assert.equal(rulesFor(1, ["fairy"]), 9);
  assert.equal(rulesFor(1, ["fire"]), 1);
});
