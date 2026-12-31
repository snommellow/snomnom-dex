import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { insideOf, kindOf, packsIn, promoIn, shortName, type Boxes } from "./bundles";
import { bandRound } from "./packLook";
import type { TcgSets } from "./tcgSets";

const read = (f: string) => JSON.parse(readFileSync(`lib/${f}`, "utf-8")), boxes = read("bundles.json") as Boxes, { sets } = read("tcg-sets.json") as TcgSets;
test("only what one buys as one box is a box", () => {
  assert.deepEqual(["Obsidian Flames Elite Trainer Box", "Obsidian Flames Pokemon Center Elite Trainer Box (Exclusive)", "151 Booster Bundle", "151 Booster Bundle Case", "Obsidian Flames Booster Pack", "Code Card - 151 Elite Trainer Box"].map(kindOf), ["etb", "center", "bundle", undefined, undefined, undefined]);
});
test("what is in it is read from the shop's text", () => {
  assert.equal(packsIn("The box includes:\n• 9 Pokémon TCG: Obsidian Flames booster packs\n• 65 card sleeves"), 9);
  assert.equal(packsIn("65 card sleeves\n45 Energy cards"), undefined);
  assert.deepEqual(promoIn("• 1 full-art foil promo card featuring Charmander\n"), ["Charmander"]);
});
test("every box is of a set, with a real number of packs, and its card is one of the promos", () => {
  const all = Object.entries(boxes);
  assert.ok(all.flatMap(([, b]) => b).length > 120);
  for (const [id, own] of all) {
    assert.ok(sets.some((s) => s.id === id), id);
    for (const b of own) {
      assert.ok(b.packs >= 2 && b.packs <= 36 && (b.kind !== "display" || b.packs === 36) && (b.kind !== "etb" || b.packs <= 14), `${b.name}: ${b.packs}`);
      assert.ok(b.price && b.price > 5, `${b.name} has no price`);
      for (const [set, n] of b.promo ?? []) assert.ok(sets.find((s) => s.id === set)?.cards.some((c) => c[0] === n), `${b.name}: ${set} ${n}`);
    }
  }
  const etb = boxes.sv03.find((b) => b.kind === "etb")!;
  assert.equal(etb.packs, 9);
  assert.equal(sets.find((s) => s.id === etb.promo![0][0])!.cards.find((c) => c[0] === etb.promo![0][1])![1], "Charmander");
  assert.equal(shortName(etb), "Elite Trainer Box");
  assert.equal(insideOf({ kind: "bundle", packs: 6 }), "6 packs");
});
test("a box whose cards all come along says so, and nothing is on the shelf twice", () => {
  const { sets: all } = read("tcg-sets.json") as TcgSets, name = ([set, n]: [string, string]) => all.find((s) => s.id === set)!.cards.find((c) => c[0] === n)![1], own = boxes["30th"];
  for (const [which, who] of [["Day", "Espeon ex"], ["Night", "Umbreon ex"]]) {
    const b = own.find((x) => x.title === `Ultra-Premium Collection, ${which}`)!;
    assert.deepEqual([b.packs, b.all, b.plus, b.promo!.map(name)], [29, 1, ["30th-c", 3], ["Pikachu ex", who]]);
  }
  for (const [id, list] of Object.entries(boxes)) assert.equal(new Set(list.map((b) => b.title ?? b.name)).size, list.length, id);
});
test("the line round a box has its corners and no more than needed", () => {
  const round = bandRound([[0, 0], [5, 0], [10, 0], [10, 10], [0, 10], [5, 5], [3, 7]]);
  assert.equal(round.length, 4);
  assert.ok(bandRound(Array.from({ length: 200 }, (_, i): [number, number] => [Math.cos(i / 32) * 50, Math.sin(i / 32) * 50])).length <= 16);
});
