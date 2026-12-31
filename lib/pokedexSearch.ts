// Decides which cards the Pokédex shows for a search and type filter. Pure, so it can be tested.
import type { AltForm, PokemonSummary } from "./pokeapi";
import { baseFormLabel, formatName } from "./pokemonNames";

export interface PokedexEntry {
  pokemon: PokemonSummary;
  // False when only some of its alternate forms match ("mega charizard").
  showBase: boolean;
}

// "Mr. Mime" → "mr mime", "Farfetch'd" → "farfetchd", "Flabébé" → "flabebe"
function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’.:%]/g, "")
    .replace(/[^a-z0-9♀♂]+/g, " ")
    .trim();
}

// Includes the name with its spaces removed too, so "hooh" and "porygonz" work.
function searchText(names: string[], types: string[]): string {
  const text = normalize(names.join(" "));
  return `${text} ${names.map((n) => normalize(n).replace(/ /g, "")).join(" ")} ${types.join(" ")}`;
}

const baseText = (p: PokemonSummary) =>
  searchText([formatName(p.name), p.name, baseFormLabel(p.name) ?? ""], p.types);
const formText = (f: AltForm) => searchText([f.displayName, f.category === "gmax" ? "gmax" : ""], f.types);

export function searchPokedex(pokemon: PokemonSummary[], query: string, type: string | null, numbers?: Map<number, number> | null): PokedexEntry[] {
  const dexNumber = query.trim().match(/^#?0*(\d+)$/)?.[1];
  const words = normalize(query).split(" ").filter(Boolean);
  if (!words.length && !type) return pokemon.map((p) => ({ pokemon: p, showBase: true }));

  return pokemon.flatMap((p) => {
    const numberMatches = dexNumber !== undefined && (numbers?.get(p.id) ?? p.id) === Number(dexNumber);
    const matches = (text: () => string, types: string[]) => {
      if (type && !types.includes(type)) return false;
      if (numberMatches || !words.length) return true;
      if (dexNumber !== undefined) return false;
      const haystack = text();
      return words.every((w) => haystack.includes(w));
    };
    const showBase = matches(() => baseText(p), p.types);
    const altForms = p.altForms.filter((f) => matches(() => formText(f), f.types));
    if (!showBase && !altForms.length) return [];
    return [{ pokemon: altForms.length === p.altForms.length ? p : { ...p, altForms }, showBase }];
  });
}
