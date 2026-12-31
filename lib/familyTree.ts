// One tree for a whole family: every evolution, and every form right next to whoever takes it.
// An Alolan Vulpix has its own branch to an Alolan Ninetales, and a Galarian Meowth its own to Perrserker.
import type { AltForm, EvolutionStep, PokemonSummary } from "./pokeapi";
import { formatName } from "./pokemonNames";
import { LANDS, landOf, LAND_SLUGS } from "./lands";

type Region = string;

// Regional forms that evolve in their own way. The rest do it like the standard form.
const OWN_WAY: Record<string, string> = {
  "raticate-alola": "Level 20 at night",
  "sandslash-alola": "Use Ice Stone",
  "ninetales-alola": "Use Ice Stone",
  "persian-alola": "Level up with high friendship",
  "marowak-alola": "Level 28 at night",
  "slowbro-galar": "Use Galarica Cuff",
  "slowking-galar": "Use Galarica Wreath",
  "darmanitan-galar-standard": "Use Ice Stone",
  "electrode-hisui": "Use Leaf Stone",
  "decidueye-hisui": "Level 36",
};

export interface Relative {
  // The form's name, or the number of the Pokémon as it usually is.
  key: string;
  id: number;
  slug?: string;
  from: string | null;
  // Reached by evolving, or another form of the one it comes from.
  link: "evolution" | "form";
  name: string;
  how: string | null;
  image?: string;
  types: string[];
}

const regionOf = landOf;
// "Level 28 (Galarian form only)" -> galar
const regionNeeded = (how: string | null) => LAND_SLUGS.find((r) => how?.endsWith(`(${LANDS[r][0]} form only)`));

export function familyTree(steps: EvolutionStep[], relatives: Pick<PokemonSummary, "id" | "name" | "types" | "altForms">[], ways?: Record<string, string>): Relative[] {
  const known = relatives.filter((p) => !steps.length || steps.some((s) => s.id === p.id));
  const line: EvolutionStep[] = steps.length ? steps : known.slice(0, 1).map((p) => ({ id: p.id, name: p.name, fromId: null, method: null }));
  const formsOf = (id: number) => known.find((p) => p.id === id)?.altForms ?? [];
  const typesOf = (id: number) => known.find((p) => p.id === id)?.types ?? [];
  const tree = new Map<string, Relative>();
  const asForm = (f: AltForm, id: number, from: string | null, link: Relative["link"], how: string | null) =>
    tree.set(f.slug, { key: f.slug, id, slug: f.slug, from, link, name: f.displayName, how, image: f.homeSpriteUrl ?? f.artworkUrl ?? undefined, types: f.types });

  const evolve = (region?: Region) => {
    for (const s of line) {
      const need = regionNeeded(s.method);
      const form = region && formsOf(s.id).find((f) => regionOf(f.slug) === region);
      if (!form && need !== region) continue;
      const parentForm = region && s.fromId !== null && formsOf(s.fromId).find((f) => regionOf(f.slug) === region);
      const from = s.fromId === null ? null : parentForm ? parentForm.slug : String(s.fromId);
      const how = s.method?.replace(/ \([A-Za-z-]+ form only\)$/, "") ?? null;
      if (form) asForm(form, s.id, from, "evolution", ways ? ways[form.slug] ?? null : OWN_WAY[form.slug] ?? how);
      else {
        // Only a White-Striped Basculin evolves.
        const stripe = /\(White-Striped form only\)$/.test(s.method ?? "") && s.fromId !== null && formsOf(s.fromId).find((f) => f.slug.endsWith("white-striped"));
        tree.set(String(s.id), { key: String(s.id), id: s.id, from: stripe ? stripe.slug : from, link: "evolution", name: formatName(s.name), how: ways ? ways[s.id] ?? null : how, types: typesOf(s.id) });
      }
    }
  };
  evolve();
  for (const region of LAND_SLUGS) evolve(region);

  // Megas, Gigantamax and the like hang on whoever changes into them: the longest name theirs starts with.
  for (const { id } of line) {
    for (const f of formsOf(id)) {
      if (tree.has(f.slug)) continue;
      const own = [...tree.values()].filter((r) => r.id === id);
      const region = regionOf(f.slug);
      const from = own.filter((r) => r.slug && f.slug.startsWith(`${r.slug}-`)).sort((a, b) => b.key.length - a.key.length)[0]
        ?? own.find((r) => region && regionOf(r.slug) === region) ?? own.find((r) => !r.slug) ?? own[0];
      asForm(f, id, from?.key ?? null, "form", null);
    }
  }
  return [...tree.values()];
}
