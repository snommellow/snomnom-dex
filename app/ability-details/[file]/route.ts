import { readFileSync } from "node:fs";
import { join } from "node:path";
import { abilityGames, holdersOf, type AbilityBook } from "@/lib/abilityDex";
import type { GameFactsData } from "@/lib/gameFacts";
import type { PokemonSummary } from "@/lib/pokeapi";

// Written out as static files (ability-details/static.json) by `next build`.
export const dynamic = "force-static";
export const dynamicParams = false;

const read = (file: string) => JSON.parse(readFileSync(join(process.cwd(), "lib", file), "utf-8"));
let all: { abilities: AbilityBook; held: ReturnType<typeof holdersOf> } | undefined;
const book = () => (all ??= { abilities: read("abilities.json"), held: holdersOf(read("pokemon-data.json") as PokemonSummary[], read("game-facts.json") as GameFactsData, (read("game-dexes.json") as { forms: Record<string, string[]> }).forms) });

export const generateStaticParams = () => Object.keys(book().abilities).filter((a) => book().held.has(a)).map((a) => ({ file: `${a}.json` }));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const id = (await params).file.replace(/\.json$/, ""), { abilities, held } = book();
  return Response.json({ games: abilityGames(abilities[id], held.get(id)), pics: abilities[id].pics });
}
