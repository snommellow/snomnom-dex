import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cardBooks } from "./cardBooks";
import { guessPrices } from "./guessPrices";
import type { TcgPrices } from "./tcgPrices";
import { costs, showCard, worthOf, type SetFace, type TcgSets } from "./tcgSets";

const read = (f: string) => JSON.parse(readFileSync(`lib/${f}.json`, "utf8"));
const { sets } = read("tcg-sets") as TcgSets, prices = (read("tcg-prices") as TcgPrices).sets, guessed = guessPrices(sets, prices, cardBooks());

test("every card has a price, and the rarer kinds of the app go for more", () => {
  const by: Record<string, number[]> = {};
  for (const s of sets) for (const [n] of s.cards) {
    assert.ok(prices[s.id]?.cards[n] || guessed[s.id][n] > 0, `${s.id} ${n}`);
    if (s.series === "tcgp") (by[prices[s.id]?.rare[n]] ??= []).push(guessed[s.id][n]);
  }
  const mid = ["C", "U", "R", "RR", "AR", "SAR", "IM"].map((k) => by[k].sort((a, b) => a - b)[by[k].length >> 1]);
  assert.deepEqual(mid, mid.toSorted((a, b) => a - b));
});
test("none goes for more than the dearest printed one of its kind", () => {
  const top = Math.max(...sets.flatMap((s) => s.cards.flatMap(([n]) => (prices[s.id]?.rare[n] === "Mega Hyper Rare" ? [prices[s.id].cards[n]] : []))));
  for (const s of sets.filter((x) => x.series === "tcgp")) for (const [n, name] of s.cards) if (prices[s.id]?.rare[n] === "UR") assert.ok(guessed[s.id][n] <= top * 1.06, name);
});
test("a guessed price is marked, a real one is not", () => {
  const set = { id: "x", series: "tcgp" } as SetFace, p = { cards: { 1: 5 }, rare: { 2: "AR" }, guess: { 2: 8.5 } };
  assert.equal(costs(showCard(set, ["1", "A", 0, 0, worthOf(p, "1")])), "$5.00");
  const c = showCard(set, ["2", "B", 0, 0, worthOf(p, "2")]);
  assert.deepEqual([costs(c), c.rare, c.guess], ["$8.50*", "Art Rare", true]);
});
