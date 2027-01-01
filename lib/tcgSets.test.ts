import assert from "node:assert/strict";
import test from "node:test";
import prices from "./tcg-prices.json";
import saved from "./tcg-sets.json";
import { affords, bookFinder, costs, dollars, money, shortly, faceOfSet, pictureAt, seriesInOrder, shelfOf, showCard, stocked, type TcgSet, type TcgSets, withPicture, twins } from "./tcgSets";

const all = saved as unknown as TcgSets;

test("a card leads to the book of who is on it", () => {
  const find = bookFinder([["psyduck", 54], ["mew", 151], ["mewtwo", 150], ["charizard", 6], ["mr-mime", 122]], ["Misty", "Red", "Erika"]);
  assert.equal(find("Misty's Psyduck"), 54);
  assert.equal(find("Misty's Tears"), "Misty");
  assert.equal(find("Red Card"), undefined);
  assert.equal(find("Mewtwo ex"), 150);
  assert.equal(find("Mew VMAX"), 151);
  assert.equal(find("Dark Charizard"), 6);
  assert.equal(find("Potion"), undefined);
});

test("a picture is in the usual place unless the card says where", () => {
  const set = { id: "sv03.5", series: "sv" };
  assert.equal(pictureAt(set, ["006", "Charizard ex"], true), "https://assets.tcgdex.net/en/sv/sv03.5/006/high.webp");
  assert.equal(pictureAt(set, ["6", "Charizard", "https://images.pokemontcg.io/x/6.png"], true), "https://images.pokemontcg.io/x/6_hires.png");
  assert.equal(pictureAt(set, ["6", "Charizard", ""], false), "");
});

test("every set has cards, a series and a shown face, and Pocket comes first", () => {
  const series = new Set(all.series.map((s) => s.id));
  assert.ok(all.sets.length >= 230);
  assert.equal(new Set(all.sets.map((s) => s.id)).size, all.sets.length);
  for (const s of all.sets) {
    assert.ok(s.cards.length && s.name && series.has(s.series), s.id);
    assert.match(s.day, /^\d{4}-\d\d-\d\d$/, s.id);
    assert.equal(new Set(s.cards.map((c) => c[0])).size, s.cards.length, `${s.id} has a number twice`);
  }
  const { order } = seriesInOrder(all);
  assert.equal(order[0].id, "tcgp");
  assert.equal(order.length, series.size);
});

test("promos and energy cards have shelves of their own, and what is no era stands at the end", () => {
  const rare = prices.sets as unknown as Record<string, { rare?: Record<string, string>; box?: number } | undefined>, on = (s: TcgSet) => shelfOf(s, rare[s.id]?.rare, !!rare[s.id]?.box), { order, bare } = seriesInOrder(all, on);
  assert.equal(order[0].id, "tcgp");
  assert.deepEqual(order.slice(-4).map((s) => s.name), ["Promos", "Energy", "McDonald's", "Bundles"]);
  const eras = order.slice(1, -4).map((s) => s.id);
  assert.equal(eras.at(-1), "base");
  assert.ok(eras.indexOf("sv") < eras.indexOf("swsh") && eras.indexOf("swsh") < eras.indexOf("sm") && eras.indexOf("sm") < eras.indexOf("xy"));
  for (const s of all.sets) { assert.ok(order.some((o) => o.id === on(s)), s.id); if (/\bpromos?\b/i.test(s.name)) assert.equal(on(s), "promo", s.name); if (/ energy$/i.test(s.name)) assert.equal(on(s), "energy", s.name); }
  assert.equal(order.length + bare.length, all.series.length + 2);
  // None of the big sets went along.
  assert.deepEqual(all.sets.filter((s) => on(s) === "promo" && s.series !== "pop" && !/promo/i.test(s.name)).map((s) => s.id).sort(), ["bog", "fut2020", "ru1", "si1", "xya"]);
  // A box with two decks to start with is no expansion of its era.
  assert.equal(on(all.sets.find((s) => s.id === "mfb")!), "tk");
  const next = (name: string, cards: TcgSet["cards"]): TcgSet => ({ id: "n", name, series: "new", day: "2030-01-01", cards });
  assert.equal(shelfOf(next("NEW Black Star Promos", [["1", "Mew"]])), "promo");
  assert.equal(shelfOf(next("New Energies", [["1", "Basic Fire Energy"]])), "energy");
  assert.equal(shelfOf(next("Next Era", [["1", "Mew"], ["2", "Fire Energy"]]), { 1: "Promo", 2: "Common" }), "new");
});

test("a set shows the five cards that go for the most, and only ones with a picture", () => {
  const set: TcgSet = { id: "a", name: "A", series: "s", day: "2026-01-01", top: ["2", "1"], cards: [["1", "One"], ["2", "Two"], ["3", "Three", ""], ["4", "Four"], ["5", "Five"], ["6", "Six"], ["7", "Seven"]] };
  const face = faceOfSet(set, { pack: [9, 5], cards: { "5": 1.5, "4": 20, "3": 900 }, rare: {} }, (n) => (n === "Four" ? "Misty" : undefined));
  assert.deepEqual(face.best.map((r) => r[0]), ["4", "5", "2", "1", "7"]);
  assert.equal(face.count, 7);
  assert.equal(face.packs.length, 1);
  assert.equal(face.price, 5);
  const card = showCard(face, face.best[0]);
  assert.equal(card.who, "Misty");
  assert.equal(card.price, 20);
});

test("a card of the app has no price but how rare it is", () => {
  const set: TcgSet = { id: "A1", name: "A", series: "tcgp", day: "2026-01-01", packs: ["p.webp"], cards: [["001", "One"], ["002", "Two"]] };
  const face = faceOfSet(set, { cards: {}, rare: { "001": "C", "002": "UR" } });
  assert.deepEqual(face.best.map((r) => showCard(face, r).rare), ["Crown Rare", "Common"]);
  assert.deepEqual([dollars(5.6), dollars(1019.67)], ["$5.60", "$1,020"]);
});

test("gold cards have the picture on which one sees what is pressed into them", () => {
  const prices = { cards: {}, rare: { "007": "Mega Hyper Rare", "008": "Rare" } } as unknown as Parameters<typeof withPicture>[1];
  assert.equal(withPicture(["007", "x"], prices, "me02.5")[2], "https://images.scrydex.com/pokemon/me2pt5-7/small");
  assert.equal(withPicture(["007", "x"], prices, "me10")[2], "https://images.scrydex.com/pokemon/me10-7/small");
  assert.equal(withPicture(["008", "x"], prices, "me01")[2], undefined);
});

test("a card gets the picture of the one with its name, not of the one with its number", () => {
  const n = (number: string, name: string) => ({ number, name });
  const out = twins([n("001", "Charizard"), n("002", "Pikachu"), n("003", "Misty")], [n("4", "Charizard"), n("1", "Alakazam"), n("18", "Misty"), n("33", "Pikachu"), n("2", "Blastoise")]);
  assert.deepEqual(out.map((c) => c?.number), ["4", "33", "18"]);
  assert.deepEqual(twins([n("001", "Bulbasaur"), n("002", "Ivysaur")], [n("1", "Bulbasaur"), n("2", "Ivysaur")]).map((c) => c?.number), ["1", "2"]);
});

test("the shelf of the shop has every version in places of its own", () => {
  for (let kinds = 1; kinds <= 12; kinds++) {
    const shelf = stocked(kinds), by = [...shelf].sort((a, b) => a.row - b.row).map((s) => s.kind);
    assert.equal(shelf.length, 30);
    assert.equal(new Set(by).size, kinds);
    assert.deepEqual(by, [...by].sort((a, b) => a - b));
    if (kinds <= 6) for (let i = 0; i < 30; i += 5) assert.equal(new Set(shelf.slice(i, i + 5).map((s) => s.kind)).size, 1);
  }
  assert.deepEqual([0, 5, 10, 15].map((i) => stocked(2)[i].kind), [0, 1, 0, 1]);
});

test("no more packs than one can pay", () => {
  assert.deepEqual([affords(2657, 2500), affords(2400, 2500), affords(1e6, 2500), affords(undefined, 2500), affords(5, undefined)], [1, 0, 30, 30, 30]);
});
test("in Creative a real price can be told in Pokédollars", () => {
  money.told = "real";
  try { assert.deepEqual([dollars(4.29), dollars(1250), costs({ price: .07, guess: 1 }), shortly({ price: 1470 })], ["₽429", "₽125,000", "₽7*", "₽147K"]); money.told = "game"; assert.equal(dollars(3500), "₽3,500"); } finally { money.told = undefined; }
  assert.equal(dollars(4.29), "$4.29");
});
