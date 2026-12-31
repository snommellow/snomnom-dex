import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import JourneyClient from "@/components/JourneyClient";
import { gameFont } from "@/lib/bookFont";
import type { GameFactsData } from "@/lib/gameFacts";
import { bitOf, gameOf, GAMES } from "@/lib/games";
import { everyLeader, type Candidate } from "@/lib/journey";
import type { PokemonSummary } from "@/lib/pokeapi";
import { formatName } from "@/lib/pokemonNames";
import { pictureUrl, type TrainerFacts } from "@/lib/trainerBooks";
import { landOf } from "@/lib/lands";

export const metadata: Metadata = { title: "My Journey — Snomnom Dex" };

const readJson = (file: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "lib", file), "utf-8"));

export default function JourneyPage() {
  const facts = readJson("game-facts.json") as GameFactsData, trainers = readJson("trainer-facts.json") as Record<string, TrainerFacts>;
  const { forms: inGames } = readJson("game-dexes.json") as { forms: Record<string, string[]> };
  const everyone: Candidate[] = (readJson("pokemon-data.json") as PokemonSummary[]).sort((a, b) => a.id - b.id).map(({ id, name, familyId, altForms }) => ({
    id, name: formatName(name), familyId, games: Object.keys(facts.pokemon[id] ?? {}).reduce((sum, code) => sum | bitOf(code), 0),
    forms: altForms.filter((f) => landOf(f.slug) && !f.slug.endsWith("-zen") && f.homeSpriteUrl).map((f) => ({ slug: f.slug, name: f.displayName, image: f.homeSpriteUrl!, games: (inGames[f.slug] ?? []).filter((c) => gameOf(c)).reduce((sum, code) => sum | bitOf(code), 0) })),
  }));
  // Each leader as they were drawn in that game, or in the nearest one.
  const faces = Object.fromEntries(GAMES.map(({ code }) => [code, Object.fromEntries(everyLeader(code).map((name) => {
    const drawn = trainers[name].sprites.filter((s) => s.kind === "battle"), { file } = drawn.find((s) => s.game === code) ?? drawn[0];
    return [name, { url: pictureUrl(file, file[1] <= 640 ? "whole" : 400), wide: file[1] > file[2] * 1.4 }];
  }))]));
  return <div className={gameFont.variable}><JourneyClient everyone={everyone} faces={faces} /></div>;
}
