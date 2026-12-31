import assert from "node:assert/strict";
import { test } from "node:test";
import { rareMarks } from "./rareMarks";
import prices from "./tcg-prices.json";
import sets from "./tcg-sets.json";
import { rareName } from "./tcgSets";

const say = (rare: string, series: string, id = "x") => rareMarks({ rare, set: { id, series } }).map((m) => `${m.metal} ${m.shape}`).join(", ");
test("the marks are those printed on the card", () => {
  assert.equal(say("Common", "base"), "ink circle");
  assert.equal(say("RC Uncommon", "bw"), "ink diamond");
  assert.equal(say("Double Rare", "me"), "ink star, ink star");
  assert.equal(say("Special Illustration Rare", "sv"), "gold star, gold star");
  assert.equal(say("Mega Attack Rare", "me"), "pink star, green star");
  assert.equal(say("Shiny Ultra Rare", "sv"), "gold hollow, gold hollow");
  // As the other source writes it.
  assert.equal(say("Special illustration rare", "sv"), "gold star, gold star");
  // Before Scarlet & Violet there was one star for all of them.
  assert.equal(say("Ultra Rare", "swsh"), "silver star");
  assert.equal(say("Secret Rare", "neo", "neo4"), "ink star, ink star, ink star");
  // The app has its own.
  assert.equal(say("Double Rare", "tcgp"), "silver diamond, silver diamond, silver diamond, silver diamond");
  assert.equal(say("Crown Rare", "tcgp"), "gold crown");
  // One that doesn't exist yet.
  assert.equal(say("Something New Rare", "me"), "silver star");
});
test("every card whose rarity is known has marks", () => {
  const series = new Map(sets.sets.map((s) => [s.id, s.series]));
  for (const [id, p] of Object.entries(prices.sets as unknown as Record<string, { rare?: Record<string, string> }>)) for (const [number, code] of Object.entries(p.rare ?? {})) {
    const of = { id, series: series.get(id) ?? "" }, n = rareMarks({ rare: of.series === "tcgp" ? rareName(code) : code, set: of }).length;
    assert.ok(n > 0 && n < 5, `${id} ${number} ${code}: ${n}`);
  }
});
