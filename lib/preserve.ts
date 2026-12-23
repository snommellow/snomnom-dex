// Rules for merging a fresh data refresh with the previous one, so a failed lookup can never drop
// a Pokémon or swap a good card for nothing (or a worse one). Pure functions, no network.
import type { AltForm, PokemonSummary } from "./pokeapi";
import { ptcgIdFromTcgdexUrl } from "./tcgdexCards";
import type { TrainerEntry } from "./trainerapi";

export interface CardPick {
  url: string | null;
  // Full-bleed background vs. a bordered card cropped to its art. Full-bleed is always better.
  fullBleed: boolean;
  // Tier rank from pickTcgUrl (lower = better); only set for full-bleed cards.
  rank?: number;
}

// "https://images.pokemontcg.io/sv8/195_hires.png" and
// "https://images.scrydex.com/pokemon/me2pt5-276/large" → "sv8-195" / "me2pt5-276"
export function cardIdFromUrl(url: string): string | null {
  const ptcg = url.match(/images\.pokemontcg\.io\/([^/]+)\/([^/_.]+)/);
  if (ptcg) return `${ptcg[1]}-${ptcg[2]}`;
  return url.match(/images\.scrydex\.com\/pokemon\/([^/]+)/)?.[1] ?? ptcgIdFromTcgdexUrl(url);
}

// lookupsFailed: some lookup that feeds this pick gave up, so `next` may only be second best.
// pinnedUrl: hand-picked card for this entry; always wins.
// isRejected: cards that were deliberately ruled out and must not be kept alive.
export function shouldKeepOldCard(
  next: CardPick,
  old: CardPick,
  opts: { lookupsFailed: boolean; pinnedUrl?: string; isRejected?: (card: CardPick) => boolean },
): boolean {
  if (!old.url) return false;
  if (next.url === old.url && next.fullBleed === old.fullBleed) return false;
  if (next.url && next.url === opts.pinnedUrl) return false;
  if (opts.isRejected?.(old)) return false;
  if (!next.url) return true;
  if (!opts.lookupsFailed) return false;
  if (next.fullBleed !== old.fullBleed) return old.fullBleed;
  if (!next.fullBleed) return true;
  // Unknown rank can't be proven better, so it doesn't replace anything.
  return !(next.rank !== undefined && old.rank !== undefined && next.rank < old.rank);
}

export function baseCard(p: PokemonSummary): CardPick {
  if (p.bgCandidates.length) return { url: p.bgCandidates[0], fullBleed: true, rank: p.cardRank };
  return { url: p.regularCardUrl ?? null, fullBleed: false };
}

export function formCard(f: AltForm): CardPick {
  if (f.tcgUrl) return { url: f.tcgUrl, fullBleed: true, rank: f.cardRank };
  return { url: f.regularCardUrl ?? null, fullBleed: false };
}

export function restoreBaseCard(p: PokemonSummary, old: PokemonSummary): void {
  p.bgCandidates = old.bgCandidates;
  p.regularCardUrl = old.regularCardUrl;
  p.cardRank = old.cardRank;
}

export function restoreFormCard(f: AltForm, old: AltForm): void {
  f.tcgUrl = old.tcgUrl;
  f.regularCardUrl = old.regularCardUrl;
  f.cardRank = old.cardRank;
}

// Restores Pokédex details and alt forms that are missing only because their lookup failed.
export function restoreDetails(
  p: PokemonSummary,
  old: PokemonSummary,
  failed: { species: boolean; chain: boolean; formSlugs: Set<string> },
): void {
  if (failed.species) {
    p.genus = old.genus;
    p.flavorText = old.flavorText;
    p.eggGroups = old.eggGroups;
  }
  if (failed.species || failed.chain) {
    p.familyId = old.familyId;
    p.familyOrder = old.familyOrder;
    p.evolutionSteps = old.evolutionSteps;
  }
  p.spriteUrl ??= old.spriteUrl;
  p.artworkUrl ??= old.artworkUrl;

  const oldEffects = new Map((old.abilities ?? []).map((a) => [a.name, a.effect]));
  for (const a of p.abilities ?? []) a.effect ??= oldEffects.get(a.name) ?? null;
  for (const f of p.altForms) {
    const oldForm = old.altForms.find((o) => o.slug === f.slug);
    const oldFormEffects = new Map((oldForm?.abilities ?? []).map((a) => [a.name, a.effect]));
    for (const a of f.abilities ?? []) a.effect ??= oldFormEffects.get(a.name) ?? null;
  }

  const fresh = new Map(p.altForms.map((f) => [f.slug, f]));
  const lost = old.altForms.filter((f) => !fresh.has(f.slug) && (failed.species || failed.formSlugs.has(f.slug)));
  if (lost.length) {
    const kept = old.altForms.flatMap((f) => fresh.get(f.slug) ?? (lost.includes(f) ? f : []));
    const keptSlugs = new Set(kept.map((f) => f.slug));
    p.altForms = [...kept, ...p.altForms.filter((f) => !keptSlugs.has(f.slug))];
  }
}

// Puts back every previously known Pokémon that this run failed to fetch, in dex order.
export function restoreMissingPokemon(pokemon: PokemonSummary[], previous: PokemonSummary[]): PokemonSummary[] {
  const ids = new Set(pokemon.map((p) => p.id));
  return [...pokemon, ...previous.filter((p) => !ids.has(p.id))].sort((a, b) => a.id - b.id);
}

const CLASSIC_CARD_ID_RE = /^(base|gym|neo|ecard)/i;

// 0 = the print this entry is meant to show, 1 = anything else, 2 = nothing.
function trainerArtTier(t: TrainerEntry): number {
  if (!t.imageUrl) return 2;
  const cardId = cardIdFromUrl(t.imageUrl);
  if (!cardId) return 1;
  // Generic classes prefer the original bordered print over a modern full art.
  if (t.roles.includes("Trainer Class") && CLASSIC_CARD_ID_RE.test(cardId)) return 0;
  return t.isFullArt ? 0 : 1;
}

export function shouldKeepOldTrainerArt(
  next: TrainerEntry,
  old: TrainerEntry,
  opts: { lookupsFailed: boolean; isRejected?: (cardId: string) => boolean },
): boolean {
  if (!old.imageUrl || next.imageUrl === old.imageUrl) return false;
  const oldCardId = cardIdFromUrl(old.imageUrl);
  if (oldCardId && opts.isRejected?.(oldCardId)) return false;
  if (!next.imageUrl) return true;
  return opts.lookupsFailed && trainerArtTier(next) >= trainerArtTier(old);
}
