import assert from "node:assert/strict";
import { test } from "node:test";
import { feeOf, FEES, someFees } from "./shopFees";

test("every fee has a name of its own that fits its line, and an amount", () => {
  assert.equal(new Set(FEES.map((f) => f.name)).size, FEES.length);
  for (const f of FEES) { assert.ok(f.name.length <= 33, f.name); assert.ok(feeOf(f, 20) > 0, f.name); }
});
test("each checkout has a few different ones", () => {
  for (let i = 0; i < 50; i++) assert.equal(new Set(someFees(3)).size, 3);
  assert.ok(new Set(Array.from({ length: 60 }, () => someFees(3).map((f) => f.name).join())).size > 50);
  assert.equal(feeOf({ name: "x", part: .1 }, 105.99), 10.6);
});
