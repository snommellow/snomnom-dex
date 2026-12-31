import assert from "node:assert/strict";
import { test } from "node:test";
import { historyDays, pointsOf, ticksOf } from "./tcgHistory";

test("one day a month, and two in the last year", () => {
  const days = historyDays("2026-12-24");
  assert.deepEqual(days.slice(0, 3), ["2024-02-08", "2024-03-01", "2024-04-01"]);
  assert.deepEqual(days.slice(-3), ["2026-11-15", "2026-12-01", "2026-12-15"]);
  assert.ok(!days.includes("2025-12-15") && days.includes("2026-01-15"));
});
test("a card that came later starts later, and ends at today's price", () => {
  const set = { days: ["a", "b", "c"], cards: { 1: [500, 0], 2: [100, 200, 300] } };
  assert.deepEqual(pointsOf(set, "1", 7, "d"), [{ day: "b", price: 5 }, { day: "d", price: 7 }]);
  assert.equal(pointsOf(set, "2").length, 3);
  assert.deepEqual(pointsOf(set, "3"), []);
});
test("the side of the chart holds every price", () => {
  for (const [low, high] of [[0.13, 0.22], [226, 1012], [5, 5], [0.01, 0.01], [2971, 3913]]) { const t = ticksOf(low, high); assert.ok(t[0] <= low && t.at(-1)! >= high && t.length <= 6, `${low} ${high}: ${t}`); }
});
