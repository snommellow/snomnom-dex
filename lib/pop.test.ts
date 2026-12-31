import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { isBlock, isStrong, POP, popAt, popsOut, type Pops, goOn } from "./pop";

test("full art and shiny cards have somebody cut out, plain ones don't", () => {
  for (const r of ["Illustration Rare", "Special Illustration Rare", "Art Rare", "Super Rare", "Shiny Rare", "Double Shiny Rare", "Ultra Rare", "Mega Hyper Rare"]) assert.ok(popsOut(r), r);
  for (const r of ["Common", "Uncommon", "Rare", "Holo Rare", "Double Rare", undefined]) assert.ok(!popsOut(r), r);
});
test("a rectangle is nobody", () => {
  const dots = (on: (x: number, y: number) => boolean) => Uint8Array.from({ length: POP.w * POP.h }, (_, i) => (on(i % POP.w, Math.floor(i / POP.w)) ? 255 : 0));
  assert.ok(isBlock(dots((x, y) => x > 20 && x < 120 && y > 30 && y < 90)));
  assert.ok(isBlock(dots(() => false)));
  assert.ok(!isBlock(dots((x, y) => (x - 70) ** 2 + (y - 70) ** 2 < 900)));
});
test("every cut-out has its place in a picture of its set", () => {
  const pops = JSON.parse(readFileSync("public/pop/index.json", "utf-8")) as Pops, at = popAt(pops);
  assert.ok(at.size > 9000, String(at.size));
  for (const sheet of new Set([...at.values()].map((c) => c.sheet))) assert.ok(existsSync(`public/pop/${sheet}.webp`), sheet);
  const a = popAt({ x: [["one", POP.across + 1, 10, 60, 1], ["two"], ["three", POP.most + 1, 0, 50, 2]] });
  assert.deepEqual(a.get("one"), { sheet: "x-0", x: POP.w, y: POP.h, top: .1, under: .6, how: 1 });
  assert.equal(a.has("two"), false);
  assert.deepEqual(a.get("three"), { sheet: "x-1", x: POP.w, y: 0, top: 0, under: .5, how: 2 });
});
test("the strong ones of every time are known by their names", () => {
  for (const [name, series] of [["Rayquaza ex", "ex"], ["Entei ☆", "ex"], ["Groudon Star", "ex"], ["Charizard VMAX", "swsh"], ["Lapras V", "swsh"], ["Pikachu & Zekrom GX", "sm"]]) assert.ok(isStrong(name, series), name);
  for (const [name, series] of [["Exeggcute", "sv"], ["Rowlet", "me"], ["Starmie", "base"]]) assert.ok(!isStrong(name, series), name);
});

test("hardly any special card is without somebody who stands out", () => {
  const all = Object.values(JSON.parse(readFileSync("public/pop/index.json", "utf-8")) as Pops).flat(), at = popAt(JSON.parse(readFileSync("public/pop/index.json", "utf-8")) as Pops);
  for (const key of ["pocket-c1-185", "sv6-217", "sv6-174"]) assert.ok(at.get(key)?.how, key);
  // They were left out without a word once: now that would be seen here.
  assert.ok(all.filter((c) => c.length < 2).length < all.length * .01, `${all.filter((c) => c.length < 2).length} of ${all.length}`);
});

test("who was cut off by the attacks goes on softly, and who ends by themselves does not", () => {
  const make = (on: (x: number, y: number) => boolean) => Uint8Array.from({ length: POP.w * POP.h }, (_, i) => (on(i % POP.w, Math.floor(i / POP.w)) ? 255 : 0));
  const cut = make((x, y) => x > 100 && x < 200 && y > 60 && y < 240), was = cut.slice();
  assert.equal(goOn(cut), true);
  let most = 0;
  for (let y = 200; y < POP.h - 1; y++) most = Math.max(most, Math.abs(cut[y * POP.w + 150] - cut[(y + 1) * POP.w + 150]));
  assert.ok(most < 30, `never a line: ${most}`);
  assert.deepEqual(cut.slice(0, 230 * POP.w), was.slice(0, 230 * POP.w));
  assert.equal(cut[380 * POP.w + 150], 0);
  const round = make((x, y) => Math.hypot(x - 144, y - 160) < 70), same = round.slice();
  assert.equal(goOn(round), false); assert.deepEqual(round, same);
});
