import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { drawnHeight } from "./stature";
import { dotFor, pictureAt, poseIn, walkerOf, type Walkers } from "./walkers";

const all = JSON.parse(readFileSync("public/walkers.json", "utf-8")) as Walkers;

test("everybody has steps, whoever draws them", () => {
  const pokemon = JSON.parse(readFileSync("lib/pokemon-data.json", "utf-8")) as { id: number }[];
  for (const { id } of pokemon) { const w = walkerOf(all, String(id), id); assert.ok(w?.it.poses.Walk, String(id)); assert.ok(w.it.w > 5 && w.it.h > 5 && w.by.length, String(id)); }
  for (const w of Object.values(all.who)) if (w.own) assert.ok(existsSync(`public/walkers/${w.at}.png`), w.at);
});
test("a form without steps goes as its usual self, and a giant is one", () => {
  const giant = walkerOf(all, all.giants[0], 0)!;
  assert.equal(giant.giant, true);
  assert.equal(giant.it, all.who[all.as[all.giants[0]]]);
  assert.equal(walkerOf(all, "nobody", 25)!.it, all.who[25]);
  assert.equal(walkerOf(all, "nobody", 99999), undefined);
});
test("pictures follow one another, over and over or once", () => {
  assert.deepEqual([0, 7, 8, 17, 18].map((t) => pictureAt([8, 10], t)), [0, 0, 1, 1, 0]);
  assert.deepEqual([0, 17, 18, 99].map((t) => pictureAt([8, 10], t, true)), [0, 1, 1, 1]);
});
test("a pose that is only another one by a second name has that one's file", () => {
  const xml = "<Anims><Anim><Name>Walk</Name><FrameWidth>32</FrameWidth><FrameHeight>40</FrameHeight><Durations><Duration>8</Duration></Durations></Anim><Anim><Name>Eat</Name><CopyOf>Walk</CopyOf></Anim></Anims>";
  assert.deepEqual(poseIn(xml, "Eat"), ["Walk", 32, 40, [8]]);
  assert.equal(poseIn(xml, "Sleep"), undefined);
});
test("the tall ones are taller, and every dot is whole points of the screen", () => {
  const tall = (id: number, metres: number) => { const { it } = walkerOf(all, String(id), id)!; return dotFor(drawnHeight(metres, it), it.h, 2) * it.h; };
  const row = [tall(872, .3), tall(6, 1.7), tall(143, 2.1), tall(95, 8.8)];
  assert.deepEqual(row, row.toSorted((a, b) => a - b));
  assert.ok(row[2] > tall(25, .4) * 1.8, `${row}`);
  for (const fine of [1, 2, 3]) for (const t of [10, 47, 133, 280]) assert.ok(Number.isInteger(Math.round(dotFor(t, 22, fine) * fine * 1e6) / 1e6));
  assert.equal(dotFor(1, 30, 1), 2);
});
