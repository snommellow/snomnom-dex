import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { berryStrength, helpsEvery, rankNumber, rankOf, sleepFile, sleepPicture, slots, SPECIALTIES, type SleepData } from "./sleep";

const data = JSON.parse(readFileSync("lib/sleep.json", "utf-8")) as SleepData;
const all = Object.values(data.entries).flatMap((own) => Object.values(own));

test("ranks go from Basic 1 to Master 20", () => {
  assert.deepEqual([1, 5, 6, 15, 16, 35].map((n) => Object.values(rankOf(n)).join(" ")), ["Basic 1", "Basic 5", "Great 1", "Ultra 5", "Master 1", "Master 20"]);
  for (let n = 1; n <= 35; n++) assert.equal(rankNumber(Object.values(rankOf(n)).join(" ")), n);
  assert.equal(rankNumber("Great 9"), undefined);
});

test("helpers get faster with their level and when rested", () => {
  const bulbasaur = data.entries[1][""];
  assert.equal(helpsEvery(bulbasaur, 1, false), 4400);
  assert.ok(helpsEvery(bulbasaur, 50, false) < 4400);
  assert.equal(helpsEvery(bulbasaur, 1, true), 1980);
  assert.equal(berryStrength(30, 1), 30);
  assert.ok(berryStrength(30, 60) > berryStrength(30, 30));
});

test("each slot can only hold what its level allows", () => {
  const [first, second, third] = slots(data.entries[1][""]);
  assert.deepEqual(first.picks, [{ item: "honey", count: 2 }]);
  assert.deepEqual(second.picks.map((p) => p.count), [5, 4]);
  assert.deepEqual(third.picks.map((p) => p.count), [7, 7, 6]);
});

test("everything an entry points at is there", () => {
  assert.ok(all.length >= 239);
  for (const e of all) {
    assert.ok(SPECIALTIES.includes(e.good) && data.berries[e.type] && data.skills[e.skill], JSON.stringify(e).slice(0, 80));
    assert.ok(e.every > 0 && e.carry > 0 && e.finds.length > 0 && e.styles.length > 0);
    for (const [item] of e.finds) assert.ok(data.items[item], item);
    assert.equal(new Set(e.styles.map((s) => s.name)).size, e.styles.length);
    for (const s of e.styles) {
      assert.ok(s.stars >= 1 && s.stars <= 5);
      for (const [island, rank] of Object.entries(s.from)) assert.ok(data.islands[Number(island)] && rank >= 1 && rank <= 35);
    }
  }
  for (const i of data.islands) assert.ok(i.ranks.length === 35 && i.ranks.every((n, k) => !k || n > i.ranks[k - 1]), i.name);
  for (const s of Object.values(data.skills)) assert.equal(s.says.includes("{n}"), !!s.levels, s.name);
});

test("a book only carries its own part", () => {
  const file = sleepFile(2, [1, 2, 3], data)!;
  assert.deepEqual(Object.keys(file.berries), ["grass"]);
  assert.match(file.ways[3], /Candy/);
  assert.equal(sleepFile(1010, [1010], data), undefined);
  assert.match(sleepPicture("6/6f/Sprite_0001_Sleep.png", 300), /thumb\/6\/6f\/Sprite_0001_Sleep\.png\/300px-Sprite_0001_Sleep\.png$/);
});
