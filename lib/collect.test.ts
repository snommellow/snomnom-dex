import assert from "node:assert/strict";
import { test } from "node:test";
import { readBinders, withCard } from "./binders";
import { bondOf, heartsOf, readCare, withDeed } from "./care";

test("binders: cards go in and out, and the cover goes with its card", () => {
  let all = readBinders(JSON.stringify([{ id: "a", name: "Fire", color: "#c9322f", cards: [] }, { id: "a", name: "twice", color: "#c9322f", cards: [] }, { id: "b", color: "red", name: "", cards: [] }]));
  assert.equal(all.length, 1);
  all = withCard(withCard(all, "a", "x"), "a", "y").map((b) => ({ ...b, cover: "x" }));
  assert.deepEqual(all[0].cards, ["x", "y"]);
  const [b] = withCard(all, "a", "x");
  assert.deepEqual([b.cards, b.cover], [["y"], undefined]);
  for (const bad of [null, "{", "{}", "4"]) assert.deepEqual(readBinders(bad), []);
});
test("care: hearts fill up, and another day counts", () => {
  let all = withDeed({}, "25", "pet", "2026-12-01");
  assert.equal(bondOf(heartsOf(all["25"])), "Just met");
  for (let i = 0; i < 6; i++) all = withDeed(all, "25", "fed", "2026-12-01");
  assert.ok(heartsOf(all["25"]) > 2 && heartsOf(all["25"]) < 3);
  all = withDeed(all, "25", "played", "2026-12-02");
  assert.deepEqual([all["25"].days, all["25"].since, all["25"].last], [2, "2026-12-01", "2026-12-02"]);
  assert.deepEqual(readCare(JSON.stringify(all)), all);
  for (let i = 0; i < 100; i++) all = withDeed(all, "25", "fed");
  assert.equal(bondOf(heartsOf(all["25"])), "Best friends");
  assert.deepEqual(readCare(JSON.stringify({ "a b": all["25"], "7": { pet: -1 } })), {});
});
