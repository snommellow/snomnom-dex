import { toDisplayName } from "./tcgapi";
// Every full-art card of each Pokémon, for the Card page of its book. Printed cards come from the
// pokemontcg.io data files on GitHub, Pocket cards from lib/pocketdb.ts. Built by
// `npm run generate:cards` into lib/full-art-cards.json; new sets are picked up by themselves.
import type { AltForm, PokemonSummary } from "./pokeapi";
import type { PocketDbCard } from "./pocketdb";
import { parseCardUrl } from "./cardImages";
import { ptcgIdFromTcgdexUrl } from "./tcgdexCards";
import { formatName, normalizeCardName as normalize } from "./pokemonNames";
import { POKEAPI_TO_TCG_TYPE } from "./pocketapi";
import { LAND_FIRST, landNamed } from "./lands";

export interface FullArtCard {
  name: string;
  set: string;
  thumb: string;
  url: string;
  // The forms it shows. Missing for the standard form.
  forms?: string[];
  // An illustration from edge to edge, the best kind for a cover.
  scene?: true;
  /** The Pokémon on it, where that is another one than the book is about. */
  of?: number;
}

export interface PrintedCard {
  id: string;
  name: string;
  number: string;
  rarity?: string;
  types?: string[];
  subtypes?: string[];
  attacks?: { name: string; damage?: string }[];
  abilities?: { name: string }[];
  nationalPokedexNumbers?: number[];
  images: { small: string; large: string };
}

const FULL_ART = new Set([
  "Illustration Rare", "Special Illustration Rare", "Ultra Rare", "Hyper Rare", "Mega Hyper Rare",
  "MEGA_ATTACK_RARE", "Shiny Ultra Rare", "Black White Rare", "Futuristic Rare",
  "Rare Ultra", "Rare Rainbow", "Rare Shiny GX", "Trainer Gallery Rare Holo", "Rare Holo VMAX",
]);

export function isFullArtPrint(card: Pick<PrintedCard, "id" | "name" | "number" | "rarity">): boolean {
  if (/^(TG|GG)\d+$/.test(card.number) || FULL_ART.has(card.rarity ?? "")) return true;
  // Black & White's secret rares are framed, apart from its EX cards.
  return card.rarity === "Rare Secret" && (!card.id.startsWith("bw") || /EX$/.test(card.name));
}

// AR, SR, SAR and IM are the one- to three-star illustrations, UR the gold crown cards.
export const POCKET_FULL_ART = new Set(["AR", "SR", "SAR", "IM", "SSR", "UR"]);

const COMMON = /\b(formes?|forms?|cloak|style|mode|breed)\b/gi;

// Which of a Pokémon's forms a card shows; undefined for the standard form.
export function formsOnCard(card: { name: string; types?: string[] }, base: Pick<PokemonSummary, "name" | "altForms">): string[] | undefined {
  const pick = (forms: AltForm[]) => (forms.length ? forms.map((f) => f.slug) : undefined);
  const region = landNamed(card.name);
  if (region) return pick(base.altForms.filter((f) => f.slug.includes(region)));

  if (/^(M|Mega) |[&] (M|Mega) /.test(card.name)) {
    const megas = base.altForms.filter((f) => /-mega/.test(f.slug));
    const letter = card.name.match(/ ([XYZ])\b/)?.[1].toLowerCase();
    const named = letter ? megas.filter((f) => f.slug.endsWith(`-${letter}`)) : megas;
    // Older "M Charizard-EX" cards don't say X or Y, but only one of them has a second type.
    const typed = named.filter((f) => card.types?.some((t) => t.toLowerCase() === f.types[1]));
    return pick(typed.length === 1 ? typed : named.length ? named : megas);
  }
  if (/ VMAX$/.test(card.name)) {
    const gmax = base.altForms.filter((f) => f.category === "gmax" || f.slug.endsWith("-eternamax"));
    if (gmax.length) return pick(gmax);
  }
  const words = (s: string) => normalize(s.replace(COMMON, " ")).split(/[\s-]+/).filter(Boolean);
  const own = new Set(words(formatName(base.name)));
  const onCard = new Set(words(card.name));
  return pick(base.altForms.filter((f) => {
    if (["mega", "gmax"].includes(f.category) || /-crowned$/.test(f.slug)) return false;
    const special = words(f.displayName).filter((w) => !own.has(w));
    return special.length > 0 && special.every((w) => onCard.has(w));
  }));
}

export interface Sortable { name: string; key: string; types?: string[]; tera?: boolean; text?: string }

// Forms that share their Pokémon's name on cards: Oricorio's styles, not a Mega or a regional form.
export const looksOf = (base: Pick<PokemonSummary, "altForms">) => base.altForms.filter((f) =>
  !["mega", "gmax"].includes(f.category) && !/-(mega|primal)\b/.test(f.slug) && !landNamed(f.displayName));
const energiesOf = (types: string[]) => new Set(types.flatMap((t) => POKEAPI_TO_TCG_TYPE[t] ?? []).map((t) => t.toLowerCase()));

/** The forms each of a Pokémon's cards shows, in the same order; undefined for the standard form. Where the name doesn't say,
 * the picture was looked at (`seen`, lib/card-forms.json: card keys by form). A card nobody has looked at yet goes by its
 * energy type, when the standard form never has that one, or by another print of the same card. `unsure` lists what's left. */
export function sortCards(cards: Sortable[], base: Pick<PokemonSummary, "name" | "types" | "altForms">, seen: Record<string, string[]> = {}): { forms: (string[] | undefined)[]; unsure: Sortable[] } {
  const looks = looksOf(base), unsure: Sortable[] = [];
  const picked = new Map(Object.entries(seen).flatMap(([slug, keys]) => keys.map((key) => [key, slug] as const)));
  const own = energiesOf(base.types);
  const sorted = cards.map((card): string[] | null | undefined => {
    const named = formsOnCard(card, base);
    if (named || !looks.length) return named;
    const pick = picked.get(card.key);
    if (pick !== undefined) return pick ? [pick] : undefined;
    if (card.types?.length && !card.tera && !card.types.some((t) => own.has(t.toLowerCase()))) {
      const typed = looks.filter((f) => card.types!.some((t) => energiesOf(f.types).has(t.toLowerCase())));
      if (typed.length) return typed.map((f) => f.slug);
    }
    return null;
  });
  return {
    forms: sorted.map((forms, i) => {
      if (forms !== null) return forms;
      const same = cards[i].text ? cards.findIndex((c, j) => sorted[j] !== null && c.name === cards[i].name && c.text === cards[i].text) : -1;
      if (same >= 0) return sorted[same] ?? undefined;
      unsure.push(cards[i]);
      return undefined;
    }),
    unsure,
  };
}

// The Pokémon a Pocket card is named after, without its region, "Mega" or "ex".
export function pocketPokemonName(name: string): string {
  return normalize(name.replace(/^Mega /, "").replace(LAND_FIRST, "").replace(/ ex$/, "").replace(/ [XY]$/, ""));
}

export function pocketCardsFor(cards: PocketDbCard[], base: PokemonSummary): PocketDbCard[] {
  const name = normalize(formatName(base.name));
  const formNames = new Set(base.altForms.map((f) => normalize(f.displayName)));
  return cards.filter((c) => (c.type ?? "pokemon") === "pokemon" && POCKET_FULL_ART.has(c.rarity)
    && (pocketPokemonName(c.name) === name || formNames.has(normalize(c.name.replace(/ ex$/, "")))));
}

// The same card can come from several picture hosts; this names it by set and number.
export function cardKey(url: string): string {
  const pocket = url.match(/\/tcgp\/([^/]+)\/(\d+)/) ?? url.match(/\/pocket\/([^/]+)\/.*?_(\d+)_/);
  if (pocket) return `pocket-${pocket[1]}-${Number(pocket[2])}`.toLowerCase();
  const promo = url.match(/\/tpci\/([^/]+)\/[^_]+_([^_]+)_/);
  if (promo) return `${promo[1]}-${promo[2].replace(/^0+/, "")}`.toLowerCase();
  const card = parseCardUrl(url);
  // "15_A" and "15_B" are two cards of the Classic Collection.
  return (card ? `${card.set}-${card.number}${url.match(/\/\d+_([A-D])(?:_hires)?\.png$/)?.[1] ?? ""}` : ptcgIdFromTcgdexUrl(url) ?? url).toLowerCase();
}

const SCENES = new Set(["Illustration Rare", "Special Illustration Rare", "Trainer Gallery Rare Holo"]);
export const isScene = (card: Pick<PrintedCard, "number" | "rarity">) => /^(TG|GG)\d+$/.test(card.number) || SCENES.has(card.rarity ?? "");
export const POCKET_SCENES = new Set(["AR", "SAR", "IM"]);

/** Better covers than the ones found by name, for a Pokémon whose cards don't say which form they show: a cover that shows another
 * form, is already on another of its books or could be an illustration makes way for a card of the form itself. By slug, "" for itself. */
export function betterCovers(p: PokemonSummary, cards: FullArtCard[]): Record<string, string> {
  const out: Record<string, string> = {}, looks = looksOf(p);
  const own = (slug: string) => cards.filter((c) => (slug ? c.forms?.includes(slug) : !c.forms));
  if (!looks.some((f) => own(f.slug).length)) return out;
  const used = new Set<string>();
  const cover = (slug: string, url: string | null | undefined) => {
    const its = own(slug), key = url && cardKey(url);
    const free = its.filter((c) => !used.has(cardKey(c.url)));
    // A card this list doesn't have stays, on a form only until there is an illustration of it.
    const known = cards.some((c) => cardKey(c.url) === key);
    const right = key && !used.has(key) && (its.some((c) => cardKey(c.url) === key) || (!known && (!slug || !free.some((c) => c.scene))));
    const best = right ? undefined : free.find((c) => c.scene) ?? free.find((c) => !/Shiny/.test(c.set)) ?? free[0];
    if (best) out[slug] = best.url;
    if (best || key) used.add(best ? cardKey(best.url) : key!);
  };
  cover("", p.bgCandidates[0]);
  for (const f of looks) cover(f.slug, f.tcgUrl);
  return out;
}

// The cards on one form's Card page, the one on its cover first.
export function galleryFor(cards: FullArtCard[], form: string | undefined, cover: { name: string; url: string; fullArt: boolean } | null): FullArtCard[] {
  const own = cards.filter((c) => (form ? c.forms?.includes(form) : !c.forms));
  if (!cover) return own;
  const key = cardKey(cover.url);
  const listed = own.find((c) => cardKey(c.url) === key);
  if (listed) return [listed, ...own.filter((c) => c !== listed)];
  if (!cover.fullArt && own.length) return own;
  return [{ name: cover.name, set: "", thumb: cover.url, url: cover.url }, ...own];
}

interface Kin { id: number; name: string; bgCandidates: string[]; regularCardUrl?: string | null; altForms: { slug: string; displayName: string; tcgUrl: string | null; regularCardUrl?: string | null }[] }
/** For who has only a few cards: those of its other forms, then the ones on its family's covers. */
export function relatedCards(have: FullArtCard[], cards: FullArtCard[], form: string | undefined, base: Kin, family: Kin[], most = 9): FullArtCard[] {
  const seen = new Set(have.map((c) => cardKey(c.url))), out: FullArtCard[] = [];
  const add = (card: FullArtCard) => { const key = cardKey(card.url); if (!seen.has(key) && out.length < most) { seen.add(key); out.push(card); } };
  const cover = (of: number, name: string, url: string | null | undefined, slug?: string) => { if (url && !url.includes("official-artwork")) add({ name, set: "", thumb: url, url, of, ...(slug ? { forms: [slug] } : {}) }); };
  cards.filter((c) => (form ? !c.forms?.includes(form) : c.forms)).forEach(add);
  for (const p of [base, ...family.filter((k) => k.id !== base.id)]) {
    cover(p.id, toDisplayName(p.name), p.bgCandidates[0] ?? p.regularCardUrl);
    for (const f of p.altForms) cover(p.id, f.displayName, f.tcgUrl ?? f.regularCardUrl, f.slug);
  }
  return out;
}
