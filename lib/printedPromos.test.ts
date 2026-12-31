import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { isFullArt, promoImageUrl, promoSetIds, promosNamed } from "./printedPromos";

// A card-sized picture: illustration on top, and below it either a plain panel or more illustration.
function cardImage(panel: boolean): Promise<Buffer> {
  const width = 120, height = 168;
  const data = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const plain = panel && y > height / 2;
      data.set(plain ? [120, 190, 230] : [(x * 9) % 256, (y * 7) % 256, (x * y) % 256], (y * width + x) * 3);
    }
  }
  return sharp(data, { raw: { width, height, channels: 3 } }).png().toBuffer();
}

test("a plain text panel means bordered, illustration behind the text means full art", async () => {
  assert.equal(await isFullArt(await cardImage(true)), false);
  assert.equal(await isFullArt(await cardImage(false)), true);
});

test("promo sets are judged from Scarlet & Violet on, including future ones, newest first", () => {
  const sets = [
    { id: "swshp", name: "SWSH Black Star Promos" }, { id: "svp", name: "SVP Black Star Promos" },
    { id: "P-A", name: "Promos-A" }, { id: "mep", name: "MEP Black Star Promos" }, { id: "xxp", name: "XX Black Star Promos" },
  ];
  assert.deepEqual(promoSetIds(sets), ["xxp", "mep", "svp"]);
});

test("only the plain Pokémon's promos count, with TCGdex's picture first", () => {
  const cards = ["Zarude", "Zarude ex", "Team Rocket's Zarude"].map((name) => ({ set: "mep", number: "088", name }));
  assert.deepEqual(promosNamed(cards, "zarude").map((c) => c.name), ["Zarude"]);
  assert.match(promoImageUrl(cards[0]), /\/MEP\/MEP_088_R_EN\.png$/);
  assert.equal(promoImageUrl({ ...cards[0], image: "https://assets.tcgdex.net/en/sv/svp/097" }), "https://assets.tcgdex.net/en/sv/svp/097/high.webp");
});
