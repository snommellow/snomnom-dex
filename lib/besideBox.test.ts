import assert from "node:assert/strict";
import test from "node:test";
import { besideBox } from "./besideBox";

const screen = { width: 400, height: 300 };
test("a list drops down, and up when there is no room", () => {
  assert.deepEqual(besideBox({ left: 20, top: 20, width: 100, height: 40 }, { width: 120, height: 100 }, screen), { up: false, room: 226, left: 20, top: 66 });
  const low = besideBox({ left: 20, top: 250, width: 100, height: 40 }, { width: 120, height: 100 }, screen);
  assert.ok(low.up && low.top === 144);
});
test("it is never wider or higher than the screen lets it", () => {
  assert.equal(besideBox({ left: 350, top: 20, width: 40, height: 40 }, { width: 120, height: 50 }, screen).left, 272);
  const long = besideBox({ left: 0, top: 200, width: 40, height: 40 }, { width: 50, height: 900 }, screen);
  assert.ok(long.up && long.top === 8 && long.room === 186);
});
test("a word stands over the middle of its button, or under it at the top", () => {
  assert.deepEqual(besideBox({ left: 100, top: 100, width: 40, height: 40 }, { width: 80, height: 30 }, screen, { over: true, middle: true }), { up: true, room: 86, left: 80, top: 64 });
  assert.equal(besideBox({ left: 100, top: 4, width: 40, height: 40 }, { width: 80, height: 30 }, screen, { over: true, middle: true }).up, false);
});
