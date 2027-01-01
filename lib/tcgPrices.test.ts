import assert from "node:assert/strict";
import test from "node:test";
import savedPrices from "./tcg-prices.json";
import savedSets from "./tcg-sets.json";
import { plainPrice, pricesOf, type Group, type TcgPrices, rareOf } from "./tcgPrices";
import type { TcgSet, TcgSets } from "./tcgSets";

const price = (productId: number, marketPrice: number | null, subTypeName = "Holofoil") => ({ productId, marketPrice, subTypeName });
const card = (productId: number, name: string, number?: string) => ({ productId, name, extendedData: number ? [{ name: "Number", value: number }, { name: "Rarity", value: "Rare" }] : [] });

test("the price is of a plain copy", () => {
  assert.equal(plainPrice([price(1, 9, "Reverse Holofoil"), price(1, 2, "Normal")]), 2);
  assert.equal(plainPrice([price(1, 900, "1st Edition Holofoil"), price(1, 90, "Unlimited Holofoil")]), 90);
  assert.equal(plainPrice([price(1, 3, "Reverse Holofoil"), price(1, null)]), 3);
  assert.equal(plainPrice([price(1, null)]), undefined);
});

test("a set nobody has seen before finds its own list, pack and prices", () => {
  const set = (id: string, name: string, cards: string[]): TcgSet => ({ id, name, series: "x", day: "2030-01-01", cards: cards.map((c, i) => [String(i + 1).padStart(3, "0"), c]) });
  const groups: Group[] = [
    { name: "XX01: Brand New", products: [card(1, "Eevee - 001/002", "001/002"), card(2, "Eevee (Poke Ball Pattern)", "001/002"), card(3, "Mew ex", "002/002"), card(4, "Brand New Booster Pack"), card(5, "Code Card - Brand New Booster Pack"), card(6, "Brand New Booster Pack Art Bundle [Set of 4]")], prices: [price(1, 1), price(2, 50), price(3, 200), price(4, 6), price(5, 1)] },
    { name: "Another", products: [card(7, "Eevee", "001/001")], prices: [price(7, 99)] },
  ];
  const found = pricesOf([set("n1", "Brand New", ["Eevee", "Mew ex"]), set("n2", "Unlisted", ["Snom"])], groups);
  assert.deepEqual(found.n1.cards, { "001": 1, "002": 200 });
  assert.deepEqual(found.n1.pack, [4, 6]);
  assert.equal(found.n2, undefined);
});

test("a set whose cards have no number on the list goes by their names", () => {
  const set: TcgSet = { id: "b1", name: "First Steps", series: "x", day: "2030-01-01", cards: [["1", "Snom", ""], ["2", "Grass Energy", ""], ["3", "Potion", ""]] }, shown = {};
  const list = (p: ReturnType<typeof card>) => ({ ...p, imageCount: 1 });
  const found = pricesOf([set], [{ name: "First Steps", products: [list(card(1, "Snom (Blue Border)")), list(card(2, "Snom")), list(card(3, "Basic Grass Energy")), list({ ...card(4, "Potion (Snom)"), extendedData: [{ name: "Rarity", value: "Unconfirmed" }] }), list(card(5, "First Steps [Snom & Frosmoth]"))], prices: [price(1, 9), price(2, 1), price(3, 2)] }], shown);
  assert.deepEqual(shown, { b1: { 1: 2, 2: 3, 3: 4 } });
  assert.deepEqual(found.b1.cards, { 1: 1, 2: 2 });
  assert.equal(found.b1.box, 5);
});

test("nearly every printed card has a price, and every card of the app its rarity", () => {
  const { sets } = savedSets as unknown as TcgSets, { sets: prices } = savedPrices as unknown as TcgPrices;
  const share = (of: TcgSet[], key: "cards" | "rare") => of.reduce((n, s) => n + s.cards.filter((c) => prices[s.id]?.[key][c[0]]).length, 0) / of.reduce((n, s) => n + s.cards.length, 0);
  assert.ok(share(sets.filter((s) => s.series !== "tcgp"), "cards") > 0.95);
  assert.ok(share(sets.filter((s) => s.series === "tcgp"), "rare") > 0.95);
});

test("a card the shop says nothing about is as rare as it looks", () => {
  assert.equal(rareOf(["106", "Latios ☆"]), "Ultra Rare");
  assert.equal(rareOf(["111", "Groudon Star"]), "Ultra Rare");
  assert.equal(rareOf(["H01", "Alakazam"]), "Holo Rare");
  assert.equal(rareOf(["32", "Drowzee"], "Uncommon", "Uncommon"), "Uncommon");
  assert.equal(rareOf(["32", "Drowzee"], "Uncommon", "Rare"), undefined);
  assert.equal(rareOf(["32", "Starmie"]), undefined);
});
