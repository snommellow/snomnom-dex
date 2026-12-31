import assert from "node:assert/strict";
import test from "node:test";
import { edgesOf, FRAME, frameOf, frameScore, hasFrame } from "./frame";
import type { Box } from "./foil";

const BOX: Box = [.09, .14, .912, .502];
/** A card with a picture in a frame there, and something else in the picture on each. */
const card = (seed: number, box?: Box) => {
  const { w, h } = FRAME, dots = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const inside = box && x > box[0] * w && x < box[2] * w && y > box[1] * h && y < box[3] * h, v = !box || inside ? 90 + 40 * Math.sin((x + seed * 37) / 23) * Math.cos((y + seed * 53) / 31) : 235;
    dots.fill(v, (y * w + x) * 3, (y * w + x) * 3 + 3);
  }
  return edgesOf(dots);
};
test("a frame is seen, and a picture from edge to edge has none", () => {
  assert.ok(hasFrame(card(1, BOX), BOX));
  assert.ok(!hasFrame(card(1), BOX));
  assert.ok(frameScore(card(2, BOX), BOX) > frameScore(card(2, BOX), [.12, .2, .88, .56]));
});
test("the frame of a set is measured on its cards", () => {
  const found = frameOf(Array.from({ length: 8 }, (_, i) => card(i, BOX)), [.081, .142, .922, .517])!;
  found.forEach((n, i) => assert.ok(Math.abs(n - BOX[i]) < .008, `${found}`));
  assert.equal(frameOf(Array.from({ length: 3 }, (_, i) => card(i, BOX)), BOX), undefined);
});
