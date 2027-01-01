import assert from "node:assert/strict";
import { test } from "node:test";
import { bySet, inBag, putIn, readBag, takeOut, together } from "./bag";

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
