import assert from "node:assert/strict";
import test from "node:test";
import { kitsOf } from "./kits";
import type { SetFace, SetRow } from "./tcgSets";

const row = (n: string, name: string): SetRow => [n, name, 0];
const face = (id: string, name: string, day: string, more: Partial<SetFace> = {}): SetFace => ({ id, name, day, series: "tk", count: 30, packs: ["box.jpg"], best: [row("1", "Snom"), row("2", "Frosmoth")], ...more });

test("the two halves of a kit are one box, priced if either has a price", () => {
  const kits = kitsOf([face("a", "XY trainer Kit (Latias)", "2015-04-29", { star: row("30", "Latias") }), face("b", "XY trainer Kit (Latios)", "2015-04-29", { price: 20 }), face("c", "XY trainer Kit (Snom)", "2016-04-29", { packs: ["other.jpg"] }), face("m", "First Steps", "2023-01-01", { packs: [] })]);
  assert.deepEqual(kits.map((k) => k.name), ["First Steps", "XY Trainer Kit", "XY Trainer Kit"]);
  assert.deepEqual(kits[2].decks.map((d) => [d.name, d.star?.[1]]), [["Latias", "Latias"], ["Latios", undefined]]);
  assert.equal(kits[2].price?.price, 20);
  assert.deepEqual(kits[0].decks.map((d) => d.star?.[1]), ["Snom", "Frosmoth"]);
});
