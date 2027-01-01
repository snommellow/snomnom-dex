import assert from "node:assert/strict";
import { test } from "node:test";
import { bagDots, BAG_ART, inSpot, partAt, type BagArt } from "./bagArt";
import { bagOf, BAGS, LOOKS } from "./shopGame";

test("every bag shows another picture for every pocket, and belongs to a look", () => {
  for (const [look, art] of Object.entries(BAG_ART)) {
    assert.ok(BAGS.some((b) => b.look === look), look);
    const all = Object.values(art.frames ?? art.spots ?? {}).map((x) => JSON.stringify(x));
    assert.equal(new Set(all).size, 4, look);
    for (const spot of Object.values(art.spots ?? {})) for (const [x, y] of spot) assert.ok(x >= 0 && x <= art.w && y >= 0 && y <= art.h);
  }
});
test("the looks that come by themselves can all be picked, and the others only then", () => {
  assert.equal(new Set(BAGS.map((b) => b.look)).size, BAGS.length);
  for (const { look } of LOOKS.map(bagOf)) assert.ok(BAGS.some((b) => b.look === look), look);
  assert.ok(BAGS.length > LOOKS.length && !BAGS.some((b) => b.look === "Pt"));
});
test("one of the frames, without what is behind them and in other colours", () => {
  const dot = (...c: number[]) => [...c, 255], a = dot(1, 2, 3), b = dot(9, 9, 9), no = dot(0, 255, 0);
  const art: BagArt = { src: "", w: 2, h: 1, frames: { packs: 0, binder: 1, sets: 0, box: 0 }, clear: ["00ff00"], paint: { "090909": "ff0000" } }, all = { width: 2, data: new Uint8ClampedArray([...a, ...a, ...b, ...no]) };
  assert.deepEqual([...bagDots(art, all, "packs")], [1, 2, 3, 255, 1, 2, 3, 255]);
  assert.deepEqual([...bagDots(art, all, "binder")], [255, 0, 0, 255, 0, 0, 0, 0]);
});
test("a pouch is in its colour before it is open, and is pressed where it is drawn", () => {
  const art: BagArt = { src: "", w: 1, h: 1, frames: { packs: 0, binder: 1, sets: 0, box: 0 }, half: 2 }, all = { width: 1, data: new Uint8ClampedArray([1, 1, 1, 255, 2, 2, 2, 255, 3, 3, 3, 255, 4, 4, 4, 255]) };
  assert.equal(bagDots(art, all, "binder")[0], 2);
  assert.equal(bagDots(art, all, "binder", true)[0], 4);
  assert.ok(inSpot([[0, 0], [4, 0], [4, 4], [0, 4]], 2, 2) && !inSpot([[0, 0], [4, 0], [4, 4], [0, 4]], 5, 2));
});
test("the part of a pocket we have nothing for is grey, and is no pocket when it is pressed", () => {
  const line = (on: number) => [0, 1, 2, 3, 4].flatMap((i) => (i === on ? [200, 0, 0, 255] : [100, 100, 20, 255]));
  const art: BagArt = { src: "", w: 5, h: 1, frames: { packs: 0, binder: 1, sets: 2, box: 3 }, rest: [4] }, all = { width: 5, data: new Uint8ClampedArray([0, 1, 2, 3, 4].flatMap(line)) };
  const seen = bagDots(art, all, "binder");
  assert.deepEqual([...seen.slice(4, 8)], [200, 0, 0, 255]);
  assert.deepEqual([...seen.slice(0, 4)], [100, 100, 20, 255]);
  assert.ok(seen[16] === seen[17] && seen[18] === seen[16] + 6);
  assert.deepEqual([0, 1, 4].map((x) => partAt(art, all, x, 0)), ["packs", "binder", false]);
});
