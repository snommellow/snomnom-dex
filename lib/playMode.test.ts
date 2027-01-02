import assert from "node:assert/strict";
import { test } from "node:test";
import { OPENS, PLAYS } from "./playMode";

test("Adventure opens in the shop and Creative with the books", () => {
  assert.deepEqual(OPENS, { adventure: "shop", creative: "covers" });
  assert.deepEqual(Object.keys(OPENS).sort(), Object.keys(PLAYS).sort());
});
