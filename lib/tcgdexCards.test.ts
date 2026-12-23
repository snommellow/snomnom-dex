import assert from "node:assert/strict";
import { test } from "node:test";
import { cardIdFromUrl } from "./preserve";
import { ptcgSetId, toBackupCards } from "./tcgdexCards";

const image = (set: string, n: string) => `https://assets.tcgdex.net/en/${set.startsWith("me") ? "me" : "sv"}/${set}/${n}`;
const card = (set: string, n: string, name: string) => ({ id: `${set}-${n}`, localId: n, name, image: image(set, n) });

test("TCGdex set IDs become pokemontcg.io's", () => {
  const ids = ["sv08", "sv10", "sv08.5", "sv10.5b", "sv10.5w", "me02.5", "me06", "30th", "me07"].map(ptcgSetId);
  assert.deepEqual(ids, ["sv8", "sv10", "sv8pt5", "zsv10pt5", "rsv10pt5", "me2pt5", "me6", "me55", "me7"]);
});

test("a TCGdex picture is recognised as the same card, so ruled-out cards stay out", () => {
  assert.equal(cardIdFromUrl(`${image("me02", "100")}/high.webp`), "me2-100");
  assert.equal(cardIdFromUrl(`${image("sv08", "049")}/high.webp`), "sv8-49");
  assert.equal(cardIdFromUrl("https://assets.tcgdex.net/en/tcgp/B3/194/high.webp"), null);
});

test("the backup leaves out cards that could be Tera or have no picture", () => {
  const cards = [
    card("sv08", "204", "Mesprit"), card("sv08.5", "161", "Umbreon ex"), card("me01", "177", "Mega Venusaur ex"),
    { id: "mep-022", localId: "022", name: "Charcadet" },
  ];
  assert.deepEqual(toBackupCards(cards, "Illustration Rare").map((c) => c.id), ["sv8-204", "me1-177"]);
});
