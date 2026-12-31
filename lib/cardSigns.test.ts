import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { cardActs } from "./cardActs";
import { signOf, SIGNS } from "./cardSigns";
import { showKind } from "./cardShow";
import { turnsOver } from "./openPack";
import type { TcgPrices } from "./tcgPrices";
import { rareName, type TcgSets } from "./tcgSets";

const read = (file: string) => JSON.parse(readFileSync(`lib/${file}`, "utf-8")), { sets } = read("tcg-sets.json") as TcgSets, prices = (read("tcg-prices.json") as TcgPrices).sets;
test("what is printed on a card says how it turns up", () => {
  const sign = (name: string, rare: string, day = "2021-01-01") => signOf({ name, rare, day });
  assert.equal(sign("Ho-Oh LEGEND", "Ultra Rare", "2010-02-10"), "legend");
  assert.equal(sign("Umbreon", "Ultra Rare", "2010-07-01"), "prime");
  assert.equal(sign("Mudkip ☆", "Ultra Rare", "2004-11-01"), "goldstar");
  assert.equal(sign("Giratina ◇", "Prism Rare"), "prism");
  assert.equal(sign("Snorlax VMAX", "Ultra Rare"), "vmax");
  assert.equal(sign("Unown V", "Uncommon", "2008-08-01"), undefined);
  assert.equal(sign("Master Ball", "ACE SPEC Rare", "2024-03-22"), "ace");
  assert.equal(sign("Computer Search", "Rare Ace", "2012-11-01"), "ace");
  assert.equal(sign("Umbreon EX", "Double Rare", "2016-05-02"), "double");
  assert.equal(sign("Mega Charizard X ex", "Mega Hyper Rare"), "mega");
});
test("no card of any set that is turned over in a pack goes without, and every way is in use", () => {
  const used = new Set<string>(), without: string[] = [];
  for (const s of sets) {
    const acts = new Map(cardActs().get(s.id)!.map((a) => [a.number, a.act]));
    for (const [number, name] of s.cards) {
      const rare = rareName(prices[s.id]?.rare[number]) ?? prices[s.id]?.rare[number], sign = signOf({ name, rare, day: s.day, best: acts.get(number) === 5 });
      if (sign) used.add(sign);
      if (acts.get(number) === 4 && sign === "silver") used.add("secret");
      if (turnsOver({ rare, set: s }) && !sign && !showKind(rare) && !acts.get(number)) without.push(`${s.id}/${number} ${name} ${rare}`);
    }
  }
  assert.deepEqual(without, []);
  assert.deepEqual(SIGNS.filter((x) => !used.has(x)), []);
});
