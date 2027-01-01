// Everybody the Types app knows, and the forms that have types of their own. Made while the site is built.
import { canFly } from "./fliers";
import type { PokemonSummary } from "./pokeapi";
import { formNumber } from "./places";
import { formatName } from "./pokemonNames";
import type { Fighter } from "./typeMatch";

export function allFighters(pokemon: PokemonSummary[]): Fighter[] {
  return pokemon.toSorted((a, b) => a.id - b.id).flatMap((p) => {
    const might = (p.stats ?? []).reduce((n, s) => n + s.value, 0), own = p.types.join();
    return [{ id: p.id, look: p.id, name: formatName(p.name), types: p.types, might, ...(canFly(p) && { flies: true }) },
      ...p.altForms.filter((f) => f.types?.length && f.types.join() !== own && f.artworkUrl).map((f) => ({ id: p.id, look: formNumber(f.artworkUrl, p.id), slug: f.slug, name: f.displayName, types: f.types!, might, ...(canFly({ ...p, types: f.types! }) && { flies: true }) }))];
  });
}
