import assert from "node:assert/strict";
import test from "node:test";
import { GYMS, pickQuote, POOLS, SILENT, type Kind } from "./packQuotes";
import { BALLS, LATELY, pickBall, starOf, verdictOf, type Opened } from "./packVerdict";
import type { ShownCard } from "./tcgSets";

const card = (name: string, rare = "Common", price = .1): ShownCard => ({ set: {} as ShownCard["set"], number: name, name, thumb: name, url: name, rare, price });
const plain = Array.from({ length: 9 }, (_, i) => card(`c${i}`));
const of = (cards: ShownCard[], more: Partial<Opened> = {}) => verdictOf({ cards, packs: 1, price: 5, hope: .2, chance: () => .1, name: "Set", fresh: () => true, types: () => [], ...more });

test("a pack without anything is a Splash in a Poké Ball", () => { const v = of(plain); assert.ok(["splash", "flop", "fresh"].includes(v.kind)); assert.equal(v.ball, 0); });
test("the very best gets the Master Ball, and is shown last", () => {
  const top = card("Star", "Special Illustration Rare", 400), v = of([...plain, top], { top: "Star", chance: (c) => (c.name === "Star" ? 1 / 900 : .3) });
  assert.equal(v.ball, 3); assert.equal(of([...plain, top], { top: "Star", random: () => 0 }).kind, "top"); assert.equal(v.moments.at(-1)!.card.name, "Star"); assert.ok(v.moments.at(-1)!.why.includes("1 in 900 packs"));
});
test("a dear old holo beats a cheap ex", () => assert.equal(starOf([card("ex", "Double Rare", 1), card("old", "Holo Rare", 90)]).name, "old"));
test("packs that earn their money back pay, and the facts add up", () => { const v = of([...plain, card("d", "Double Rare", 6)]); assert.ok(v.worth > 5); assert.equal(v.facts[0].value, "$6.90"); assert.equal(v.facts[2].value, "10"); });
test("without prices it still says something", () => { const v = of(plain.map((c) => ({ ...c, price: undefined }))); assert.equal(v.facts[0].label, "Cards"); assert.equal(v.worth, 0); });
test("every quote has its own ball, and none comes back soon", () => {
  let lately: string[] = [];
  for (let i = 0; i < 300; i++) { const b = pickBall(["hits", "plain", "gym"][i % 3], "water", lately); assert.ok(!lately.includes(b) && BALLS.includes(b)); lately = [b, ...lately].slice(0, LATELY); }
  assert.ok(["dive", "lure", "net"].includes(pickBall("gym", "water", [])));
  assert.ok(["friend", "repeat", "timer", "heal"].includes(pickBall("old", "fire", [])));
});
const FACTS = { star: "Mega Charizard X ex", set: "Phantasmal Flames", packs: "30", n: "4", twins: "2", times: "3.2", usual: "one", hits: "4 special cards", news: "24 cards", much: "8", kinds: "9", people: "5", twin: "Iono", odds: "1,464", sum: "$1,024", cost: "$39.06", gain: "$12.40" };
test("no two quotes are the same, all are filled in and short enough", () => {
  const all = [...Object.values(POOLS), ...Object.values(GYMS)].flat();
  assert.equal(new Set(all.map(([t]) => t)).size, all.length); assert.ok(all.length > 150); assert.equal(Object.keys(GYMS).length, 18);
  for (const [t, l] of all) { const line = l.replace(/\{(\w+)\}/g, (_, k: string) => { assert.ok(k in FACTS, k); return FACTS[k as keyof typeof FACTS]; }); assert.ok(t.length <= 26 && line.length <= 88, `${t}: ${line}`); }
});
test("what was said lately waits, and what can't be filled in isn't said", () => {
  let lately: string[] = [];
  const what: [Kind, number][] = [["hits", 4], ["plain", 4], ["fresh", 2], ["splash", 4], ["old", 2]];
  for (let i = 0; i < 400; i++) { const q = pickQuote(what, "", FACTS, lately); assert.ok(!lately.includes(q.title), q.title); lately = [q.title, ...lately].slice(0, SILENT); }
  for (let i = 0; i < 60; i++) assert.doesNotMatch(pickQuote([["flop", 1], ["plain", 1]], "", { star: "Mew" }).line, /[{}]|undefined/);
});
