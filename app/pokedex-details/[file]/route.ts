import { readFileSync } from "node:fs";
import { join } from "node:path";
import { adventureOf, type AdventureData, type Owner, type TrainerCard } from "@/lib/adventures";
import { ownersFrom } from "@/lib/trainerBooks";
import { booksOf } from "@/lib/trainerShelf";
import type { FamousData } from "@/lib/nicknames";
import { champFile, runners, type ChampData } from "@/lib/champions";
import type { FullArtCard } from "@/lib/fullArtCards";
import { factsOf, type GameFactsData, type MoveBook } from "@/lib/gameFacts";
import { goWays, type GoFile } from "@/lib/go";
import { habitatsOf } from "@/lib/habitats";
import { homesOf, type PlacePhotos } from "@/lib/homes";
import type { MoveInfo } from "@/lib/moves";
import { formNumber, type Place } from "@/lib/places";
import type { PokemonSummary } from "@/lib/pokeapi";
import { toDetailsFile, toDexIndex, toRunners } from "@/lib/pokedexDetails";
import { sleepFile, type SleepData } from "@/lib/sleep";
import { spritesOf } from "@/lib/sprites";
import { modelsOf } from "@/lib/models";
import { regularCard, type RegularCards } from "@/lib/regularCards";
import { fieldsOf, withStandings } from "@/lib/standings";
import { toStandins } from "@/lib/trainerFigures";
import { LAND_SLUGS } from "@/lib/lands";

// Written out as static files (pokedex-details/25.json) by `next build`.
export const dynamic = "force-static";
export const dynamicParams = false;

const readJson = (file: string) => JSON.parse(readFileSync(join(process.cwd(), "lib", file), "utf-8"));

let cards: Record<string, FullArtCard[]> | undefined;
let moves: Record<string, MoveInfo> | undefined;
let places: Record<string, Place> | undefined;
let go: { moves: GoFile["moves"]; entries: Record<string, GoFile["entries"]> } | undefined;
let habitats: Parameters<typeof habitatsOf>[1] | undefined;
let facts: GameFactsData | undefined;
let entries: Record<string, Record<string, string>> | undefined;
let formGames: Record<string, string[]> | undefined;
let effects: Map<string, string | null> | undefined;
let fields: ReturnType<typeof fieldsOf> | undefined;
let texts: Record<string, string> | undefined;
let sprites: Parameters<typeof spritesOf>[1] | undefined;
let regulars: RegularCards | undefined;
let champions: ChampData | undefined;
let asleep: SleepData | undefined;
let photos: PlacePhotos | undefined;
let adventures: AdventureData | undefined;
let famous: FamousData | undefined;
let people: Map<string, Omit<TrainerCard, "teams">> | undefined;
let owners: Map<string, Owner[]> | undefined;
let byFile: Map<string, PokemonSummary> | undefined;
function pokemonByFile() {
  byFile ??= new Map(
    (readJson("pokemon-data.json") as PokemonSummary[])
      .map((p) => [`${p.id}.json`, p]),
  );
  return byFile;
}

export function generateStaticParams() {
  return ["all.json", "trainers.json", "moves.json", "champions.json", ...pokemonByFile().keys()].map((file) => ({ file }));
}

// With only the moves this Pokémon knows.
function goFile(id: number, { moves, entries }: NonNullable<typeof go>): GoFile | undefined {
  const own = entries[id];
  const family = [...pokemonByFile().values()].filter((p) => p.familyId === pokemonByFile().get(`${id}.json`)!.familyId);
  return own && { ways: goWays(family, entries), entries: own, moves: Object.fromEntries(Object.values(own).flatMap((e) => [...e.fast, ...e.charged]).map((m) => [m, moves[m]])) };
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  facts ??= readJson("game-facts.json") as GameFactsData;
  if (file === "all.json") return Response.json(toDexIndex([...pokemonByFile().values()], readJson("genders.json"), facts));
  if (file === "trainers.json") return Response.json(toStandins(readJson("trainer-data.json"), readJson("trainer-figures.json")));
  champions ??= readJson("champions.json") as ChampData;
  if (file === "champions.json") return Response.json(toRunners(runners(champions), [...pokemonByFile().values()]));
  if (file === "moves.json") {
    const { names, moves, past, machines } = facts;
    return Response.json({ names, moves, past, machines, says: readJson("move-texts.json") } satisfies MoveBook);
  }
  const pokemon = pokemonByFile().get(file);
  if (!pokemon) return new Response("Not found", { status: 404 });
  cards ??= readJson("full-art-cards.json") as Record<string, FullArtCard[]>;
  moves ??= readJson("moves.json") as Record<string, MoveInfo>;
  places ??= readJson("places.json") as Record<string, Place>;
  go ??= readJson("go.json") as NonNullable<typeof go>;
  habitats ??= readJson("habitats.json") as NonNullable<typeof habitats>;
  entries ??= readJson("game-entries.json") as NonNullable<typeof entries>;
  formGames ??= (readJson("game-dexes.json") as { forms: Record<string, string[]> }).forms;
  effects ??= new Map([...pokemonByFile().values()].flatMap((p) => [p, ...p.altForms]).flatMap((p) => p.abilities?.map((a) => [a.name, a.effect] as const) ?? []));
  fields ??= fieldsOf([...pokemonByFile().values()], facts);
  texts ??= readJson("form-texts.json") as Record<string, string>;
  sprites ??= readJson("sprites.json") as NonNullable<typeof sprites>;
  const details = withStandings(toDetailsFile(pokemon, cards[pokemon.id], moves, places, goFile(pokemon.id, go), habitatsOf(pokemon, habitats), factsOf(pokemon, facts, entries[pokemon.id], effects, formNumber, formGames), texts), pokemon.altForms, fields);
  adventures ??= readJson("adventures.json") as AdventureData;
  people ??= new Map(toStandins(readJson("trainer-data.json"), readJson("trainer-figures.json")).map((t) => [t.name, t]));
  // The teams as they are now, each Pokémon with the form it fights in.
  owners ??= ownersFrom(readJson("trainer-facts.json"), [...people.keys()], booksOf(new Map([...pokemonByFile().values()].map((p) => [p.id, p]))));
  const trainersOf = (key: string) => (owners!.get(key) ?? []).flatMap((t) => (people!.has(t.name) ? [{ ...people!.get(t.name)!, ...t }] : []));
  const adventure = Object.fromEntries(["", ...LAND_SLUGS.map((l) => `-${l}`)].flatMap((land) => {
    const own = adventureOf(pokemon.id, land, adventures!, people!);
    const trainers = trainersOf(`${pokemon.id}${land}`);
    return own || trainers.length ? [[land, { episodes: [], partners: [], ...own, trainers }]] : [];
  }));
  const formTrainers = Object.fromEntries(pokemon.altForms.flatMap(({ slug }) => { const its = trainersOf(slug); return its.length ? [[slug, its]] : []; }));
  // Any other form that was in the anime has that to itself.
  for (const { slug } of pokemon.altForms) {
    const own = adventures.pokemon[slug] && adventureOf(slug, "", adventures, people);
    if (own) adventure[slug] = { ...own, trainers: [] };
  }
  asleep ??= readJson("sleep.json") as SleepData;
  const family = [...pokemonByFile().values()].filter((p) => p.familyId === pokemon.familyId).map((p) => p.id);
  famous ??= readJson("nicknames.json") as FamousData;
  photos ??= readJson("place-photos.json") as PlacePhotos;
  const homes = Object.fromEntries(["", ...pokemon.altForms.map((f) => f.slug)].flatMap((slug) => {
    const form = pokemon.altForms.find((f) => f.slug === slug), first = places![formNumber(form?.artworkUrl, pokemon.id)] ?? places![pokemon.id];
    const codes = Object.keys(details.games[slug] ?? {});
    return first && codes.length ? [[slug, homesOf(details.habitats[slug] ?? details.habitats[""] ?? [], first, pokemon.id, form?.types ?? pokemon.types, codes, photos!)]] : [];
  }));
  regulars ??= readJson("regular-cards.json") as RegularCards;
  const { sets, cards: byWho } = regulars;
  const regular = Object.fromEntries([["", String(pokemon.id)], ["?", `${pokemon.id}?`], ...pokemon.altForms.map((f) => [f.slug, f.slug])].flatMap(([slug, who]) => (byWho[who] ? [[slug, byWho[who].map((c) => regularCard(c, sets))]] : [])));
  return Response.json({ ...details, homes, regular, models: modelsOf(pokemon), adventures: adventure, formTrainers, nicknames: famous[pokemon.familyId], champ: champFile(pokemon.id, champions), sleep: sleepFile(pokemon.id, family, asleep), sprites: spritesOf(pokemon, sprites, details.games) });
}
