import assert from "node:assert/strict";
import { test } from "node:test";
import data from "./pokemon-data.json";
import photos from "./place-photos.json";
import { bondName, nextOf, pair, readVisit, STAGES, WEATHER, weatherLine, weatherSuits, type Weather } from "./simulation";

const all = new Map((data as unknown as Parameters<typeof nextOf>[0][]).map((p) => [p.id, p]));
const next = (id: number, slug?: string) => nextOf(all.get(id)!, slug, all);

test("a Rare Candy makes of everyone what it should", () => {
  assert.deepEqual(next(4), ["5"]);
  assert.deepEqual(next(6), []);
  assert.equal(next(133).length, 8);
  assert.deepEqual(next(52), ["53"]);
  assert.deepEqual(next(52, "meowth-galar"), ["863"]);
  assert.deepEqual(next(27, "sandshrew-alola"), ["sandslash-alola"]);
  assert.deepEqual(next(3, "venusaur-mega"), []);
  for (const p of all.values()) for (const k of next(p.id)) assert.ok(all.has(Number(k)), `${p.name} ${k}`);
});
test("every place has its picture", () => { for (const s of STAGES) assert.ok((photos.places as Record<string, unknown>)[s], s); });
test("the weather suits some and not others, and there is a line for both", () => {
  assert.equal(weatherSuits(["fire"], "rain"), -1);
  assert.equal(weatherSuits(["water", "ground"], "rain"), 1);
  assert.equal(weatherSuits(["ice"], "snow"), 1);
  for (const w of Object.keys(WEATHER) as Weather[]) for (const t of ["fire", "water", "grass", "dragon"]) { const s = weatherSuits([t], w); if (s) assert.match(weatherLine("Snom", s, w), /^Snom .+[.!]$/); }
});
test("what was saved is read back, and nonsense is not", () => {
  for (const bad of [null, "", "{", "[]", "3", "\"x\""]) assert.equal(readVisit(bad), null);
  const v = readVisit(JSON.stringify({ stage: "x", weather: "toString", who: [{ uid: "a", key: "25", x: 1e9, size: NaN }, { uid: "a", key: "1" }, { uid: "b", key: "1" }, null, 4], blocks: [{ kind: "constructor" }, { kind: "crate", x: 5, y: "z" }], bonds: { "a|b": 99, "a|c": 2, x: 1 }, diary: [{ line: 4 }, { line: "Hi", at: 1 }] }))!;
  assert.equal(v.weather, "clear");
  assert.deepEqual(v.who.map((r) => [r.uid, r.x, r.size]), [["a", 9000, 1], ["b", 400, 1]]);
  assert.deepEqual(v.blocks, [{ kind: "crate", x: 5, y: 0, turn: 0 }]);
  assert.deepEqual(v.bonds, { "a|b": 12 });
  assert.equal(v.diary.length, 1);
  assert.equal(pair("b", "a"), pair("a", "b"));
  assert.equal(bondName(0), null);
});
