import { test } from "node:test";
import assert from "node:assert/strict";
import adventures from "./adventures.json";
import champions from "./game-facts.json";
import { GAMES } from "./games";
import type { AdventureData } from "./adventures";
import type { PokemonSummary } from "./pokeapi";
import pokemonData from "./pokemon-data.json";
import trainerData from "./trainer-data.json";
import factsData from "./trainer-facts.json";
import { ownersFrom, pictureUrl, withStarters, type Battle, type TrainerFacts } from "./trainerBooks";
import { FAMILY, JOBS } from "./trainerJobs";
import { fighterKey, gamesOf, moveSlug, shelfOf, toShelf, toTrainerFile } from "./trainerShelf";
import type { TrainerEntry } from "./trainerapi";
import type { GameFactsData } from "./gameFacts";

const trainers = trainerData as TrainerEntry[], facts = factsData as unknown as Record<string, TrainerFacts>;
const names = new Set(trainers.map((t) => t.name)), named = trainers.filter((t) => t.region !== "Universal");

test("every named trainer has a job and facts, and a book of their own", () => {
  assert.deepEqual(named.filter((t) => !JOBS.get(t.name)?.length || !facts[t.name]).map((t) => t.name), []);
  assert.deepEqual([...JOBS.keys()].filter((n) => !names.has(n)), []);
  assert.deepEqual(Object.keys(facts).filter((n) => !names.has(n)), []);
  assert.equal(new Set(trainers.map((t) => t.slug)).size, trainers.length);
});

test("one person has one book", () => {
  for (const twice of ["Clive", "Cassiopeia", "Masked Royal", "Kiyo"]) assert.ok(!names.has(twice), twice);
});

test("everyone in a family has a book", () => {
  assert.deepEqual([...FAMILY].flatMap(([name, kin]) => [name, ...kin.map(([k]) => k)]).filter((n) => !names.has(n)), []);
});

test("the games are known ones, and a job is only in games they are in", () => {
  const codes = new Set(GAMES.map((g) => g.code));
  for (const [name, f] of Object.entries(facts)) {
    for (const code of [...f.games, ...f.battles.map((b) => b.game), ...f.sprites.map((s) => s.game)]) assert.ok(codes.has(code) && f.games.includes(code), `${name} ${code}`);
    for (const job of JOBS.get(name) ?? []) for (const code of gamesOf(job) ?? []) assert.ok(f.games.includes(code), `${name}: ${job.title} in ${code}`);
    assert.equal(new Set(f.sprites.map((s) => s.file[0])).size, f.sprites.length, `${name} has a sprite twice`);
  }
});

test("every Pokémon and move on a team can be shown", () => {
  const pokemon = new Map((pokemonData as unknown as PokemonSummary[]).map((p) => [p.id, p]));
  const lost = new Set<string>();
  for (const t of trainers) {
    const file = toTrainerFile(t, facts[t.name], pokemon, champions as unknown as GameFactsData, adventures as unknown as AdventureData);
    for (const { team } of file.battles) for (const m of team) {
      if (!file.who[fighterKey(m)]?.image) lost.add(`${t.name}: ${m.id}`);
      for (const move of m.moves ?? []) if (!file.moves[moveSlug(move)]) lost.add(move);
      assert.ok(m.level > 0 && m.level <= 100, `${t.name}: ${m.id} Lv. ${m.level}`);
    }
  }
  assert.deepEqual([...lost], []);
});

test("people who were wrong before", () => {
  const titles = (n: string) => JOBS.get(n)!.map((j) => j.title);
  assert.ok(titles("Koga").includes("Gym Leader") && titles("Koga").includes("Elite Four"));
  assert.ok(titles("Blue").includes("Champion"));
  assert.ok(facts.Blue.battles.some((b) => b.game === "RB" && Math.max(...b.team.map((m) => m.level)) === 65));
  for (const n of ["Red", "May", "Dawn", "Youngster"]) assert.ok(facts[n].sprites.length > 1, n);
});

test("a class without a card is shown as a game drew it", () => {
  for (const t of toShelf(trainers, facts)) {
    assert.ok(shelfOf(t.region), t.name);
    assert.ok((t.look === "none") === !t.image, t.name);
    if (t.look === "none") assert.ok(!facts[t.name]?.sprites.some((s) => s.kind === "battle"), t.name);
  }
});

test("pictures are asked for at a size there is", () => {
  assert.equal(pictureUrl(["a/ab/X.png", 350, 700], 400), "https://www.pokepedia.fr/images/a/ab/X.png");
  assert.equal(pictureUrl(["a/ab/X.png", 900, 900], 400), "https://www.pokepedia.fr/images/thumb/a/ab/X.png/400px-X.png");
  assert.equal(pictureUrl(["a/ab/X.gif", 900, 900], 400), "https://www.pokepedia.fr/images/a/ab/X.gif");
});

test("a rival's later teams follow from the first", () => {
  const battle = (id: string, starter?: string): Battle => ({ game: "RB", ...(starter ? { starter } : {}), team: [{ id, level: 5 }] });
  const family = (id: number) => (id < 4 ? 1 : id < 7 ? 4 : id < 10 ? 7 : undefined);
  const told = withStarters([battle("4", "1"), battle("7", "4"), battle("1", "7"), battle("6"), battle("9"), battle("3")], family);
  assert.deepEqual(told.map((b) => b.starter), ["1", "4", "7", "1", "4", "7"]);
});

test("a Pokémon's trainers come from the same teams", () => {
  const garchomp = ownersFrom(facts, [...names]).get("445")!;
  assert.ok(garchomp.some((o) => o.name === "Cynthia" && o.teams.some(([game, , ace]) => game === "DP" && ace)));
});
