// Which form of a Pokémon a trainer has, from whatever a page says about it: the name of the form, its picture's name, or its types.
import type { PokemonSummary } from "./pokeapi";

export interface Told { /** What the French page calls the form. */ french?: string; /** What its picture is called. */ picture?: string; types?: string[]; female?: boolean; item?: string }
const OWN = new Set(["mega", "gmax", "regional"]);
const words = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter(Boolean);
const SMALL = new Set(["forme", "form", "mode", "style", "de", "du", "des", "d", "la", "le", "l", "les", "a", "au", "motif"]);
const telling = (s: string) => words(s).filter((w) => !SMALL.has(w));

/** The slug of its form. Nothing for the standard one, a regional one, or when nobody says. `land` is "" or "-alola" and the like. */
export function formTold(p: PokemonSummary, land: string, told: Told, frenchNames: Map<string, string>): string | undefined {
  const all = p.altForms.filter((f) => !OWN.has(f.displayCategory) && (!land || f.slug.includes(land))), base = (land && p.altForms.find((f) => f.slug.includes(land) && f.displayCategory === "regional")) || p;
  if (!all.length) return undefined;
  if (/^Rusted (Sword|Shield)$/.test(told.item ?? "")) { const crowned = all.find((f) => f.slug.endsWith("-crowned")); if (crowned) return crowned.slug; }
  const said = telling(told.french ?? "");
  if (said.length) { const like = all.filter((f) => { const its = telling(frenchNames.get(f.slug) ?? ""); return said.every((w) => its.includes(w)); }); if (like.length === 1) return like[0].slug; }
  const species = words(p.name)[0], seen = words(told.picture ?? "");
  const drawn = all.map((f) => ({ f, its: words(f.slug).filter((w) => w !== species && w !== land.slice(1)) })).filter(({ its }) => its.length && its.every((w) => seen.includes(w))).sort((a, b) => b.its.length - a.its.length)[0];
  if (drawn) return drawn.f.slug;
  const same = (a: string[]) => told.types?.length === a.length && a.every((t) => told.types!.includes(t)), typed = all.filter((f) => same(f.types));
  if (typed.length === 1 && !same(base.types)) return typed[0].slug;
  return told.female ? all.find((f) => f.slug.endsWith("-female"))?.slug : undefined;
}
/** Holding its own stone, it Mega Evolves, whether or not the page says so. */
export const willMega = (p: PokemonSummary, item?: string) => !!item && /ite(?: [XYZ])?$/.test(item) && item !== "Eviolite" && p.altForms.some((f) => f.displayCategory === "mega") && item.slice(0, 4).toLowerCase() === p.name.slice(0, 4);
