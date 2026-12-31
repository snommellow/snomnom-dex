import assert from "node:assert/strict";
import { test } from "node:test";
import { newSeries, type Known, type Row, type Tables } from "./series";

// A small world: one region and game that are known, and what comes after them.
const rows = (head: string, ...lines: string[]): Row[] => lines.map((l) => Object.fromEntries(head.split(",").map((k, i) => [k, l.split(",")[i] ?? ""])));
const world = (): Tables => ({
  generations: rows("id", "9", "10"),
  version_groups: rows("id,identifier,generation_id,order", "25,old-game,9,1", "33,winds-waves,10,3", "34,the-deep,10,4", "35,arena,10,5"),
  versions: rows("id,version_group_id,identifier", "1,25,old", "50,33,winds", "51,33,waves", "52,34,the-deep", "53,35,arena"),
  version_names: rows("version_id,local_language_id,name", "50,9,Winds", "51,9,Waves", "50,5,Vents", "51,5,Vagues"),
  version_group_regions: rows("version_group_id,region_id", "25,10", "33,12", "34,12"),
  region_names: rows("region_id,local_language_id,name", "10,9,Paldea", "12,9,Testia", "12,5,Testie", "7,9,Alola"),
  pokedexes: rows("id,region_id,identifier", "31,10,paldea", "40,12,testia", "41,12,abyss"),
  pokedex_version_groups: rows("pokedex_id,version_group_id", "31,25", "40,33", "41,33", "41,34"),
  pokedex_prose: rows("pokedex_id,local_language_id,name", "40,9,Testia", "41,9,Abyss"),
  pokemon_dex_numbers: rows("species_id,pokedex_id,pokedex_number", "1026,40,1", "1029,40,2", "1032,40,3", "1033,40,4", "906,40,5", "1033,41,1"),
  pokemon_species: rows("id,is_legendary", "906,0", "1025,0", ...[1026, 1027, 1028, 1029, 1030, 1031, 1032].map((n) => `${n},0`), "1033,1"),
  types: rows("id,identifier", "10,fire", "11,water", "12,grass"),
  pokemon_types: rows("pokemon_id,type_id", "1026,12", "1029,10", "1032,11"),
  pokemon_stats: rows("pokemon_id,base_stat", "1033,100"),
  pokemon: [],
  pokemon_forms: rows("id,form_identifier,pokemon_id,introduced_in_version_group_id,is_default,form_order", "1,alola,10091,17,1,1", ...[1026, 1027, 1028, 1029, 1030, 1031, 1032, 1033].map((n) => `${n},,${n},33,1,1`)),
  pokemon_form_names: rows("pokemon_form_id,local_language_id,form_name", "1,9,Alolan Form", "1,5,Forme d’Alola"),
});
const known: Known = { regions: [{ name: "Paldea", from: 906, to: 1025 }], games: [{ code: "SV", gen: 9, groups: ["old-game"] }], side: [] };

test("a new region starts with its first partners and ends with its last Pokémon", () => {
  const { regions, last } = newSeries(world(), known);
  assert.equal(last, 1025);
  assert.deepEqual(regions.map(({ name, french, from, to, hosts }) => ({ name, french, from, to, hosts })), [{ name: "Testia", french: "Testie", from: 1026, to: 1033, hosts: [1026, 1029, 1032] }]);
});

test("a new game brings its Pokédexes, and what follows it belongs to it", () => {
  const { games, more } = newSeries(world(), known);
  assert.deepEqual(games.map(({ code, name, french, groups, versions, regions, face, parts }) => ({ code, name, french, groups, versions, regions, face, parts: parts.map((p) => p.list) })), [
    { code: "WW", name: "Winds & Waves", french: "Pokémon Vents et Vagues", groups: ["winds-waves", "the-deep"], versions: ["winds", "waves"], regions: ["Testia"], face: 1033, parts: ["testia", "abyss"] },
  ]);
  assert.deepEqual(more, {});
});

test("more of a game that is known, and Pokémon who came with it", () => {
  const w = world();
  w.version_groups = rows("id,identifier,generation_id,order", "25,old-game,9,1", "26,old-more,9,2");
  w.version_group_regions = rows("version_group_id,region_id", "25,10", "26,10");
  w.pokedex_version_groups = rows("pokedex_id,version_group_id", "31,25", "41,25", "41,26");
  w.pokemon_forms = w.pokemon_forms.map((f) => ({ ...f, introduced_in_version_group_id: "26" }));
  const { regions, games, more, last } = newSeries(w, known);
  assert.deepEqual([regions, games, last], [[], [], 1033]);
  assert.deepEqual([more.SV.groups, more.SV.parts.map((p) => p.list)], [["old-more"], ["abyss"]]);
});

test("nothing new is nothing at all, and forms are named by their region", () => {
  const w = world();
  w.version_groups = w.version_groups.slice(0, 1);
  w.pokemon_species = w.pokemon_species.slice(0, 2);
  assert.deepEqual(newSeries(w, known), { lands: { alola: ["Alolan", "d'Alola"] }, last: 1025, regions: [], games: [], more: {} });
});
