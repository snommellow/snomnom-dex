import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { sheetOf, thingsFor, walkersFor, type Decor } from "./shopDecor";
import { genOf } from "./shopGame";

const decor = JSON.parse(readFileSync("lib/shop-decor.json", "utf-8")) as Decor;
const luck = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
test("nothing in a shop is newer than its games", () => {
  const first = (file: string) => Math.min(...Object.entries(decor.items).filter(([, all]) => all.some((i) => i[0] === file)).map(([gen]) => Number(gen)));
  for (let gen = 1; gen <= 9; gen++) for (let s = 1; s < 20; s++) {
    const things = thingsFor(decor, gen, 7, luck(s));
    assert.ok(things.length >= 5, `${gen}: ${things.length}`);
    assert.equal(new Set(things.map((t) => t[0])).size, things.length);
    for (const t of things) assert.ok(first(t[0]) <= gen, t[0]);
    for (const w of walkersFor(decor, gen, 2, luck(s))) assert.ok(w.gen <= gen);
  }
});
test("the artists of those who walk there are known", () => { for (const w of decor.walkers) assert.ok(w.own || w.by.length, String(w.id)); });
test("the first three generations have only what their own games drew, and all of it is there", () => {
  for (const gen of [1, 2, 3]) for (const [file] of decor.items[gen]) assert.ok(file.startsWith(`own/${gen}/`) && existsSync(`public/decor/${file.slice(4)}`), file);
  for (let gen = 4; gen <= 9; gen++) assert.ok(decor.items[gen].every(([file]) => !file.startsWith("own/")));
  for (const w of decor.walkers) if (w.own) assert.ok(existsSync(`public${sheetOf(w)}`), String(w.id));
  for (const gen of [1, 2]) for (let s = 1; s < 9; s++) assert.ok(walkersFor(decor, gen, 3, luck(s)).every((w) => w.own && w.gen === gen));
});
test("a set is of the generation of its day", () => {
  assert.deepEqual([genOf("1999-01-09"), genOf("2004-06-01"), genOf("2023-08-11")], [1, 3, 9]);
});
