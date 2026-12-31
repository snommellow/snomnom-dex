import assert from "node:assert/strict";
import test from "node:test";
import { lookOf, shinyOf, showKind } from "./cardShow";
import { cardShows } from "./cardShows";
import { cardActs } from "./cardActs";

test("shiny cards and crowns have shows, others don't", () => {
  assert.deepEqual(["Shiny Rare", "Shiny Holo Rare", "Double Shiny Rare", "Shiny Ultra Rare", "Crown Rare"].map(showKind), [1, 1, 2, 2, 3]);
  for (const yes of ["Secret Rare", "Rainbow Rare", "Hyper Rare", "Mega Hyper Rare", "Black White Rare", "RGB Rare"]) assert.equal(showKind(yes), 4);
  for (const no of ["Immersive Rare", "Special Illustration Rare", "Special Art Rare", "Common", undefined]) assert.equal(showKind(no), undefined);
});
test("the same model in its other colours", () => assert.equal(shinyOf("https://x/ix/champions/15.webp"), "https://x/ix/champions/shiny/15.webp"));
const all = cardShows(), film = Object.fromEntries([...cardActs()].map(([set, own]) => [set, own.filter((c) => c.act === "film").map((c) => c.number)])), kind = (at: string) => { const [set, number] = at.split("/"); return film[set]?.includes(number) ? "film" : all[set]?.[number]?.kind; };
const are = (want: ReturnType<typeof kind> | undefined, ...cards: string[]) => assert.deepEqual(cards.filter((c) => kind(c) !== want), []);
test("real illustrations among the best are the ones for a movie, and every immersive card", () => {
  are("film", "sv08/238", "swsh7/215", "sm10/199", "sm10/205", "sm11/218", "dc1/6", "g1/RC32", "swsh11tg/TG16", "B2b/085", "A1/280");
  // Until they have one, they show what is done for their rarity.
  for (const [set, own] of Object.entries(film)) for (const number of own) assert.equal(all[set][number].kind, 5, `${set}/${number}`);
});
test("without one among its best, a set has its dearest special illustration for a movie", () => {
  const own = film.sv02;
  assert.equal(own.length, 1);
  assert.ok(Number(own[0]) > 226, own[0]);
});
test("shiny ones, crowns and secret ones have their show wherever they are in the set", () => {
  are(4, "sv10.5b/171", "sv10.5b/172", "sv08/247", "swsh12tg/TG29", "swsh12tg/TG30", "swsh3.5/74", "swsh3.5/79", "xy10/119", "bw1/114", "sm1/142", "swsh9/153", "swsh9/157", "xy7/98", "sv05/193");
  are(3, "C1/217", "B4b/429"); are(2, "B4b/427", "sv04.5/212"); are(1, "sv04.5/131");
});
test("what else is among the best has a small one, and the rest none", () => {
  are(5, "sv02/203", "sv02/226", "sv02/211", "base1/4", "det1/5", "P-A/018");
  are(undefined, "base1/50", "sv02/1", "base5/83x");
});
test("everyone on a card is in it", () => {
  assert.deepEqual(all.sm11["218"].who!.map((w) => w[0]), [79, 54]);
  assert.equal(all.sm12["221"].who!.length, 3);
  assert.equal(all.sm12["226"].who![0][1] > 10000, true);
  assert.ok(Object.values(all.B4b).filter((w) => w.kind === 2).every((w) => w.who!.length === 1));
});
test("gold, rainbow and lines are told apart by the picture", () => {
  const hues = (at: Record<number, number>) => Array.from({ length: 24 }, (_, i) => at[i] ?? 0);
  assert.equal(lookOf("Secret Rare", { hues: hues({ 2: 9, 3: 5, 12: 1 }), dark: .05, colored: .9 }), "gold");
  assert.equal(lookOf("Secret Rare", { hues: hues({ 2: 9, 3: 5 }), dark: .5, colored: .5 }), "lines");
  assert.equal(lookOf("Secret Rare", { hues: hues({ 0: 3, 4: 3, 8: 3, 12: 3, 18: 3 }), dark: .05, colored: .7 }), "rainbow");
  assert.equal(lookOf("Black White Rare", { hues: hues({ 0: 9 }), dark: 0, colored: 1 }), "lines");
});
