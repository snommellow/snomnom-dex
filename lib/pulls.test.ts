import assert from "node:assert/strict";
import { test } from "node:test";
import { luckOf, NO_PULLS, readPulls, withPack, type PulledCard } from "./pulls";

const card = (name: string, rare: string, price?: number, chance?: number): PulledCard => ({ url: `https://a.b/${name}.png`, thumb: "", name, rare, price, chance, set: { name: "Set" } });
const pack = (...cards: PulledCard[]) => ({ set: { id: "x", name: "Set", price: 5 }, cards, hope: 0.2, day: "2026-12-24" });

test("packs add up", () => {
  let p = withPack(NO_PULLS, pack(card("a", "Common", .1), card("b", "Rare", .2)));
  p = withPack(p, pack(card("a", "Common", .1), card("c", "Special Illustration Rare", 90, .001)));
  p = withPack(p, pack(card("a", "Common", .1), card("d", "Double Rare", 2, .01)));
  assert.deepEqual([p.packs, p.cards, p.cost, p.hits, p.dry, p.driest], [3, 6, 15, 1, 1, 1]);
  assert.equal(p.top!.worth, 90.1);
  assert.deepEqual(p.best.map((b) => b.name), ["c", "d"]);
  assert.deepEqual([p.often!.name, p.often!.times, p.days["2026-12-24"]], ["a", 3, 3]);
  assert.deepEqual(readPulls(JSON.stringify(p)), p);
});
test("luck: as many as hoped for is the middle", () => {
  assert.equal(luckOf({ hits: 0, hoped: .2 }), undefined);
  assert.ok(Math.abs(luckOf({ hits: 10, hoped: 10 })! - 50) < 6);
  assert.ok(luckOf({ hits: 20, hoped: 10 })! > 97 && luckOf({ hits: 0, hoped: 5 })! < 3);
  assert.ok(Math.abs(luckOf({ hits: 900, hoped: 900 })! - 50) < 3);
});
test("rubbish is left out", () => {
  assert.equal(readPulls("{"), NO_PULLS);
  assert.deepEqual(readPulls(JSON.stringify({ packs: 2, best: [{ url: "javascript:1" }], top: 4, seen: { a: -1 } })), { ...NO_PULLS, packs: 2 });
});
