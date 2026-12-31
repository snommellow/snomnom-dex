import assert from "node:assert/strict";
import { test } from "node:test";
import { giftLeft, giftTaken, surpriseOf, weightOf } from "./gift";
import { NEW_WALLET, readWallet } from "./wallet";

test("each gift is there once a day, not with the clock set back", () => {
  const one = giftTaken(NEW_WALLET, "2026-12-25", "pick");
  assert.ok(!giftLeft(one, "2026-12-25", "pick") && giftLeft(one, "2026-12-25", "surprise"));
  const both = giftTaken(one, "2026-12-25", "surprise");
  assert.ok(!giftLeft(both, "2026-12-25", "surprise") && !giftLeft(both, "2026-12-24", "pick"));
  assert.ok(giftLeft(both, "2026-12-26", "pick") && giftLeft(both, "2026-12-26", "surprise"));
  assert.deepEqual(readWallet(JSON.stringify(both)).gifts, both.gifts);
});
test("the surprise is the same all day, and seldom a dear or wanted pack", () => {
  const packs = [...Array.from({ length: 40 }, (_, i) => ({ id: `${i}`, coins: 2000, real: 4 })), { id: "prismatic", coins: 4000, real: 18 }, { id: "old", coins: 2500, real: 500 }], times: Record<string, number> = {};
  for (let d = 0; d < 20_000; d++) { const { id } = surpriseOf(packs, d)!.pack; times[id] = (times[id] ?? 0) + 1; }
  assert.equal(surpriseOf(packs, 7)!.pack, surpriseOf(packs, 7)!.pack);
  assert.ok(weightOf(packs[40]) < .05 && weightOf(packs[41]) < .02 && weightOf(packs[41]) > .001);
  assert.ok((times.prismatic ?? 0) < 40 && (times.old ?? 0) < 20 && times["3"] > 350 && times["3"] < 650, JSON.stringify(times));
  assert.equal(surpriseOf([], 1), undefined);
});
