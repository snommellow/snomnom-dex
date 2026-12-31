import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { alignmentName, boosted, builds, champFile, give, left, NO_POINTS, rivalSpeed, runners, statOf, type ChampData, type Six } from "./champions";

const data = JSON.parse(readFileSync("lib/champions.json", "utf-8")) as ChampData;
const garchomp: Six = [108, 130, 95, 80, 85, 102];

test("a stat is what the game makes of it", () => {
  // The same as level 50 with perfect IVs in the main games.
  assert.equal(statOf(garchomp, [32, 0, 0, 0, 0, 0], null, 0), 215);
  assert.equal(statOf(garchomp, [0, 32, 0, 0, 0, 0], { up: 1, down: 3 }, 1), 200);
  assert.equal(statOf(garchomp, [0, 0, 0, 0, 0, 32], { up: 5, down: 3 }, 5), 169);
  assert.equal(statOf(garchomp, NO_POINTS, { up: 5, down: 3 }, 3), 90);
});

test("66 points, 32 in one stat", () => {
  let points = give(NO_POINTS, 1, 99);
  assert.equal(points[1], 32);
  points = give(give(points, 5, 32), 0, 32);
  assert.deepEqual([points[0], left(points)], [2, 0]);
  assert.equal(left(give(points, 1, 10)), 22);
  for (const own of Object.values(data.entries)) for (const e of Object.values(own)) for (const b of builds(e.base)) {
    assert.equal(left(b.points), 0);
    assert.ok(b.alignment.up !== b.alignment.down && b.points.every((n) => n <= 32));
  }
});

test("alignments and speed", () => {
  assert.equal(alignmentName({ up: 5, down: 1 }), "Timid");
  assert.equal(alignmentName({ up: 1, down: 3 }), "Adamant");
  assert.equal(alignmentName(null), "Neutral");
  assert.equal(rivalSpeed(100, "fastest"), 167);
  assert.equal(boosted(167, ["scarf", "tailwind"]), 500);
});

test("everyone has all there is to know", () => {
  assert.ok(Object.keys(data.entries).length >= 254);
  for (const [id, own] of Object.entries(data.entries)) {
    const file = champFile(Number(id), data)!;
    assert.ok(own[""], id);
    for (const e of Object.values(file.entries)) {
      assert.ok(e.moves.length && e.moves.every((m) => file.moves[m]) && e.base.every((n) => n > 0), id);
      assert.ok(e.abilities.length && e.abilities.every((a) => file.abilities[a].says), id);
    }
  }
  assert.equal(runners(data).length, Object.values(data.entries).reduce((n, own) => n + Object.keys(own).length, 0));
  assert.equal(champFile(1, data), undefined);
});
