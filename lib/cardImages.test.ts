import assert from "node:assert/strict";
import { test } from "node:test";
import { smallCardUrl } from "./cardImages";
import { isPocketCard } from "./pocketapi";
import { pocketDbFormCards, pocketDbImageUrl, pocketDbPokemonCards, pocketDbTrainerCards, type PocketDbCard } from "./pocketdb";

const sets = { sv8: { path: "sv/sv08", digits: 3, missing: ["9"] }, me2pt5: { path: "me/me02.5", digits: 3 }, xyp: { path: "xy/xyp", digits: 3 } };

test("a card from either host gets its smaller picture", () => {
  assert.equal(smallCardUrl("https://images.pokemontcg.io/sv8/49_hires.png", sets), "https://assets.tcgdex.net/en/sv/sv08/049/high.webp");
  assert.equal(smallCardUrl("https://images.scrydex.com/pokemon/me2pt5-276/large", sets), "https://assets.tcgdex.net/en/me/me02.5/276/high.webp");
  assert.equal(smallCardUrl("https://images.pokemontcg.io/xyp/XY57_hires.png", sets), "https://assets.tcgdex.net/en/xy/xyp/XY57/high.webp");
});

test("anything without a smaller picture keeps its original", () => {
  for (const url of [
    "https://images.pokemontcg.io/sv8/9_hires.png",
    "https://images.pokemontcg.io/new1/4_hires.png",
    "https://images.scrydex.com/pokemon/xyp_ja-155/medium",
    "https://assets.tcgdex.net/en/tcgp/A1/280/high.webp",
    "https://raw.githubusercontent.com/PokeAPI/sprites/master/1.png",
  ]) assert.equal(smallCardUrl(url, sets), url);
});

const card = (set: string, number: number, name: string, extra: Partial<PocketDbCard> = {}): PocketDbCard =>
  ({ set, number, name, rarity: "AR", type: "pokemon", element: "colorless", ...extra });

test("Pocket art matches name, rarity and type, newest first", () => {
  const cards = [
    card("A4b", 359, "Farfetch'd"), card("B1", 5, "Farfetch’d"),
    card("B2", 6, "Farfetch'd", { rarity: "S" }), card("B2", 7, "Farfetch'd ex"),
    card("B3", 8, "Farfetch'd", { element: "fighting" }), card("B3", 9, "Galarian Farfetch'd"),
  ];
  assert.deepEqual(pocketDbPokemonCards(cards, "farfetchd", ["normal", "flying"]).map((c) => c.number), [5, 359]);
});

test("a form uses its best Pocket card, and a special illustration beats a newer reprint", () => {
  const cards = [
    card("B3", 180, "Mega Sceptile ex", { rarity: "SR" }), card("B3", 194, "Mega Sceptile ex", { rarity: "SAR" }),
    card("B3", 24, "Mega Sceptile ex", { rarity: "RR" }), card("B4b", 410, "Mega Sceptile ex", { rarity: "SR" }),
    card("B3", 1, "Sceptile", { rarity: "AR" }),
  ];
  assert.deepEqual(pocketDbFormCards(cards, "Mega Sceptile").map((c) => c.number), [194, 410, 180]);
});

test("trainer art uses full-art Supporters, even before their type is listed", () => {
  const cards = [
    card("B4", 191, "Calem", { type: "supporter", rarity: "SR" }), card("B4", 151, "Calem", { type: "supporter", rarity: "U" }),
    card("C2", 106, "Calem", { type: undefined, rarity: "SR" }), card("C2", 9, "Calem", { type: "item", rarity: "SR" }),
  ];
  assert.deepEqual(pocketDbTrainerCards(cards, ["Calem"]).map((c) => c.number), [106, 191]);
});

test("any Pocket set counts, including ones that don't exist yet", () => {
  const image = (set: string, series = "tcgp") => `https://assets.tcgdex.net/en/${series}/${set}/001`;
  for (const set of ["A1", "B3a", "C2", "D1", "SP1"]) assert.equal(isPocketCard({ id: `${set}-001`, image: image(set) }), true, set);
  assert.equal(isPocketCard({ id: "sv08-204", image: image("sv08", "sv") }), false);
  assert.equal(isPocketCard({ id: "P-A-001", image: image("P-A") }), false);
  assert.equal(isPocketCard({ id: "C1-001" }), false);
});

test("a star-rated Pocket promo is full art, a diamond-rated one is not", () => {
  const promos = [card("PROMO-A", 46, "Gible"), card("PROMO-B", 97, "Gible", { rarity: "C" })]
    .map((c) => ({ ...c, element: "fighting" }));
  assert.deepEqual(pocketDbPokemonCards(promos, "gible", ["dragon", "ground"]).map((c) => c.number), [46]);
});

test("Pocket promo sets use their short name in picture links", () => {
  assert.match(pocketDbImageUrl({ set: "PROMO-A", number: 46 }), /\/P-A\/P-A_046_EN_SM\.webp$/);
});
