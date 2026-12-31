import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { cleanFlavorText, describeEvolution, extractLevelUpMoves, type Pokemon, type PokemonSummary } from "./pokeapi";
import { detailsFor, oneEach, toDetailsFile, toGridPokemon } from "./pokedexDetails";
import { searchPokedex } from "./pokedexSearch";
import { formatName, formatTerm } from "./pokemonNames";

const dex = JSON.parse(readFileSync(join(import.meta.dirname, "pokemon-data.json"), "utf-8")) as PokemonSummary[];
const ids = (query: string, type: string | null = null) => searchPokedex(dex, query, type).map((e) => e.pokemon.id);

test("search finds dex numbers", () => {
  for (const q of ["25", "#25", "025", "#0025"]) assert.deepEqual(ids(q), [25]);
});

test("every Pokémon and form is found by the name on its card", () => {
  for (const p of dex) {
    assert.ok(ids(formatName(p.name)).includes(p.id), formatName(p.name));
    for (const f of p.altForms) assert.ok(searchPokedex(dex, f.displayName, null).some((e) => e.pokemon.altForms.some((x) => x.slug === f.slug)), f.displayName);
  }
});

test("search ignores punctuation, accents and spacing", () => {
  assert.deepEqual(ids("mr mime"), [122]);
  assert.deepEqual(ids("Farfetch’d"), [83]);
  assert.deepEqual(ids("flabébé"), ids("flabebe"));
  assert.deepEqual(ids("hooh"), [250]);
  assert.deepEqual(ids("nidoran♀"), [29]);
});

test("a form search shows that form without its base card", () => {
  const [entry, ...rest] = searchPokedex(dex, "mega charizard x", null);
  assert.equal(rest.length, 0);
  assert.equal(entry.showBase, false);
  assert.deepEqual(entry.pokemon.altForms.map((f) => f.slug), ["charizard-mega-x"]);
});

test("the type filter checks each card's own types", () => {
  const charizard = searchPokedex(dex, "charizard", "dragon")[0];
  assert.equal(charizard.showBase, false);
  assert.deepEqual(charizard.pokemon.altForms.map((f) => f.slug), ["charizard-mega-x"]);
});

test("evolution methods are described in words", () => {
  const named = (name: string) => ({ name });
  assert.equal(describeEvolution([{ trigger: named("level-up"), min_level: 16 }]), "Level 16");
  assert.equal(describeEvolution([{ trigger: named("trade"), held_item: named("kings-rock") }]), "Trade holding King's Rock");
  // The current method wins over older games' and over the regional form's.
  assert.equal(describeEvolution([
    { trigger: named("level-up"), location: named("eterna-forest") },
    { trigger: named("use-item"), item: named("leaf-stone"), is_default: true },
    { trigger: named("use-item"), item: named("ice-stone"), is_default: true, region: named("alola") },
  ]), "Use Leaf Stone");
  assert.equal(describeEvolution([
    { trigger: named("level-up"), min_level: 25, gender: 1 },
    { trigger: named("level-up"), min_level: 25, gender: 2 },
  ]), "Level 25");
  for (const p of dex) for (const s of p.evolutionSteps ?? []) assert.equal(s.fromId === null, s.method === null, s.name);
});

test("moves come from one game, preferring main games", () => {
  const learn = (id: number, name: string, level: number) => ({
    level_learned_at: level, move_learn_method: { name: "level-up" }, version_group: { name, url: `https://pokeapi.co/api/v2/version-group/${id}/` },
  });
  const p = { moves: [
    { move: { name: "dragon-rage" }, version_group_details: [learn(18, "ultra-sun-ultra-moon", 17)] },
    { move: { name: "slash" }, version_group_details: [learn(18, "ultra-sun-ultra-moon", 41), learn(25, "scarlet-violet", 24), learn(30, "legends-za", 9)] },
  ] } as unknown as Pokemon;
  for (const x of dex.flatMap((p) => [p, ...p.altForms])) {
    const names = (x.levelUpMoves ?? []).map((m) => m.name);
    assert.equal(new Set(names).size, names.length);
  }
  assert.deepEqual(extractLevelUpMoves(p), { moves: [{ name: "slash", level: 24 }], game: "scarlet-violet" });
});

test("text cleanup", () => {
  assert.equal(cleanFlavorText("scav\u00ad\nenges POKéMON\fnear MAWHILE's DNA"), "scavenges Pokémon near Mawile's DNA");
  assert.equal(formatTerm("will-o-wisp"), "Will-O-Wisp");
  assert.equal(formatTerm("roar-of-time"), "Roar of Time");
});

test("splitting details from the grid data loses nothing", () => {
  for (const p of dex) {
    const grid = toGridPokemon(p);
    const file = toDetailsFile(p);
    assert.deepEqual({ ...grid, ...file.base, altForms: grid.altForms.map(({ size: _, ...f }) => (void _, { ...f, ...file.forms[f.slug] })) },
      { ...p, ...file.base, altForms: oneEach(p).map((f) => ({ ...f, ...file.forms[f.slug] })) });
    assert.equal(grid.stats, undefined);
  }
});

test("forms show their own details, with the species' where shared", () => {
  const details = (id: number, slug: string) => {
    const p = dex[id - 1];
    return { base: p, own: detailsFor(toDetailsFile(p), p.altForms.find((f) => f.slug === slug)) };
  };
  const mega = details(6, "charizard-mega-x");
  assert.notDeepEqual(mega.own.stats, mega.base.stats);
  assert.deepEqual(mega.own.levelUpMoves, mega.base.levelUpMoves);
  assert.equal(mega.own.flavorText, mega.base.flavorText);
  const alolan = details(37, "vulpix-alola");
  assert.notDeepEqual(alolan.own.levelUpMoves, alolan.base.levelUpMoves);
  // Never the standard form's entry: its own, or none.
  assert.equal(alolan.own.flavorText, undefined);
  const file = toDetailsFile(dex[36], [], {}, {}, undefined, {}, undefined, { "vulpix-alola": "Its own entry." });
  assert.equal(detailsFor(file, dex[36].altForms.find((f) => f.slug === "vulpix-alola")).flavorText, "Its own entry.");
  assert.equal(alolan.own.evolutionSteps, undefined);
  // Burmy's cloaks have no entry of their own, so they use Burmy's.
  const cloak = details(412, "burmy-sandy");
  assert.deepEqual(cloak.own.stats, cloak.base.stats);
});

test("the shelf knows how big every form is, where it isn't its standard one's size", async () => {
  const { default: all } = await import("./pokemon-data.json"), { toGridPokemon } = await import("./pokedexDetails");
  for (const p of all as unknown as Parameters<typeof toGridPokemon>[0][]) for (const f of toGridPokemon(p).altForms) {
    const own = p.altForms.find((x) => x.slug === f.slug);
    if (own?.heightM && own.heightM !== p.heightM) assert.equal(f.size?.[0], own.heightM, f.slug);
  }
});
