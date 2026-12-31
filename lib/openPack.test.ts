import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { chanceOf, chancesOf, hopeOf, isHit, kindsOf, openPack, ruleOf, tierOf } from "./openPack";
import { ODDS } from "./packOdds";
import { packsWith, type TcgPrices } from "./tcgPrices";
import { faceOfSet, plusOf, rareName, type ShownCard, type TcgSets } from "./tcgSets";

const read = (f: string) => JSON.parse(readFileSync(`lib/${f}`, "utf-8"));
const { sets } = read("tcg-sets.json") as TcgSets, prices = (read("tcg-prices.json") as TcgPrices).sets;
const cardsOf = (id: string): ShownCard[] => {
  const s = sets.find((x) => x.id === id)!, set = faceOfSet(s, prices[id]);
  return s.cards.map(([number, name]) => ({ set, number, name, thumb: "", url: `${id} ${number}`, rare: rareName(prices[id]?.rare[number]) ?? prices[id]?.rare[number], from: prices[id]?.from?.[number] }));
};

const withMore = (id: string) => { const plus = plusOf(sets.find((x) => x.id === id)!, sets); return [...cardsOf(id), ...(plus ? cardsOf(plus) : [])]; };
test("every pack of every set is full, with cards of that set or the one that comes along", () => {
  let open = 0;
  for (const s of sets) {
    const cards = withMore(s.id), rule = ruleOf(cards);
    if (!rule) continue;
    open++;
    const sizes = new Set(rule.sorts.map((x) => x.slots.length));
    for (let i = 0; i < 20; i++) assert.ok(sizes.has(openPack(cards, rule).length), s.id);
    for (const { slots } of rule.sorts) for (const slot of slots) { assert.ok(slot.length, s.id); assert.ok(slot.slice(0, -1).reduce((n, [, share]) => n + share, 0) <= 100.01, `${s.id}: more than there is`); }
  }
  assert.ok(open > 125, `${open} sets have packs to open`);
});
test("a set in the list of odds is one that can be opened", () => {
  for (const id of Object.keys(ODDS)) assert.equal(ruleOf(withMore(id))?.by, "counted", id);
});
test("what the page says is what comes out", () => {
  for (const id of ["A4", "sv08", "xy9", "swsh4.5"]) {
    const cards = withMore(id), rule = ruleOf(cards)!, kinds = kindsOf(cards), said = chancesOf(cards, rule), N = 12_000, got = new Map<string, number>();
    for (let i = 0; i < N; i++) for (const k of new Set(openPack(cards, rule, 0).map((c) => kinds.get(c)!))) got.set(k, (got.get(k) ?? 0) + 1);
    for (const kind of ["Double Rare", "Ultra Rare", "Holo Rare", "Illustration Rare"]) { const there = said.find((c) => c.kind === kind); if (there) assert.ok(Math.abs(there.share - (got.get(kind) ?? 0) / N) < .015, `${id} ${kind}`); }
  }
  const cards = withMore("sv08"), rule = ruleOf(cards)!, special = cards.filter((c) => c.rare === "Special Illustration Rare");
  assert.ok(Math.abs(chanceOf(special[0], cards, rule) - 1 / 87 / special.length) < 1e-4);
  assert.ok(hopeOf(cards, rule) > .1 && hopeOf(cards, rule) < .3);
});
test("full arts are told from the plain ex, which the shop is not", () => {
  const cards = withMore("xy4"), kinds = kindsOf(cards), of = (n: string) => kinds.get(cards.find((c) => c.number === n)!);
  assert.deepEqual([of("34"), of("114"), of("117")], ["Ultra Rare", "Full Art", "Full Art"]);
});
test("a pack of the app holds only what is in that one, as often as the app says", () => {
  const cards = cardsOf("A1"), rule = ruleOf(cards)!, N = 40_000;
  assert.equal(rule.by, "app");
  let crowns = 0, arts = 0;
  for (let i = 0; i < N; i++) for (const c of openPack(cards, rule, 1)) { assert.ok(c.from!.includes(1)); if (c.rare === "Crown Rare") crowns++; if (c.rare === "Art Rare") arts++; }
  assert.ok(Math.abs(arts / N - .1286) < .012, `${arts / N}`);
  assert.ok(crowns / N < .006 && crowns > 0);
});
test("the newest printed sets: an illustration rare in about one of nine", () => {
  const id = sets.filter((s) => s.series === "me" && ODDS[s.id]).at(-1)!.id, cards = cardsOf(id), rule = ruleOf(cards)!, N = 20_000;
  let found = 0;
  for (let i = 0; i < N; i++) found += openPack(cards, rule).filter((c) => c.rare === "Illustration Rare").length;
  assert.equal(rule.by, "counted");
  assert.ok(Math.abs(found / N - 1 / 9) < .015, `${found / N}`);
});
test("printed promos have no packs, and plain cards are no surprise", () => {
  assert.equal(ruleOf(cardsOf("svp")), undefined);
  assert.equal(ruleOf(withMore("tk-xy-sy")), undefined, "a trainer kit is no matter of luck");
  assert.ok(isHit("Ultra Rare") && !isHit("Common") && !isHit(undefined));
});
test("the app's packs go by the names of their pictures", () => {
  assert.deepEqual(packsWith(["Mega Blaziken"], ["x/Mega%20Altaria.webp", "x/Mega%20Blaziken.webp"]), [1]);
  assert.deepEqual(packsWith(["Dual Fusion Pikachu"], ["x/mega_mewtwo_x.png", "x/pikachu.png"]), [1]);
  assert.deepEqual(packsWith(["Ho-Oh"], ["x/Ho-Oh.webp", "x/Lugia.webp"]), [0]);
});

test("how good a card is", () => {
  assert.deepEqual(["Common", "Rare", "Double Rare", "Illustration Rare", "Super Rare", "Special Illustration Rare", "Crown Rare", undefined].map(tierOf), [0, 0, 1, 2, 2, 3, 3, 0]);
});

test("the small packs have as many cards as in one's hand", () => {
  const size = (id: string) => openPack(withMore(id), ruleOf(withMore(id))!, 0).length;
  assert.deepEqual(["2021swsh", "2023sv", "pop3", "dv1", "SP1", "P-A", "30th", "cel25"].map(size), [4, 4, 2, 5, 1, 1, 5, 4]);
  for (let i = 0; i < 40; i++) { const cards = cardsOf("2023sv"), kinds = kindsOf(cards); assert.equal(openPack(cards, ruleOf(cards)!).filter((c) => kinds.get(c) === "Holo").length, 1); }
  for (let i = 0; i < 40; i++) assert.ok(openPack(cardsOf("P-A"), ruleOf(cardsOf("P-A"))!, 2)[0].from!.includes(2));
});
test("the cards that come along in another set's packs can be pulled there", () => {
  for (const [id, plus] of [["30th", "30th-c"], ["cel25", "cel25cc"], ["ex10", "exu"], ["swsh9", "swsh9tg"], ["sm115", "sma"]]) {
    assert.equal(plusOf(sets.find((s) => s.id === id)!, sets), plus);
    const cards = withMore(id), rule = ruleOf(cards)!, theirs = cards.filter((c) => c.set.id === plus);
    assert.ok(theirs.length && theirs.every((c) => chanceOf(c, cards, rule) > 0), id);
  }
});
test("gold stars are in their packs", () => {
  for (const id of ["ex7", "ex8", "ex10", "ex11", "ex13", "ex14"]) { const cards = withMore(id), rule = ruleOf(cards)!, stars = cards.filter((c) => /[☆★]| Star$/.test(c.name)); assert.ok(stars.length && stars.every((c) => chanceOf(c, cards, rule) > 0), id); }
});
