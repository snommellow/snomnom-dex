import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { bitOf, GAMES, KNOWN_GAMES } from "./games";
import { choicesIn, everyLeader, leadersOf, moved, readTrainer, search, titleOf, totals, versionName, type Candidate, type Journey } from "./journey";
import type { TrainerFacts } from "./trainerBooks";

const json = (file: string) => JSON.parse(fs.readFileSync(new URL(file, import.meta.url), "utf8"));
const facts = json("./trainer-facts.json") as Record<string, TrainerFacts>;

test("every leader is in that game, with a picture of them", () => {
  for (const { code } of GAMES) for (const name of everyLeader(code)) {
    assert.ok(facts[name], name);
    assert.ok(facts[name].sprites.some((s) => s.kind === "battle"), `${name} has no picture`);
    assert.ok(facts[name].games.includes(code), `${name} is not in ${code}`);
  }
});

test("as many badges as each game has, by version", () => {
  assert.deepEqual(KNOWN_GAMES.map((g) => `${g.code} ${leadersOf(g.code).length}`).filter((s) => !s.endsWith(" 8")), ["GS 16", "HGSS 16", "SM 4", "USUM 4", "PLA 0", "ZA 0"]);
  assert.deepEqual(leadersOf("SwSh", "sword")[3], ["Bea"]);
  assert.deepEqual(leadersOf("SwSh", "shield")[3], ["Allister"]);
  assert.deepEqual(leadersOf("RS", "emerald")[7], ["Juan"]);
  assert.deepEqual(leadersOf("BW", "white")[7], ["Iris"]);
  assert.deepEqual(leadersOf("RS")[6], ["Tate", "Liza"]);
  for (const g of GAMES) for (const v of g.versions) for (const name of leadersOf(g.code, v).flat()) assert.ok(everyLeader(g.code).includes(name));
});

test("versions have their own names", () => {
  assert.equal(versionName("omega-ruby"), "Omega Ruby");
  assert.equal(versionName("black-2"), "Black 2");
  assert.equal(versionName("lets-go-eevee"), "Let's Go, Eevee!");
  assert.equal(titleOf({ game: "RB" }), "Red & Blue");
});

const j = (key: string, more: Partial<Journey> = {}): Journey => ({ key, game: "RS", side: "boy", team: [], badges: [], ...more });
test("only what belongs there comes back", () => {
  const whole = { name: "Ruby", look: "May", journeys: [j("a", { version: "emerald", side: "girl", year: 2005, team: [{ id: 257, shiny: true, nick: "n" }, { id: 38, form: "ninetales-alola" }], badges: [0, 7], done: true, story: "Rain" })] };
  assert.deepEqual(readTrainer(JSON.stringify(whole)), whole);
  assert.deepEqual(readTrainer(null), { journeys: [] });
  for (const bad of ["{", "[]", "4", '{"journeys":4}', "null"]) assert.deepEqual(readTrainer(bad), { journeys: [] });
  const odd = readTrainer(JSON.stringify({ name: " ", journeys: [null, j("a"), j("a"), { key: "b", game: "nope" }, { key: "c", game: "RB", version: "emerald", year: 12, side: "x", team: [null, { id: -1 }, ...Array(9).fill({ id: 25 })], badges: [9, 1, 1, "2"] }] }));
  assert.deepEqual(odd.journeys.map((x) => x.key), ["a", "c"]);
  assert.deepEqual(odd.journeys[1], { key: "c", game: "RB", side: "boy", team: Array(6).fill({ id: 25 }), badges: [1] });
  assert.equal(odd.name, undefined);
});

test("sums and order", () => {
  const all = [j("a", { year: 2004, badges: [0, 1], done: true }), j("b", { team: [{ id: 1 }] }), j("c", { year: 1999, badges: [0] })];
  assert.deepEqual(totals({ journeys: all }), { games: 3, done: 1, badges: 3, partners: 1, since: 1999 });
  assert.deepEqual(moved(all, "b", -1).map((x) => x.key), ["b", "a", "c"]);
  assert.equal(moved(all, "a", -1), all);
  assert.equal(moved(all, "c", 1), all);
});

test("who can be on a team", () => {
  const all: Candidate[] = [
    { id: 37, name: "Vulpix", familyId: 37, games: bitOf("RB") | bitOf("SM"), forms: [{ slug: "vulpix-alola", name: "Alolan Vulpix", image: "", games: bitOf("SM") }] },
    { id: 122, name: "Mr. Mime", familyId: 122, games: bitOf("RB"), forms: [] },
    { id: 151, name: "Mew", familyId: 151, games: bitOf("RB"), forms: [] },
  ];
  assert.deepEqual(choicesIn(all, "RB").map((c) => c.name), ["Vulpix", "Mr. Mime", "Mew"]);
  assert.deepEqual(choicesIn(all, "SM").map((c) => c.name), ["Vulpix", "Alolan Vulpix"]);
  const red = choicesIn(all, "RB");
  assert.deepEqual(search(red, "m").map((c) => c.name), ["Mr. Mime", "Mew"]);
  assert.deepEqual(search(red, "mr mime").map((c) => c.name), ["Mr. Mime"]);
  assert.deepEqual(search(red, "151").map((c) => c.name), ["Mew"]);
  assert.deepEqual(search(red, "zz"), []);
});
