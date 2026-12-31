import assert from "node:assert/strict";
import test from "node:test";
import { mascotOf, mascotsOf, plainName } from "./mascot";

const card = (id: number | undefined, name: string, rare: string, price?: number, from?: number[]) => ({ id, name, rare, price, from });

test("the one with the most special cards minds the shop, as those cards show it", () => {
  const cards = [card(25, "Pikachu", "Common", 1), card(658, "Greninja", "Rare", 1), card(658, "Mega Greninja ex", "Double Rare", 3), card(658, "Mega Greninja ex", "Special Illustration Rare", 300), card(6, "Charizard ex", "Double Rare", 9), card(undefined, "Misty", "Ultra Rare", 900)];
  assert.deepEqual(mascotOf(cards, 0, { "Mega Greninja": 10294 }), { id: 658, name: "Mega Greninja", look: 10294 });
  assert.equal(mascotOf(cards, 0, {})!.look, 658);
});
test("without special cards it is the dearest, and every pack of the app has its own", () => {
  assert.equal(mascotOf([card(9, "Blastoise", "Holo Rare", 90), card(6, "Charizard", "Holo Rare", 400)], 0, {})!.id, 6);
  const app = [card(6, "Charizard ex", "Double Rare", undefined, [0]), card(150, "Mewtwo ex", "Double Rare", undefined, [1]), card(1, "Bulbasaur", "Common", undefined, [0, 1])];
  assert.deepEqual([0, 1].map((p) => mascotOf(app, p, {})!.id), [6, 150]);
  assert.equal(mascotOf([card(undefined, "Potion", "Common")], 0, {}), undefined);
});
test("a name without whose it is and what kind of card", () => {
  for (const [from, to] of [["Team Rocket's Mewtwo ex", "Mewtwo"], ["M Charizard-EX", "Mega Charizard"], ["Umbreon VMAX", "Umbreon"], ["Mega Charizard X ex", "Mega Charizard X"], ["Dark Raichu", "Raichu"], ["Farfetch'd", "Farfetch'd"], ["Porygon-Z", "Porygon-Z"], ["Ho-Oh ex", "Ho-Oh"], ["Alolan Exeggutor ex", "Alolan Exeggutor"], ["Pikachu", "Pikachu"]]) assert.equal(plainName(from), to);
});
test("others take turns with it, each once", () => {
  const cards = [card(658, "Mega Greninja ex", "Special Illustration Rare", 300), card(658, "Greninja", "Rare", 1), card(6, "Charizard ex", "Double Rare", 9), card(25, "Pikachu ex", "Double Rare", 5), card(1, "Bulbasaur", "Common", 1)];
  const all = mascotsOf(cards, 0, { "Mega Greninja": 10294 });
  assert.deepEqual(all.map((m) => m.id), [658, 6, 25]); assert.equal(all[0].look, 10294);
});
