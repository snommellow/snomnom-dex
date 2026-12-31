// Builds lib/places.json: where each Pokémon was first found, from PokeAPI's tables of the games' encounters.
// Run: npm run generate:places
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DEX_REGIONS, dexRegionOf } from "../lib/dexRegions";
import { GAMES, SIDE_GAMES } from "../lib/games";
import { landOf } from "../lib/lands";
import { formNumber, type Place, type Scene } from "../lib/places";
import type { PokemonSummary } from "../lib/pokeapi";
import { formatName } from "../lib/pokemonNames";

const CSV = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv";
type Row = Record<string, string>;

async function table(name: string): Promise<Row[]> {
  const res = await fetch(`${CSV}/${name}.csv`);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  const [head, ...rows] = (await res.text()).trim().split("\n").map((line) => line.split(","));
  return rows.map((row) => Object.fromEntries(head.map((key, i) => [key, row[i]])));
}

// The version groups of each generation's own games, by the region its Pokémon are from.
const OWN: Record<string, string[]> = {
  Kanto: ["red-blue", "yellow"], Johto: ["gold-silver", "crystal"], Hoenn: ["ruby-sapphire", "emerald", "firered-leafgreen"], Sinnoh: ["diamond-pearl", "platinum"], Unova: ["black-white", "black-2-white-2"],
  Kalos: ["x-y"], Alola: ["sun-moon", "ultra-sun-ultra-moon", "lets-go-pikachu-lets-go-eevee"],
};
// Since then every region is only in its own.
const gamesOf = (region: string) => OWN[region] ?? GAMES.filter((g) => g.regions[0] === region).flatMap((g) => g.groups);
// New in The Teal Mask, which is set in Kitakami.
const KITAKAMI = new Set([1011, 1012, 1013, 1014, 1015, 1016, 1017, 1019, 1025]);

// Not a place the Pokémon lives, so only used when there is nothing else.
const NOT_WILD = new Set(["gift", "gift-egg", "npc-trade", "max-raid", "roaming-grass", "roaming-water"]);
// Places every kind of Pokémon can turn up, whatever its home.
const ANYTHING_GOES = new Set(["dynamax-adventure", "island-scan"]);
// Not in the tables for their own region: the two first meet you in the storm on Route 7, and Mew was
// only ever found on its own island.
const ROAMS: Record<number, string> = { 151: "Faraway Island, Hoenn", 641: "Route 7, Unova", 642: "Route 7, Unova" };
// Side games and event discs.
const SIDE = [...SIDE_GAMES, "legends-za", "mega-dimension"];
const ON_WATER = /rod|surf|water|seaweed|feebas|bubbling/;

// Places whose name says what they look like, first match wins.
const BY_NAME: [RegExp, Scene][] = [
  [/seafloor|underwater|abyss|undersea/, "deepsea"],
  [/ice|icy|snow|frost|glac|seafoam|lanakila|crown|shoal|iceberg|circhester|route-(216|217)|acuity|galar-route-(8|10)$/, "icecave"],
  [/desert|sand|relic|route-111|haina|dust|ruins-of-(life|abundance)/, "orasdesert"],
  [/power-plant|new-mauville|p2|virbank|mansion|chateau|house|lab|hideout|silph|hq|laborator|factory|ship|mossdeep-space|castle|trash|aether/, "library"],
  [/pokemon-tower|lost-tower|graveyard|memorial|cemetery|celestial|mt-pyre/, "darkmeadow"],
  [/spear|pillar|tower|coronet|peak|summit|altar|hall-of-origin|dragonspiral|flower-paradise|stark|navel-rock/, "skypillar"],
  [/whirl-islands/, "leaderwallace"],
  [/dragons-den|giant-chasm/, "elite4drake"],
  [/cave|cavern|tunnel|mt-|mount|victory-road|grotto|chamber|-den-|mine|ruins|path|hollow|well|falls|island-ruins|tomb|terminus|pit|underground|volcan|magma|chimney|ember|stadium|wela|heatran|reversal/, "earthycave"],
  [/forest|woods|jungle|garden|grove|swamp|marsh|park|tree|bog/, "forest"],
  [/beach|shore|bay|islet|cape|sevault|water-path|treasure/, "beach"],
  [/city/, "city"],
  [/town|village|postwick|resort/, "aquacordetown"],
];
const BY_HABITAT: Record<string, Scene> = {
  "1": "earthycave", "2": "forest", "3": "meadow", "4": "desert", "6": "desert", "7": "orassea", "8": "city", "9": "beach",
};
// Order matters: the rarer look wins for two types.
const BY_TYPE: [string, Scene][] = [
  ["ice", "icecave"], ["water", "orassea"], ["ghost", "darkmeadow"], ["dark", "darkcity"], ["ground", "orasdesert"], ["rock", "desert"],
  ["dragon", "elite4drake"], ["steel", "earthycave"], ["fire", "desert"], ["bug", "forest"], ["grass", "forest"], ["poison", "forest"],
  ["psychic", "darkmeadow"],
];

function pickScene(types: string[], habitat: string, slug = "", method = ""): Scene {
  let named = BY_NAME.find(([words]) => words.test(slug))?.[1];
  // Handed over in a town, or an ice type met in one: show where it would live instead.
  if (named && ["city", "aquacordetown", "library"].includes(named) && (NOT_WILD.has(method) || types.includes("ice"))) named = undefined;
  const wet = ON_WATER.test(method);
  if (wet && (named === "earthycave" || named === "icecave")) return named === "icecave" ? "icecave" : "leaderwallace";
  if (named === "earthycave" && types.includes("water")) return "leaderwallace";
  if (wet) return named === "deepsea" ? "deepsea" : types.includes("water") && habitat !== "9" ? "orassea" : "beach";
  if (named) return named;
  if (types.includes("ground") && !types.includes("water")) return "orasdesert";
  // Mountain and rough country: bare rock only for those at home on it.
  if (/[46]/.test(habitat) && !types.some((t) => /rock|ground|fire|fighting|steel/.test(t))) return "meadow";
  return BY_HABITAT[habitat] ?? BY_TYPE.find(([type]) => types.includes(type))?.[1] ?? "meadow";
}

// Paradox Pokémon live in Area Zero.
const PARADOX = new Set([...Array.from({ length: 12 }, (_, i) => 984 + i), 1005, 1006, 1007, 1008, 1009, 1010, 1020, 1021, 1022, 1023, 1024]);

async function main() {
  const [encounters, slots, methods, areas, locations, names, versions, regions, species, groups] = await Promise.all(
    ["encounters", "encounter_slots", "encounter_methods", "location_areas", "locations", "location_names", "versions", "regions", "pokemon_species", "version_groups"].map(table),
  );
  const by = (rows: Row[], key: string, value: string) => new Map(rows.map((r) => [r[key], r[value]]));
  const slotMethod = by(slots, "id", "encounter_method_id"), methodName = by(methods, "id", "identifier");
  const areaPlace = by(areas, "id", "location_id"), areaSlug = by(areas, "id", "identifier");
  const placeRegion = by(locations, "id", "region_id"), placeSlug = by(locations, "id", "identifier");
  const placeName = by(names.filter((r) => r.local_language_id === "9"), "location_id", "name");
  const game = by(versions, "id", "version_group_id"), regionSlug = by(regions, "id", "identifier");
  const groupName = by(groups, "id", "identifier");
  const parent = by(species, "id", "evolves_from_species_id"), habitat = by(species, "id", "habitat_id");
  const proper = (slug = "") => slug && slug[0].toUpperCase() + slug.slice(1);

  // For each region a Pokémon lives in, the earliest game it turns up in; there, wild before given, then the lowest level.
  type Hit = { rank: number[]; row: Row; method: string };
  const first = new Map<string, Hit>();
  for (const row of encounters) {
    const group = Number(game.get(row.version_id));
    if (SIDE.includes(groupName.get(String(group))!)) continue;
    const id = Number(row.pokemon_id), method = methodName.get(slotMethod.get(row.encounter_slot_id)!)!;
    if (ANYTHING_GOES.has(method)) continue;
    const slug = placeSlug.get(areaPlace.get(row.location_area_id)!)!;
    if (/friend-safari/.test(slug)) continue;
    const given = NOT_WILD.has(method) || /prize|corner/.test(areaSlug.get(row.location_area_id)!);
    const rank = [DEX_REGIONS.findIndex((r) => gamesOf(r.name).includes(groupName.get(String(group))!)) + 1 || 99, given ? 1 : 0, Number(row.min_level), group, Number(slug.match(/\d+$/)?.[0] ?? 0)];
    const key = `${id} ${proper(regionSlug.get(placeRegion.get(areaPlace.get(row.location_area_id)!)!))}`;
    const best = first.get(key)?.rank;
    const i = best ? rank.findIndex((n, k) => n !== best[k]) : 0;
    if (!best || (i >= 0 && rank[i] < best[i])) first.set(key, { rank, row, method });
  }

  const pokemon = JSON.parse(readFileSync(join(process.cwd(), "lib/pokemon-data.json"), "utf-8")) as PokemonSummary[];
  const base = new Map(pokemon.map((p) => [p.id, p]));
  const homeOf = (id: number) => dexRegionOf(id).name;

  const found = (number: number, region: string, types: string[], speciesId: number): Place | null => {
    const hit = first.get(`${number} ${region}`);
    if (!hit) return null;
    const location = areaPlace.get(hit.row.location_area_id)!, slug = placeSlug.get(location)!;
    const name = (placeName.get(location) ?? "").replace(new RegExp(`^${region} `), "").replace(/^Roaming (the )?/, "").replace(/"/g, "");
    if (!name) return null;
    return { scene: pickScene(types, habitat.get(String(speciesId)) ?? "", `${slug}-${areaSlug.get(hit.row.location_area_id)}`.replace(/-$/, ""), hit.method), name: name === region ? region : `${name}, ${region}` };
  };
  const grown = new Map([...parent].filter(([, from]) => from).map(([to, from]) => [Number(from), Number(to)]));
  // Its own region comes first: wherever its family (itself, then its earlier stages) first lived there.
  const placeOf = (id: number): Place => {
    const p = base.get(id)!, region = homeOf(id);
    if (ROAMS[id]) return { scene: pickScene(p.types, habitat.get(String(id)) ?? ""), name: ROAMS[id] };
    const family = [id];
    for (let at = Number(parent.get(String(id))); at && base.has(at); at = Number(parent.get(String(at)))) family.push(at);
    // A baby added later has no earlier stage, so look at what it grows into.
    if (family.length === 1 && grown.has(id) && !first.has(`${id} ${region}`)) family.push(grown.get(id)!);
    const [home] = family.flatMap((at) => {
      const place = found(at, region, base.get(at)!.types, at);
      return place && place.name !== region ? [{ at, place, rank: first.get(`${at} ${region}`)!.rank[0] }] : [];
    }).sort((x, y) => x.rank - y.rank);
    if (home) return home.at === id ? home.place : { ...home.place, as: formatName(base.get(home.at)!.name) };
    return { scene: pickScene(p.types, habitat.get(String(id)) ?? ""), name: KITAKAMI.has(id) ? "Kitakami" : region };
  };

  const photos = JSON.parse(readFileSync(join(process.cwd(), "lib/place-photos.json"), "utf-8")) as {
    places: Record<string, { file: string; left?: boolean; near?: boolean }>;
    // Where only the region is known, a landscape from it that suits the type.
    regions: Record<string, Record<string, string[]>>;
  };
  const withPhoto = (place: Place, id: number, types: string[]): Place => {
    const exact = photos.places[place.name], region = photos.regions[place.name];
    if (exact) return { ...place, photo: exact.file, ...(exact.left && { left: true }), ...(exact.near && { near: true }) };
    if (!region) return place;
    const kinds = PARADOX.has(id) && region.zero ? ["zero"] : [...types, "*"];
    const pool = kinds.map((kind) => region[kind]).find(Boolean);
    return pool ? { ...place, photo: pool[id % pool.length] } : place;
  };

  const places: Record<number, Place> = {};
  for (const p of pokemon) {
    places[p.id] = withPhoto(placeOf(p.id), p.id, p.types);
    for (const f of p.altForms) {
      const number = formNumber(f.artworkUrl, p.id);
      if (number === p.id) continue;
      const land = landOf(f.slug), region = land && land[0].toUpperCase() + land.slice(1);
      // Megas and the like come from wherever the Pokémon does; regional forms have a home of their own.
      places[number] = region
        ? withPhoto(found(number, region, f.types ?? p.types, 0) ?? { scene: pickScene(f.types ?? p.types, ""), name: region }, p.id, f.types ?? p.types)
        : places[p.id];
    }
  }
  writeFileSync(join(process.cwd(), "lib/places.json"), `{\n${Object.entries(places).map(([id, place]) => `"${id}": ${JSON.stringify(place)}`).join(",\n")}\n}\n`);
  console.log(`${Object.keys(places).length} Pokémon and forms`);
}

main().catch((e) => { console.error(e); process.exit(1); });
