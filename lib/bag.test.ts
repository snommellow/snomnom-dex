import assert from "node:assert/strict";
import { test } from "node:test";
import { bySet, inBag, inWords, isBox, putIn, readBag, takeOut, together } from "./bag";

test("packs go into the bag and come out of it", () => {
  const two = putIn(putIn({}, "sv10.5b", 0), "sv10.5b", 0), all = putIn(two, "A1", 2);
  assert.equal(inBag(all), 3);
  assert.deepEqual(bySet(all), [{ set: "sv10.5b", packs: [0, 0] }, { set: "A1", packs: [2] }]);
  assert.deepEqual(takeOut(all, "sv10.5b", [0, 0]), { "A1|2": 1 });
  assert.deepEqual(takeOut(all, "neo1", [0]), all);
  assert.deepEqual(takeOut({ "A1|2": 1 }, "A1", [2, 2]), {});
});
test("what was saved is read again, and nothing else", () => {
  assert.deepEqual(readBag(JSON.stringify({ "A1|2": 3, "A1|x": 1, neo1: 4, "neo1|0": -1, "neo2|0": 1.5, "neo3|0": "2" })), { "A1|2": 3 });
  for (const bad of [null, "", "{", "[1]", "3"]) assert.deepEqual(readBag(bad), {});
});
test("what is paid for joins what was there", () => assert.deepEqual(together({ "A1|2": 1 }, { "A1|2": 2, "neo1|0": 1 }), { "A1|2": 3, "neo1|0": 1 }));
test("a box lies in it like a pack, by its number in the shop", () => {
  const all = putIn(putIn(putIn({}, "sv03", 0, 3), "sv03", 501264), "tk-xy-p", 0);
  assert.deepEqual(readBag(JSON.stringify(all)), all);
  assert.deepEqual(bySet(all), [{ set: "sv03", packs: [0, 0, 0, 501264] }, { set: "tk-xy-p", packs: [0] }]);
  assert.deepEqual([isBox(501264), isBox(4)], [true, false]);
  assert.equal(inWords(all, (s) => s.startsWith("tk-")), "3 packs and 2 boxes");
  assert.deepEqual([inWords({}), inWords({ "a|0": 1 }), inWords({ "a|5000": 1 })], ["0 packs", "1 pack", "1 box"]);
  assert.deepEqual(takeOut(all, "sv03", [501264]), { "sv03|0": 3, "tk-xy-p|0": 1 });
});
