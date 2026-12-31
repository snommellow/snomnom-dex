import assert from "node:assert/strict";
import test from "node:test";
import { artOf, frontOf, isScenery } from "./scenery";
import { treasuresOf } from "./seriesLand";
import { sceneryKeys } from "./sceneryKeys";
import { tcgShelf } from "./tcgShelf";

test("only illustrations from edge to edge", () => {
  for (const yes of ["Illustration Rare", "Special Illustration Rare", "Art Rare", "Special Art Rare"]) assert.ok(isScenery(yes), yes);
  for (const no of ["Crown Rare", "Immersive Rare", "RGB Rare", "Mega Hyper Rare", "Common", undefined]) assert.ok(!isScenery(no), String(no));
  assert.ok(isScenery("Promo", true) && !isScenery("Secret Rare", true));
});
test("a set takes its best illustrations, and without them cards that aren't gold", () => {
  const names = (list: string[]) => { const { art, edge } = artOf(list.map((rare, i) => ({ name: `${i}`, rare }))); return [art.map((c) => c.rare).join(), edge]; };
  assert.deepEqual(names(["Crown Rare", "Super Rare", "Art Rare", "Special Art Rare"]), ["Special Art Rare,Art Rare,Super Rare", 2]);
  assert.deepEqual(names(["Hyper Rare", "Common"]), ["Common,Hyper Rare", 0]);
  assert.equal(artOf([{ name: "Mew", rare: "Art Rare" }, { name: "Mew", rare: "Art Rare" }]).art.length, 1);
});
test("the sets and series themselves", () => {
  const { sets, series } = tcgShelf(), of = (id: string) => sets.find((s) => s.id === id)!;
  assert.ok(sets.filter((s) => !s.art).length < 10);
  // Giratina in gold is the best of the one, and Mew in one colour of the other.
  assert.ok(of("C1").edge === 3 && !of("C1").art!.some((r) => r[0] === of("C1").best[0][0]));
  assert.ok(of("30th").art!.every((r) => /^\d+$/.test(r[0])));
  for (const id of ["tcgp", "me", "sv"].filter((x) => series.some((s) => s.id === x))) {
    const { cards } = treasuresOf(sets.filter((s) => s.series === id));
    assert.equal(cards.length, 3);
    assert.ok(cards.every((c) => !/crown|immersive|rgb/i.test(c.rare ?? "") && !/^[BGR]$/.test(c.number)), cards.map((c) => c.name + c.number).join());
  }
  const keys = sceneryKeys();
  assert.ok(keys.length > 1000 && new Set(keys).size === keys.length);
});

test("on the front of a set is the Pokémon it is about", () => {
  const card = (name: string, rare: string, more = {}) => ({ name, rare, ...more }), is = (who: string) => (name: string) => name.startsWith(who);
  // Its own full art before the illustration of another, and of its own the finest.
  assert.equal(frontOf([card("Eevee", "Illustration Rare"), card("Charizard ex", "Ultra Rare"), card("Charizard ex", "Special Illustration Rare")], is("Charizard"))!.card.rare, "Special Illustration Rare");
  // Gold is not art from edge to edge.
  assert.deepEqual(frontOf([card("Mew", "Hyper Rare"), card("Slowpoke", "Illustration Rare")], is("Mew")), { card: card("Slowpoke", "Illustration Rare"), whole: true });
  // In the app: the ex one can walk into, a Mega first.
  assert.equal(frontOf([card("Rotom ex", "Immersive Rare"), card("Mega Rayquaza ex", "Immersive Rare"), card("Raichu", "Art Rare")], is("Rotom"))!.card.name, "Mega Rayquaza ex");
  // Old ones have a frame, and one without a picture is never chosen.
  assert.deepEqual(frontOf([card("Charizard", "Holo Rare", { seen: false }), card("Blastoise", "Holo Rare")], is("Charizard")), { card: card("Blastoise", "Holo Rare"), whole: false });
  assert.equal(frontOf([]), undefined);
});
