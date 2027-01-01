import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { abilityGames, abilityRows, fightersOf, holdersOf, regionOfGen, sceneOf, teamFor, type AbilityBook } from "./abilityDex";

const read = (file: string) => JSON.parse(fs.readFileSync(`lib/${file}`, "utf-8")), pokemon = read("pokemon-data.json"), book = read("abilities.json") as AbilityBook;
const who = fightersOf(pokemon), held = holdersOf(pokemon, read("game-facts.json"), read("game-dexes.json").forms), rows = abilityRows(book, held, who), has = (ability: string, game: string, look: number) => !!held.get(ability)?.[game]?.some(([n]) => n === look);

test("who has an ability goes by the game", () => {
  // Gengar floated until Sun and Moon.
  assert.ok(has("levitate", "ORAS", 94) && !has("levitate", "SM", 94) && has("cursed-body", "SM", 94));
  assert.ok(has("static", "RS", 25) && !held.get("static")!.RB && !held.get("static")!.LGPE);
  assert.ok(held.get("lightning-rod")!.SV.some(([n, hidden]) => n === 25 && hidden));
});
test("every ability somebody has is in the list, with one who shows it and words", () => {
  for (const id of held.keys()) assert.ok(rows.some((r) => r.id === id), id);
  for (const r of rows) { assert.ok(who[r.host] && r.says, r.id); assert.ok(held.get(r.id)!.now.some(([n]) => n === r.host), r.id); }
});
test("each has at least one game, the newest first", () => {
  for (const r of rows) assert.ok(abilityGames(book[r.id], held.get(r.id)).length, r.id);
  assert.equal(abilityGames(book.intimidate, held.get("intimidate"))[0].code, "SV");
  assert.equal(abilityGames(book["fire-mane"], held.get("fire-mane"))[0].name, "Champions");
  assert.match(abilityGames(book.intimidate, held.get("intimidate")).at(-1)!.says!, /Lowers the foe/);
});
test("who always has it comes out before who hides it", () => {
  assert.equal(teamFor("x", [[1, 1], [2], [3]], (n) => n)[0], 3);
  assert.equal(teamFor("x", [[1, 1]], () => 1)[0], 1);
});
test("what one sees of it", () => {
  assert.equal(sceneOf("drizzle", []).kind, "sky");
  assert.deepEqual(sceneOf("water-absorb", [{ type: "water", times: 0 }]), { kind: "guard", type: "water", times: 0, then: "heal" });
  assert.equal(sceneOf("something-new", []).kind, "tell");
  assert.equal(regionOfGen(3), "Hoenn"); assert.equal(regionOfGen(10), "Generation 10");
});
