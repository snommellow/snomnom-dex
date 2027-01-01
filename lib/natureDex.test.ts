import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { MANNERED } from "../components/manners";
import { ABOUT, atFifty, mintOf, MANNERS, natureOf, NATURES, STATS, statBook, suits, TABS, tabOf, tasteOf, timesOf, TOXEL, toxtricityOf } from "./natureDex";

const stats = statBook(JSON.parse(fs.readFileSync("lib/pokemon-data.json", "utf-8"))), by = (id: string) => NATURES.find((n) => n.id === id)!;

test("the natures do what they do in the games", () => {
  assert.equal(new Set(NATURES.map((n) => n.id)).size, 25);
  for (const [id, up, down] of [["adamant", "Attack", "Sp. Atk"], ["brave", "Attack", "Speed"], ["bold", "Defense", "Attack"], ["lax", "Defense", "Sp. Def"], ["timid", "Speed", "Attack"], ["jolly", "Speed", "Sp. Atk"], ["modest", "Sp. Atk", "Attack"], ["quiet", "Sp. Atk", "Speed"], ["rash", "Sp. Atk", "Sp. Def"], ["calm", "Sp. Def", "Attack"], ["gentle", "Sp. Def", "Defense"], ["sassy", "Sp. Def", "Speed"]] as const) {
    assert.deepEqual([by(id).up, by(id).down], [up, down], id); assert.equal(natureOf(up, down).id, id);
  }
  assert.deepEqual(NATURES.filter((n) => !n.up).map((n) => n.id), ["hardy", "docile", "serious", "bashful", "quirky"]);
  for (const t of TABS) assert.equal(NATURES.filter((n) => tabOf(n) === t.is).length, t.is === "No change" ? 5 : 4);
});
test("stats at level 50", () => {
  // Garchomp, as everybody knows it: 102 Speed is 122, and 134 with a Jolly nature.
  assert.equal(atFifty(102), 122); assert.equal(atFifty(102, timesOf(by("jolly"), "Speed")), 134);
  assert.equal(atFifty(130, 1.1), 165); assert.equal(atFifty(80, .9), 90);
});
test("what it likes to eat goes by the same two stats", () => {
  assert.equal(tasteOf(by("adamant"), "Attack"), "loves"); assert.equal(tasteOf(by("adamant"), "Sp. Atk"), "leaves"); assert.equal(tasteOf(by("serious"), "Speed"), "eats");
  assert.deepEqual(STATS.map((s) => ABOUT[s].flavor), ["spicy", "sour", "dry", "bitter", "sweet"]);
});
test("each has a way about it, and somebody it suits who shows it", () => {
  for (const n of NATURES) {
    const m = MANNERS[n.id];
    assert.ok(MANNERED.includes(n.id), n.id); assert.ok(suits(n, stats[m.who]), `${n.id}: ${m.who}`);
  }
});
test("Toxel and mints", () => {
  assert.equal(NATURES.filter((n) => toxtricityOf(n) === TOXEL.low).length, 12);
  assert.equal(toxtricityOf(by("jolly")), TOXEL.amped); assert.equal(mintOf(by("quirky")).id, "serious"); assert.equal(mintOf(by("mild")).id, "mild");
});
