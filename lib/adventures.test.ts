import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { adventureOf, SERIES, seriesFor, stillUrl, trainersFor, type AdventureData } from "./adventures";
import { gameOf } from "./games";
import { toStandins } from "./trainerFigures";

const read = (file: string) => JSON.parse(readFileSync(join(import.meta.dirname, file), "utf-8"));
const data = read("adventures.json") as AdventureData;
const people = new Map(toStandins(read("trainer-data.json"), read("trainer-figures.json")).map((t) => [t.name, t]));
const of = (id: number, land = "") => adventureOf(id, land, data, people)!;

test("every episode, picture and game in the file is known", () => {
  assert.ok(Object.keys(data.pokemon).length > 1000);
  const codes = new Set(SERIES.map((s) => s.code));
  for (const [key, { scenes = [], partners = [], trainers = [] }] of Object.entries(data.pokemon)) {
    for (const { ep, still } of scenes) assert.ok(data.episodes[ep] && codes.has(ep.slice(0, 2)) && /^\w\/\w\w\/[^/]+$/.test(still[0]), `${key} ${ep}`);
    for (const { still } of partners) assert.match(still[0], /^\w\/\w\w\/[^/]+$/);
    for (const { name, teams } of trainers) for (const [game, level] of teams) assert.ok(gameOf(game) && level > 0 && level <= 100, `${key} ${name} ${game}`);
  }
});

test("Pokémon star in the episodes they are known for", () => {
  assert.equal(of(12).episodes[0].title, "Bye Bye Butterfree");
  assert.ok(of(143).episodes.some((e) => e.title === "Wake Up Snorlax!" && e.star && e.year === 1998));
  assert.deepEqual(of(445).partners[0].name, "Cynthia");
  assert.equal(of(37, "-alola").partners[0].name, "Lillie");
});

test("a game's Pokédex opens on its own series and shows only its own trainers", () => {
  const { episodes, trainers } = of(445);
  assert.equal(seriesFor(episodes, "Sinnoh"), "DP");
  assert.equal(seriesFor(episodes, undefined), null);
  assert.deepEqual(trainersFor(trainers, "Pt").map((t) => [t.name, t.level, t.ace]), [["Cynthia", 78, true]]);
  assert.ok(trainersFor(trainers).length > 3);
});

test("big pictures are asked for in a smaller size", () => {
  assert.equal(stillUrl(["a/ab/X.png", 480]), "https://www.pokepedia.fr/images/a/ab/X.png");
  assert.equal(stillUrl(["a/ab/X.png", 1920]), "https://www.pokepedia.fr/images/thumb/a/ab/X.png/640px-X.png");
});

test("a form that was in the anime has scenes of its own", () => {
  const mega = data.pokemon["charizard-mega-x"]?.scenes ?? [], base = new Set(data.pokemon["6"]?.scenes?.map((s) => s.still[0]));
  assert.ok(mega.length > 0);
  assert.ok(!mega.some((s) => base.has(s.still[0])));
});
