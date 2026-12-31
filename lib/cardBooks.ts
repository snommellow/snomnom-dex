// Read from the lists while the site is built.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { PokemonSummary } from "./pokeapi";
import { formatName } from "./pokemonNames";
import { toDisplayName } from "./tcgapi";
import { bookFinder } from "./tcgSets";
import { toShelf } from "./trainerShelf";

const read = (file: string) => JSON.parse(readFileSync(join(process.cwd(), "lib", file), "utf-8"));
/** The book any card belongs to, by its name. */
export function cardBooks() {
  const pokemon = read("pokemon-data.json") as PokemonSummary[], shelf = toShelf(read("trainer-data.json"), read("trainer-facts.json"));
  return bookFinder(pokemon.flatMap((p) => [toDisplayName(p.name), formatName(p.name)].map((n) => [n, p.id] as [string, number])), shelf.map((t) => t.name));
}
