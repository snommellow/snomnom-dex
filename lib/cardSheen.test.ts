import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { moodByFoil, moodOf, MOODS, SHEEN, SHEENS } from "./cardSheen";
import { foilAt, FINISHES, withMoods, type Foils } from "./foil";

const foils = JSON.parse(readFileSync("public/foils.json", "utf-8")) as Foils, mood = (key: string) => foilAt(foils, key)?.mood;
test("every kind of card has its own way to move", () => {
  assert.equal(moodOf({ name: "Pidgey", rare: "Common", series: "sv", finish: "n" }), "paper");
  assert.equal(moodOf({ name: "Pidgey", rare: "Uncommon", series: "sv", finish: "r" }), "paper");
  assert.equal(moodOf({ name: "Charizard", rare: "Holo Rare", series: "base", finish: "h" }), "cosmos");
  assert.equal(moodOf({ name: "Magikarp", rare: "Illustration Rare", series: "sv", finish: "w", full: true }), "scene");
  assert.equal(moodOf({ name: "Boltund V", rare: "Ultra Rare", series: "swsh", finish: "t", full: true }), "scene");
  assert.equal(moodOf({ name: "Umbreon ex", rare: "Double Rare", series: "sv", finish: "w" }), "strong");
  assert.equal(moodOf({ name: "Umbreon ex", rare: "Special Illustration Rare", series: "sv", finish: "t", full: true }), "grail");
  assert.equal(moodOf({ name: "Mega Charizard X ex", rare: "Mega Hyper Rare", series: "me", finish: "g" }), "grail");
  assert.equal(moodOf({ name: "Jolteon ☆", rare: "Ultra Rare", series: "ex", finish: "w" }), "grail");
  assert.equal(moodOf({ name: "Somebody new", rare: "Never Heard Of", series: "new", finish: "h" }), "cosmos");
});
test("the list of foils says it for the cards of the site", () => {
  assert.deepEqual(["base1-4", "sv2-203", "swsh2-181", "sm9-113", "swsh7-215", "ex16-101"].map(mood), ["cosmos", "scene", "scene", "strong", "grail", "grail"]);
  assert.equal(foilAt(foils, "base1-58"), undefined);
});
test("only what differs from the foil is noted, and nothing old stays", () => {
  const f: Foils = { x1: { pattern: "star", series: "x", reverse: "plain", is: { h: "1-3" }, moods: { grail: "1" } } };
  withMoods(f, [{ key: "x1-1", mood: "cosmos" }, { key: "x1-2", mood: "scene" }, { key: "x1-9", mood: "grail" }]);
  assert.deepEqual(f.x1.moods, { scene: "2" });
  assert.equal(foilAt(f, "x1-1")?.mood, "cosmos"); assert.equal(foilAt(f, "x1-2")?.mood, "scene");
});
test("a plain card has only the light on its paper, and every other shines differently on who is on it and round them", () => {
  for (const n of SHEENS) assert.equal(SHEEN.paper[n], n === "matte" ? 1 : 0, n);
  for (const m of MOODS.slice(1)) { const s = SHEEN[m]; assert.ok(s.foil > 0 && s.satin + s.gloss + s.etch > 0 && !s.matte, m); }
  assert.equal(new Set(MOODS.map((m) => JSON.stringify(SHEEN[m]))).size, MOODS.length);
  for (const f of FINISHES) assert.ok(MOODS.includes(moodByFoil(f)));
});
