import assert from "node:assert/strict";
import test from "node:test";
import { landing } from "./cardFloor";

const middle = () => .5;
test("a card comes down on the side it was thrown to, further when it was thrown harder", () => {
  assert.ok(landing(1, 0, .5, middle).x > 55 && landing(-1, 0, .5, middle).x < 45);
  assert.ok(landing(1, 0, 2, middle).x > landing(1, 0, .5, middle).x);
  assert.ok(landing(0, -1, 1, middle).z < landing(0, 1, 1, middle).z);
});
test("it always stays on the floor", () => {
  for (const c of [0, 1]) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]]) { const at = landing(x, y, 99, () => c); assert.ok(at.x >= 7 && at.x <= 93 && at.z >= 12 && at.z <= 88); }
});
