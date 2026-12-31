import assert from "node:assert/strict";
import test from "node:test";
import { catchThem, caughtIn, caughtList, gamesCaught, readCaught, releaseThem, toggleCaught } from "./caught";

test("saved lists are read back, without what doesn't belong", () => {
  assert.deepEqual(readCaught(JSON.stringify({ "": [1, 1, 4], SwSh: [25, "x", -3, 1.5], Nope: [7], GO: "all" })), { "": [1, 4], SwSh: [25] });
  for (const bad of [null, "", "not json", "[1,2]", "null", "7"]) assert.deepEqual(readCaught(bad), {});
});

test("every Pokédex has its own marks, and the National Dex has them all", () => {
  let all = catchThem({}, "RB", [1, 4]);
  all = catchThem(all, "SV", [4, 906]);
  all = catchThem(all, "", [1, 150]);
  assert.deepEqual([...caughtIn(all, "RB")], [1, 4]);
  assert.deepEqual([...caughtIn(all, "SV")], [4, 906]);
  assert.deepEqual([...caughtIn(all, "")].sort((a, b) => a - b), [1, 4, 150, 906]);
  assert.deepEqual(all[""], [150]);
  assert.deepEqual(gamesCaught(all, 4).map((d) => d.code), ["RB", "SV"]);
});

test("letting go in one game leaves the others; in the National Dex it is everywhere", () => {
  const all = { "": [150], RB: [1, 4], SV: [4] };
  assert.deepEqual(releaseThem(all, "SV", [4]), { "": [150], RB: [1, 4] });
  assert.deepEqual(releaseThem(all, "", [4, 150]), { RB: [1] });
});

test("off and on again puts everything back", () => {
  caughtList.set({ RB: [4], SV: [4, 906] });
  assert.equal(toggleCaught("", 4), false);
  assert.deepEqual(caughtList.get(), { SV: [906] });
  assert.equal(toggleCaught("", 4), true);
  assert.deepEqual(caughtList.get(), { SV: [906, 4], RB: [4] });
  assert.equal(toggleCaught("GO", 4), true);
  assert.equal(toggleCaught("GO", 4), false);
  assert.deepEqual(gamesCaught(caughtList.get(), 4).map((d) => d.code), ["RB", "SV"]);
});
