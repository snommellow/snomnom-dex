import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { GAME_DEXES, dexFamily } from "./gameDexes";
import { factsOf, type GameFactsData } from "./gameFacts";
import { GAMES, KNOWN_GAMES } from "./games";
import { goWays, type GoFile } from "./go";
import { formNumber } from "./places";
import type { PokemonSummary } from "./pokeapi";
import { detailsIn, newestGame } from "./pokedexDetails";
import { textIn, type MoveTexts } from "./moves";
import { goWeaknesses, reachOf, typesIn, weaknesses } from "./typeChart";

const read = (file: string) => JSON.parse(readFileSync(join(import.meta.dirname, file), "utf-8"));
const data = read("game-facts.json") as GameFactsData;
const pokemon = read("pokemon-data.json") as PokemonSummary[];
const find = (id: number) => pokemon.find((p) => p.id === id)!;
const facts = (id: number) => factsOf(find(id), data, read("game-entries.json")[id], new Map(), formNumber, read("game-dexes.json").forms);
const at = (id: number, code: string) => detailsIn(find(id), facts(id).facts[""][code], code);

test("each generation has everyone it had", () => {
  const count = (code: string) => pokemon.filter((p) => data.pokemon[p.id]?.[code]).length;
  assert.deepEqual(["RB", "GS", "RS", "DP", "BW", "XY"].map(count), [151, 251, 386, 493, 649, 721]);
  for (const dex of GAME_DEXES) if (!dex.national) assert.ok(GAMES.some((g) => g.code === dex.code), dex.code);
});

test("details are as they were in that game", () => {
  assert.deepEqual(at(35, "DP").types, ["normal"]);
  assert.deepEqual(at(35, "XY").types, ["fairy"]);
  assert.deepEqual(at(134, "RB").stats?.map((s) => s.name), ["HP", "Attack", "Defense", "Special", "Speed"]);
  assert.deepEqual(at(94, "XY").abilities?.map((a) => a.name), ["levitate"]);
  assert.deepEqual(at(133, "RS").abilities?.map((a) => a.name), ["run-away"]);
  assert.deepEqual(at(133, "DP").abilities?.map((a) => a.name), ["run-away", "adaptability"]);
  assert.deepEqual(at(133, "ZA").abilities, []);
  assert.ok(at(134, "RB").flavorText?.includes("mermaid"));
});

test("moves have the type, kind and power of the time", () => {
  assert.deepEqual(data.past.RB.bite, ["normal", "physical", 60, 100, 25]);
  assert.deepEqual(data.past.RS.bite, ["dark", "special", 60, 100, 25]);
  assert.deepEqual(data.moves.bite, ["dark", "physical", 60, 100, 25]);
  for (const { code } of GAMES) for (const own of Object.values(data.pokemon)) {
    if (own[code]) for (const pair of own[code].m.split(" ")) assert.ok(data.moves[data.names[Number(pair.split(",")[0])]], pair);
  }
});

test("forms are only in the games that have them", () => {
  const { facts: own } = facts(6);
  assert.ok(own["charizard-mega-x"].XY && !own["charizard-mega-x"].RB && !own["charizard-mega-x"].SV);
  assert.ok(!facts(27).facts["sandshrew-alola"].RS);
});

test("without a choice it is the newest game", () => {
  assert.equal(newestGame(find(134), facts(134).facts[""]), "SV");
  assert.equal(newestGame(find(15), facts(15).facts[""]), "ZA");
  for (const p of pokemon) assert.ok(newestGame(p, facts(p.id).facts[""]), p.name);
});

test("Pokémon GO has its own family and ways to evolve", () => {
  const { entries } = read("go.json") as { entries: Record<string, GoFile["entries"]> };
  const eevee = dexFamily(pokemon, GAME_DEXES.find((d) => d.code === "GO")!).filter((p) => p.familyId === find(133).familyId);
  const ways = goWays(eevee, entries);
  assert.equal(ways[134], "25 Candy");
  assert.ok(goWays([find(27), find(28)], entries)["sandslash-alola"]);
});

test("weaknesses add up", () => {
  assert.deepEqual(goWeaknesses(["fire", "flying"]).map((w) => [w.type, +w.times.toFixed(2)]), [["rock", 2.56], ["water", 1.6], ["electric", 1.6]]);
  assert.deepEqual(goWeaknesses(["ghost", "dark"]).map((w) => w.type), ["fairy"]);
});

test("types work as they did in each generation", () => {
  const on = (types: string[], gen: number, ability?: string, game?: string) => Object.fromEntries(weaknesses(types, gen, ability, game).map((w) => [w.type, w.times]));
  assert.deepEqual([1, 2, 6].map((gen) => typesIn(gen).length), [15, 17, 18]);
  assert.equal(on(["psychic"], 1).ghost, 0);
  assert.equal(on(["psychic"], 2).ghost, 2);
  assert.equal(on(["bug"], 1).poison, 2);
  assert.equal(on(["fire"], 1).ice, 1);
  assert.equal(on(["steel"], 5).dark, 0.5);
  assert.equal(on(["steel"], 6).dark, 1);
  assert.equal(on(["fire", "flying"], 9).rock, 4);
  assert.equal(on(["fire", "flying"], 8, undefined, "PLA").rock, 2.5);
});

test("abilities and odd moves count", () => {
  const times = (type: string, types: string[], gen: number, ability: string) => weaknesses(types, gen, ability).find((w) => w.type === type)!.times;
  assert.equal(times("ground", ["electric"], 9, "levitate"), 0);
  assert.equal(times("electric", ["water"], 4, "lightning-rod"), 2);
  assert.equal(times("electric", ["water"], 5, "lightning-rod"), 0);
  assert.equal(times("water", ["bug", "ghost"], 9, "wonder-guard"), 0);
  assert.ok(reachOf("freeze-dry", "ice", 9).strong.includes("water"));
  assert.deepEqual(reachOf("night-shade", "ghost", 9), { strong: [], weak: [], none: ["normal"] });
  assert.deepEqual(reachOf("hidden-power", "normal", 4), { strong: [], weak: [], none: [] });
});

test("moves are described in the words of the game", () => {
  const texts = read("move-texts.json") as Record<string, MoveTexts>, at = (code: string) => GAMES.findIndex((g) => g.code === code);
  assert.match(textIn(texts["ice-fang"], at("DP"))!.text, /foe/);
  assert.match(textIn(texts["ice-fang"], at("PLA"))!.text, /frostbite/);
  assert.equal(GAMES[textIn(texts["hydro-pump"], at("RB"))!.from].code, "GS");
  assert.deepEqual(Object.keys(data.moves).filter((m) => !texts[m]), []);
});

test("TM, Egg and tutor moves are those of the game", () => {
  const own = (id: number, code: string) => data.pokemon[id][code], names = (list = "") => list.split(" ").filter(Boolean).map((n) => data.names[Number(n)]);
  const machine = (code: string, move: string) => data.machines[code][data.names.indexOf(move)];
  assert.equal(machine("SV", "take-down"), "TM01");
  assert.equal(machine("SwSh", "body-slam"), "TR01");
  assert.equal(machine("RB", "surf"), "HM03");
  assert.ok(names(own(151, "SV").tm).length > 200);
  // A grown Pokémon keeps what the first of its family hatched with, also from its own region.
  assert.equal(own(654, "SV").from, 653);
  assert.equal(own(980, "SV").from, 194);
  assert.ok(names(own(980, "SV").egg).includes("recover"));
  assert.ok(names(own(172, "SV").egg).includes("volt-tackle"));
  assert.ok(!own(25, "RB").egg && !own(25, "ZA").egg);
  assert.ok(names(own(6, "RS").tutor).includes("swords-dance"));
  for (const all of Object.values(data.pokemon)) for (const [code, facts] of Object.entries(all)) {
    for (const way of [facts.tm, facts.tutor, facts.egg, facts.again]) for (const n of names(way)) assert.ok(data.moves[n], `${code} ${n}`);
    // A new game's TM numbers can come later than its moves.
    if (KNOWN_GAMES.some((g) => g.code === code)) for (const n of (facts.tm ?? "").split(" ").filter(Boolean)) assert.ok(data.machines[code]?.[Number(n)], `${code} ${n}`);
  }
});
