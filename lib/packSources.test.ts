import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { shotOf, newness } from "./footage";
import { designsOf, foldersIn } from "./packDesigns";
import { isView, isWide } from "./regionViews";
import { gameShop, lookOf, mapFor, oldSprite } from "./shopGame";
import type { TcgPrices } from "./tcgPrices";

test("a shop is of the game that was out with its set", () => {
  assert.equal(gameShop("1999-01-09").era, "gb");
  assert.equal(gameShop("2009-05-16").era, "ds");
  assert.equal(gameShop("2030-01-01").era, "now");
  assert.equal(gameShop().era, "now");
  assert.deepEqual([["1999-01-09"], ["2024-10-30", "sv"], ["2025-09-26", "me"], ["2024-10-30", "tcgp"], ["2031-01-01", "new"]].map(([day, series]) => lookOf(day, series).look), ["RB", "SV", "ZA", "TCGP", "ZA"]);
  assert.match(oldSprite(gameShop("1999-01-09"), 6)!, /red-blue\/transparent\/6\.png$/);
  assert.equal(oldSprite(gameShop("1999-01-09"), 152), undefined);
  assert.equal(mapFor(undefined, "1999-01-09", 1), undefined);
});
test("the scenes of a Pokémon are told by their names", () => {
  assert.equal(shotOf("Pikachu_Thunderbolt.png", "Pikachu", { thunderbolt: "electric" })?.move, "electric");
  assert.equal(shotOf("Mega_Charizard_X.png", "Charizard", {})?.form, "Mega");
  assert.equal(shotOf("Pikachu_logo.png", "Pikachu", {}), undefined);
  assert.equal(shotOf("Raichu.png", "Pikachu", {}), undefined);
  assert.ok(newness("LH010.png") > newness("DP010.png"));
});
test("landscapes are wide, and named after their place", () => {
  assert.ok(isWide(1920, 1080) && !isWide(800, 450) && !isWide(1000, 1000));
  assert.ok(isView("EP158 - Doublonville.png", "Doublonville") && !isView("Carte Doublonville.png", "Doublonville"));
});
test("a picture of a pack goes to its set, found by its name or its number", () => {
  const folders = foldersIn("| ID | Language | Name | Series |\n|---|---|---|---|\n| base6 | en | Legendary Collection | Other |\n| de_swsh12 | de | Silver Tempest | x |\n| swsh12 | en | Silver Tempest | x |\n");
  assert.deepEqual(folders.map((f) => f.id), ["base6", "swsh12"]);
  const sets = [["lc", "Legendary Collection"], ["swsh12", "Silver Tempest"], ["swsh12tg", "Silver Tempest Trainer Gallery"], ["sv03.5", "151"], ["ex3", "Dragon"], ["dv1", "Dragon Vault"], ["sv99", "Not There Yet"]].map(([id, name]) => ({ id, name }));
  const out = designsOf(["base6/packshots/birds.webp", "swsh12/packshots/Lugia.webp", "swsh12/logo.png", "de_swsh12/packshots/Lugia.png", "swsh12tg/packshots/swsh12tg.webp", "sv3pt5/packshots/Mew.png", "ex3/packshots/Absol.webp", "dv1/packshots/Haxorus.webp"], folders, sets);
  assert.deepEqual(out, { lc: ["base6/packshots/birds.webp"], swsh12: ["swsh12/packshots/Lugia.webp"], swsh12tg: ["swsh12/packshots/Lugia.webp"], "sv03.5": ["sv3pt5/packshots/Mew.png"], ex3: ["ex3/packshots/Absol.webp"], dv1: ["dv1/packshots/Haxorus.webp"] });
});
test("every pack is an English one", () => {
  const { designs = {} } = JSON.parse(readFileSync("lib/tcg-prices.json", "utf-8")) as TcgPrices;
  assert.ok(Object.keys(designs).length > 120);
  for (const [id, { more }] of Object.entries(designs)) for (const { src } of more) assert.match(src, /^https:\/\/raw\.githubusercontent\.com\/1niceroli\/ptcg-assets\/[0-9a-f]{40}\/[a-z0-9]+\/packshots\//, id);
});
