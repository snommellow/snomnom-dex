import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { boxOf, finishOf, FINISHES, foilAt, foilKey, foilsOf, patternOf, reverseOf, rows, trainerBoxOf, within, type Foils } from "./foil";

const is = (series: string, rare: string, sold: string[], more = {}) => finishOf({ id: `${series}1`, series, rare, sold, ...more });
test("a card has the foil it is sold with", () => {
  assert.equal(is("sv", "Common", ["Normal"]), "n");
  assert.equal(is("sv", "Common", ["Normal", "Reverse Holofoil"]), "r");
  assert.equal(is("sv", "Rare", ["Holofoil", "Reverse Holofoil"]), "h");
  assert.equal(is("base", "Holo Rare", ["1st Edition Holofoil", "Unlimited Holofoil"]), "h");
  assert.equal(is("base", "Rare", ["1st Edition", "Unlimited"]), "n");
  assert.equal(finishOf({ id: "ex13", series: "ex", rare: "Uncommon", sold: ["Normal", "Reverse Holofoil"] }), "i");
});
test("the special ones go by their rarity", () => {
  assert.equal(is("sv", "Double Rare", ["Holofoil"]), "w");
  assert.equal(is("swsh", "Ultra Rare", ["Holofoil"]), "w");
  assert.equal(is("swsh", "Ultra Rare", ["Holofoil"], { full: true }), "t");
  assert.equal(is("sv", "Special Illustration Rare", ["Holofoil"]), "t");
  assert.equal(is("me", "Mega Hyper Rare", ["Holofoil"]), "g");
  assert.equal(is("sv", "Shiny Rare", ["Holofoil"]), "s");
  assert.equal(is("tcgp", "C", []), "n");
  assert.equal(is("tcgp", "UR", []), "g");
  assert.equal(is("swsh", "Something New", ["Holofoil"]), "h");
});
test("the lists are short, and nothing is lost in them", () => {
  assert.equal(rows(["3", "1", "2", "7", "tg01", "9", "10"]), "1-3,7,9-10,tg01");
  assert.ok(within("1-3,7,tg01", "2") && within("1-3,7,tg01", "tg01") && !within("1-3,7,tg01", "4") && !within("1-30", "tg1"));
  const foils = foilsOf([{ key: "ex13-107", pattern: patternOf({ id: "ex13", series: "ex" }), series: "ex", finish: "h" }, { key: "ex13-5", pattern: "cosmos", series: "ex", finish: "n" }]);
  assert.equal(foilAt(foils, "ex13-107")?.pattern, "cosmos");
  assert.equal(foilAt(foils, "ex13-5"), undefined);
  assert.equal(foilAt(foils, "https://x/a.png"), undefined);
});

test("the drawing counts the finishes as the list does", () => {
  // In components/holo.ts: 3 is a strong card, foil all over; 4 an old reverse one, foil on the picture only.
  assert.deepEqual([..."nhrwitgsax"].map((f) => FINISHES.indexOf(f)), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const text = readFileSync("components/holo.ts", "utf-8");
  assert.match(text, /if\(kind==4\)\{ float g=print_/);
  assert.match(text, /else if\(kind==3\)\{ s=\.55/);
});
test("what is printed in a reverse one goes by the set", () => {
  const of = (id: string, series: string) => reverseOf({ id, series });
  assert.deepEqual([of("ex9", "ex"), of("ex8", "ex"), of("bw3", "bw"), of("sm1", "sm"), of("swsh1", "swsh"), of("sv01", "sv"), of("me02.5", "me"), of("lc", "lc")], ["balls", "wheels", "mix", "rows", "arrows", "pebbles", "big", "burst"]);
});
test("a trainer has another frame than a Pokémon, and a reprint its own", () => {
  assert.notDeepEqual(trainerBoxOf({ id: "bw3", series: "bw" }), boxOf({ id: "bw3", series: "bw" }));
  const foils = { "me55c": { pattern: "sheen", series: "me", is: { h: "1-9" }, box: [0, 0, 1, 1], boxes: [["4", [.1, .1, .9, .5]]] } } as unknown as Foils;
  assert.deepEqual(foilAt(foils, "me55c-4")?.box, [.1, .1, .9, .5]);
  assert.deepEqual(foilAt(foils, "me55c-5")?.box, [0, 0, 1, 1]);
});
test("a card there is only the shop's photo of has its foil too", () => {
  const url = "https://tcgplayer-cdn.tcgplayer.com/product/90168_in_1000x1000.jpg", key = foilKey(url, "exu");
  assert.equal(key, "tp.exu-90168");
  assert.equal(foilKey("ex13-107", "ex13"), "ex13-107");
  const foils = foilsOf([{ key, pattern: "cosmos", series: "ex", finish: "h" }]);
  assert.equal(foilAt(foils, url)?.finish, "h");
  assert.equal(foilAt(foils, url.replace("90168", "90169")), undefined);
});
test("the finished list: strong ones, holos and full arts have what they have in one's hand", () => {
  const foils = JSON.parse(readFileSync("public/foils.json", "utf-8")) as Foils, of = (key: string) => foilAt(foils, key)?.finish;
  assert.deepEqual([of("me3-90"), of("me3-120"), of("ecard2-h1"), of("ecard3-h3"), of("bw3-101"), of("sv6-179"), of("sv8-1")], ["w", "t", "h", "h", "t", "w", "r"]);
});
