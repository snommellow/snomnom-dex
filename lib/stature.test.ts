import assert from "node:assert/strict";
import { test } from "node:test";
import characters from "./characters.json";
import { drawnHeight, stature } from "./stature";

test("whoever is taller stands taller, and everybody can be seen", () => {
  const all = [...new Set(Object.values(characters).map((c) => c.heightM))].sort((a, b) => a - b).map(stature);
  assert.ok(all.every((h, i) => !i || h >= all[i - 1]));
  assert.ok(all[0] >= 36 && all.at(-1)! <= 280);
  assert.ok(Math.abs(stature(2) / stature(1) - 2 ** 0.6) < 0.02 && stature(0.5) < stature(2) * 0.5);
});

test("a round cocoon doesn't look as big as somebody more than twice its height", () => {
  const cocoon = { w: 64, h: 51, full: 2550 }, fighter = { w: 81, h: 95, full: 2900 };
  const looks = (metres: number, s: typeof cocoon) => (Math.sqrt(s.full) * drawnHeight(metres, s)) / s.h;
  assert.ok(looks(0.7, cocoon) < looks(1.9, fighter) * 0.72);
  assert.ok(drawnHeight(0.7, cocoon) < drawnHeight(1.9, fighter) * 0.45);
});

test("wings and long tails don't take up the screen, and it works without knowing how much there is", () => {
  assert.ok((drawnHeight(9.8, { w: 200, h: 40, full: 3000 }) * 200) / 40 <= 340);
  assert.equal(drawnHeight(1, { w: 50, h: 100 }), stature(1));
});
