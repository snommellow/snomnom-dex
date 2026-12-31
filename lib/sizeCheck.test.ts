import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { DEX_REGIONS, KNOWN_REGIONS } from "./dexRegions";
import { flight, playersOf, tip, verdict } from "./sizeCheck";

test("the scale tips the way it does in Platinum", () => {
  assert.deepEqual(tip(38, 38), { angle: 0, toss: 0 });
  assert.deepEqual(tip(38, 39.5), { angle: 3, toss: 0 });
  assert.deepEqual(tip(38, 20), { angle: -15, toss: 0 });
  assert.deepEqual(tip(38, 460), { angle: 15, toss: 4 });
});

test("the bigger the difference and the lighter the body, the further it flies", () => {
  // You, next to Machop, Charizard, Dragonite, a 300 kg Pokémon and Snorlax.
  assert.deepEqual([19.5, 90.5, 210, 300, 460].map((kg) => tip(38, kg).toss), [0, 1, 2, 3, 4]);
  // The same Charizard, next to something heavier than you and something far lighter.
  assert.deepEqual([60, 38, 3.8, 0.1].map((kg) => tip(kg, 90.5).toss), [0, 1, 2, 4]);
  // Whoever is lighter flies, on either side.
  assert.deepEqual(tip(398, 38), { angle: -15, toss: 4 });
  assert.equal(flight("You", tip(38, 60).toss), undefined);
  assert.equal(flight("You", tip(38, 398).toss), "You get blasted right out of this world!");
  assert.equal(flight("Snom", tip(3.8, 90.5).toss), "Snom gets thrown high into the sky!");
});

test("the result reads naturally", () => {
  assert.deepEqual(verdict("weight", { name: "Lucas", size: 38 }, { name: "Snorlax", size: 460 }), ["Snorlax is 422.0 kg heavier", "About 12 times as heavy as Lucas"]);
  assert.deepEqual(verdict("weight", { name: "You", size: 60 }, { name: "Snorlax", size: 460 })[1], "About 7.7 times as heavy as you");
  assert.deepEqual(verdict("height", { name: "You", size: 1.7 }, { name: "Mew", size: 0.4 }), ["You are 1.3 m taller", "About 4.3 times as tall as Mew"]);
  assert.deepEqual(verdict("weight", { name: "Lucas", size: 38 }, { name: "Gigantamax Pikachu" }), ["Nobody knows Gigantamax Pikachu's weight"]);
  assert.deepEqual(verdict("height", { name: "Lucas", size: 1.42 }, { name: "Hypno", size: 1.42 }), ["Lucas and Hypno are the same height"]);
});

test("you are one of the players of the region", () => {
  assert.equal(playersOf("Mt. Moon, Kanto").boy.name, "Red");
  assert.equal(playersOf("Hisui").girl.name, "Akari");
  assert.equal(playersOf("Kitakami").boy.name, "Florian");
  const places = Object.values(JSON.parse(readFileSync(join(import.meta.dirname, "places.json"), "utf-8"))) as { name: string }[];
  // Red and Leaf stand in for a new region's players.
  const fresh = DEX_REGIONS.filter((r) => !KNOWN_REGIONS.some((k) => k.name === r.name)).map((r) => r.name);
  const strays = places.filter((p) => !fresh.some((r) => p.name.endsWith(r)) && !p.name.endsWith("Kanto") && playersOf(p.name).boy.name === "Red").map((p) => p.name);
  assert.deepEqual(strays, []);
});
