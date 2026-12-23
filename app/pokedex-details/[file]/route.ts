import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { PokemonSummary } from "@/lib/pokeapi";
import { toDetailsFile } from "@/lib/pokedexDetails";

// Written out as static files (pokedex-details/25.json) by `next build`.
export const dynamic = "force-static";
export const dynamicParams = false;

let byFile: Map<string, PokemonSummary> | undefined;
function pokemonByFile() {
  byFile ??= new Map(
    (JSON.parse(readFileSync(join(process.cwd(), "lib/pokemon-data.json"), "utf-8")) as PokemonSummary[])
      .map((p) => [`${p.id}.json`, p]),
  );
  return byFile;
}

export function generateStaticParams() {
  return [...pokemonByFile().keys()].map((file) => ({ file }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const pokemon = pokemonByFile().get((await params).file);
  if (!pokemon) return new Response("Not found", { status: 404 });
  return Response.json(toDetailsFile(pokemon));
}
