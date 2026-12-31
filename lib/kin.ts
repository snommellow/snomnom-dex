// Everyone else in a Pokémon's family, for the tabs at the bottom of its book.
import battleForms from "./battle-forms.json";
import type { AltForm, PokemonSummary } from "./pokeapi";

const brief = new Set<string>(battleForms);
/** Its relatives, each followed by its regional and other lasting forms: Wooper, then Paldean Wooper. What only appears in a battle is on its own page. */
export function kinOf(relatives: PokemonSummary[], id: number): { pokemon: PokemonSummary; form?: AltForm }[] {
  return relatives.filter((p) => p.id !== id).flatMap((pokemon) => [
    { pokemon },
    ...pokemon.altForms.filter((f) => f.displayCategory !== "mega" && f.displayCategory !== "gmax" && !brief.has(f.slug)).map((form) => ({ pokemon, form })),
  ]);
}
