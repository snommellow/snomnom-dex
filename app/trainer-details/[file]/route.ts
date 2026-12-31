import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { AdventureData } from "@/lib/adventures";
import type { GameFactsData } from "@/lib/gameFacts";
import type { PokemonSummary } from "@/lib/pokeapi";
import type { TrainerFacts } from "@/lib/trainerBooks";
import type { TrainerEntry } from "@/lib/trainerapi";
import { toTrainerFile } from "@/lib/trainerShelf";

// Written out as static files (trainer-details/brock.json) by `next build`.
export const dynamic = "force-static";
export const dynamicParams = false;

const readJson = (file: string) => JSON.parse(readFileSync(join(process.cwd(), "lib", file), "utf-8"));
let all: { trainers: Map<string, TrainerEntry>; facts: Record<string, TrainerFacts>; pokemon: Map<number, PokemonSummary>; moves: GameFactsData; adventures: AdventureData } | undefined;
const data = () => all ??= {
  trainers: new Map((readJson("trainer-data.json") as TrainerEntry[]).map((t) => [`${t.slug}.json`, t])),
  facts: readJson("trainer-facts.json"),
  pokemon: new Map((readJson("pokemon-data.json") as PokemonSummary[]).map((p) => [p.id, p])),
  moves: readJson("game-facts.json"),
  adventures: readJson("adventures.json"),
};

export const generateStaticParams = () => [...data().trainers.keys()].map((file) => ({ file }));

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { trainers, facts, pokemon, moves, adventures } = data(), entry = trainers.get((await params).file);
  if (!entry) return new Response("Not found", { status: 404 });
  return Response.json(toTrainerFile(entry, facts[entry.name], pokemon, moves, adventures));
}
