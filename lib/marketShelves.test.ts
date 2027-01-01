import assert from "node:assert/strict";
import { test } from "node:test";
import { shelvesOf, type OnSale } from "./marketShelves";

const card = (key: string, price: number, usual = price): OnSale => ({ key, set: key.split("-")[0], price, usual, fame: price / 100 });
const cards = [card("a-1", 90_000), card("a-2", 8000), card("a-3", 7000), card("a-4", 40), card("b-1", 50_000), card("b-2", 900, 1000), card("b-3", 2000), card("c-1", 4500, 5000), card("c-2", 60_000, 66_000), card("c-3", 30)];
const keys = (own: OnSale[]) => own.map((c) => c.key);

test("each shelf has what its name says", () => {
  const s = shelvesOf(cards, 10_000, { "a-4": 2 });
  // Down the most first, and what is too dear after all that can be paid for.
  assert.deepEqual(keys(s.low.all), ["c-1", "b-2", "c-2"]);
  // Only of the set that was begun, and only within reach.
  assert.deepEqual(keys(s.missing.front), ["a-2", "a-3"]);
  assert.deepEqual(keys(s.reach.all), ["a-2", "a-3", "c-1", "b-3", "b-2"]);
  // The best of each set, the nearest first.
  assert.deepEqual(keys(s.goal.all), ["b-1", "c-2", "a-1"]);
});
test("what to save for goes up in steps, from well out of reach to the dearest of all", () => {
  const many = Array.from({ length: 40 }, (_, i) => card(`s${i}-1`, 11_000 + i * 5000)), front = shelvesOf(many, 10_000, {}, 5).goal.front.map((c) => c.price);
  assert.equal(front.length, 5);
  assert.ok(front[0] >= 15_000 && front.at(-1) === 206_000 && front.every((p, i) => !i || p > front[i - 1]), String(front));
});
test("no card stands at the front twice, and what one has is no goal", () => {
  const s = shelvesOf(cards, 10_000, { "a-4": 1, "b-1": 1 }), front = Object.values(s).flatMap((x) => keys(x.front));
  assert.equal(new Set(front).size, front.length);
  assert.ok(!keys(s.goal.all).includes("b-1") && !keys(s.reach.all).includes("b-1"));
});
test("the sets that were begun take turns, the one furthest along first", () => {
  const s = shelvesOf(cards, 100_000, { "a-3": 1, "a-4": 1, "b-3": 1 });
  assert.deepEqual(keys(s.missing.all), ["a-1", "b-1", "a-2", "b-2"]);
});
test("without any money, or any cards, nothing breaks", () => {
  const s = shelvesOf(cards, 0, {});
  assert.deepEqual([s.missing.front, s.reach.front], [[], []]);
  assert.ok(s.goal.front.length);
  assert.deepEqual(shelvesOf([], 100, {}).low.all, []);
});
