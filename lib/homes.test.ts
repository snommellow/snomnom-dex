import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { habitatsOf } from "./habitats";
import { homesOf } from "./homes";
import type { PokemonSummary } from "./pokeapi";
import { playersOf, trainersIn } from "./sizeCheck";
import { GAMES } from "./games";

const read = (file: string) => JSON.parse(readFileSync(join(import.meta.dirname, file), "utf-8"));
const all = read("pokemon-data.json") as PokemonSummary[], habitats = read("habitats.json"), places = read("places.json"), photos = read("place-photos.json");
const homes = (id: number, codes: string[]) => { const p = all.find((q) => q.id === id)!; return homesOf(habitatsOf(p, habitats)[""], places[id], id, p.types, codes, photos); };

test("a game's own Pokédex names a place in that game's region", () => {
  assert.match(homes(229, ["SV"]).SV[0].place.name, /, Paldea$/);
  assert.equal(homes(229, ["HGSS"]).HGSS[0].place.name, "Safari Zone, Johto");
  for (const p of all) for (const [code, list] of Object.entries(homes(p.id, GAMES.map((g) => g.code)))) for (const { region, place } of list) {
    assert.ok(!place.name || place.name === region || place.name.endsWith(`, ${region}`), `${p.name} ${code}: ${place.name}`);
  }
});

test("the players and trainers are those of the game", () => {
  assert.equal(playersOf("Safari Zone, Johto", "SV").girl.name, "Juliana");
  assert.equal(playersOf(undefined, "B2W2").boy.name, "Nate");
  assert.equal(playersOf(undefined, "ZA").girl.name, "Harmony");
  assert.deepEqual(trainersIn("SV"), ["Paldea"]);
  const regions = new Set((read("trainer-data.json") as { region: string }[]).map((t) => t.region));
  for (const g of GAMES) for (const r of trainersIn(g.code)!) assert.ok(regions.has(r), `${g.code} ${r}`);
  assert.equal(trainersIn(undefined), null);
});
