import assert from "node:assert/strict";
import test from "node:test";
import { packPicture, lookOf } from "./packLook";
import saved from "./tcg-prices.json";

/** A blue pack with a yellow top, on white. */
const drawn = (() => {
  const w = 60, h = 100, data = new Uint8Array(w * h * 4).fill(255);
  for (let y = 10; y < 90; y++) for (let x = 15; x < 45; x++) data.set(y < 30 ? [250, 210, 30, 255] : [30, 60, 200, 255], (y * w + x) * 4);
  return lookOf(data, w, h)!;
})();

test("a pack is found in its photo, and its colour isn't the logo's", () => {
  assert.deepEqual(drawn.box, [0.25, 0.1, 0.5, 0.8]);
  assert.match(drawn.cut!, /^polygon\(/);
  assert.match(drawn.color, /^hsl\(2[23]5 /);
  assert.equal(drawn.wide, undefined);
});

test("a lid that stands up behind a box is cut out with it, without the paper beside it", () => {
  const w = 100, h = 100, data = new Uint8Array(w * h * 4).fill(255), fill = (x0: number, x1: number, y0: number, y1: number) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) data.set([30, 60, 200, 255], (y * w + x) * 4); };
  fill(10, 90, 45, 95); fill(30, 70, 10, 45);
  const corners = (it?: boolean | "lid") => lookOf(data, w, h, it)!.cut!.match(/[\d.]+% [\d.]+%/g)!.map((p) => p.split(" ").map(parseFloat));
  assert.ok(corners("lid").some(([x, y]) => x > 28 && x < 34 && y > 30 && y < 50), "the corner between lid and box");
  assert.ok(!corners(true).some(([x, y]) => x > 28 && x < 34 && y > 30 && y < 50));
});
test("nothing is found in an empty picture", () => assert.equal(lookOf(new Uint8Array(40 * 40 * 4).fill(255), 40, 40), undefined));

test("every saved pack is inside its picture", () => {
  const looks = Object.values((saved as unknown as { looks: Record<string, { box: number[]; color: string }> }).looks);
  assert.ok(looks.length > 150);
  for (const { box: [x, y, w, h], color } of looks) assert.ok(x >= 0 && y >= 0 && x + w <= 1.01 && y + h <= 1.01 && w > 0.3 && h > 0.25 && /^hsl\(\d+ \d+% \d+%\)$/.test(color));
});

test("large photos of packs come smaller, and the others as they are", () => {
  assert.equal(packPicture("https://www.pokepedia.fr/images/a/L%C3%A9.png"), "https://wsrv.nl/?w=500&we&output=webp&q=82&url=www.pokepedia.fr%2Fimages%2Fa%2FL%25C3%25A9.png");
  assert.match(packPicture("https://www.pokepedia.fr/images/thumb/a/ab/B.png/500px-B.png", 1920), /w=1920.*%2Fimages%2Fa%2Fab%2FB\.png$/);
  assert.equal(packPicture("https://tcgplayer-cdn.tcgplayer.com/product/1_400w.jpg"), "https://tcgplayer-cdn.tcgplayer.com/product/1_400w.jpg");
});
