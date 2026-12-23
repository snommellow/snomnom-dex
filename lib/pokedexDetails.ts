// The Pokédex page only ships what the grid needs. Everything the detail view adds (stats, moves,
// descriptions…) lives in one small file per Pokémon, loaded when its card is opened.
import { pickDetails, type AltForm, type PokemonDetails, type PokemonSummary } from "./pokeapi";

type SpeciesDetails = PokemonDetails & Pick<PokemonSummary, "flavorText" | "eggGroups" | "evolutionSteps">;

export interface DetailsFile {
  base: SpeciesDetails;
  forms: Record<string, PokemonDetails>;
}

function withoutDetails<T extends PokemonDetails>(entry: T): T {
  const slim = { ...entry };
  for (const key of Object.keys(pickDetails(entry)) as (keyof PokemonDetails)[]) delete slim[key];
  return slim;
}

export function toGridPokemon(p: PokemonSummary): PokemonSummary {
  const slim = withoutDetails(p);
  delete slim.flavorText;
  delete slim.eggGroups;
  delete slim.evolutionSteps;
  slim.altForms = p.altForms.map(withoutDetails);
  return slim;
}

export function toDetailsFile(p: PokemonSummary): DetailsFile {
  return {
    base: { ...pickDetails(p), flavorText: p.flavorText, eggGroups: p.eggGroups, evolutionSteps: p.evolutionSteps },
    forms: Object.fromEntries(p.altForms.map((f) => [f.slug, pickDetails(f)])),
  };
}

// A form shows its own stats, abilities and size where known, and the species' shared info.
// Regional forms skip the description and evolutions, which are about the standard form.
export function detailsFor({ base, forms }: DetailsFile, form?: Pick<AltForm, "slug" | "displayCategory">): SpeciesDetails {
  if (!form) return base;
  const regional = form.displayCategory === "regional";
  const own = forms[form.slug];
  const details = { ...(own?.stats ? own : pickDetails(base)) };
  if (!details.levelUpMoves?.length && !regional) {
    details.levelUpMoves = base.levelUpMoves;
    details.movesGame = base.movesGame;
  }
  return {
    ...details,
    eggGroups: base.eggGroups,
    ...(regional ? {} : { flavorText: base.flavorText, evolutionSteps: base.evolutionSteps }),
  };
}

const loaded = new Map<number, Promise<DetailsFile>>();

export function loadDetails(id: number): Promise<DetailsFile> {
  let request = loaded.get(id);
  if (!request) {
    request = fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/pokedex-details/${id}.json`).then((res) => {
      if (!res.ok) throw new Error(`Details for #${id} failed to load (${res.status})`);
      return res.json() as Promise<DetailsFile>;
    });
    loaded.set(id, request);
    // Don't remember failures, so opening the card again retries.
    request.catch(() => loaded.delete(id));
  }
  return request;
}
