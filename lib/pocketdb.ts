// Pokémon TCG Pocket cards from a community database, for sets TCGdex hasn't added yet.
// https://github.com/flibustier/pokemon-tcg-pocket-database (MIT). Images come from Limitless.
// Used where TCGdex has no Pocket card. Set names aren't listed anywhere, so new sets just work.
import { recordLookupFailure } from "./lookupFailures";
import { POKEAPI_TO_TCG_TYPE } from "./pocketapi";
import { formatName } from "./pokemonNames";

const DB_BASE = "https://raw.githubusercontent.com/flibustier/pokemon-tcg-pocket-database/main/dist";
const IMAGE_BASE = "https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/pocket";

export interface PocketDbCard {
  set: string;
  number: number;
  name: string;
  rarity: string;
  // From a second file that can lag behind on the newest cards.
  type?: string;
  element?: string;
}

// "PROMO-A" 46 → .../P-A/P-A_046_EN_SM.webp
export function pocketDbImageUrl(card: Pick<PocketDbCard, "set" | "number">): string {
  const set = card.set.replace("PROMO-", "P-");
  return `${IMAGE_BASE}/${set}/${set}_${String(card.number).padStart(3, "0")}_EN_SM.webp`;
}

const normalize = (name: string) =>
  name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

// One-star ("AR") illustrations of the plain Pokémon, newest first (the database is in release order).
// Matching the energy type as well keeps out regional forms listed under the plain name.
export function pocketDbPokemonCards(cards: PocketDbCard[], slug: string, gameTypes: string[]): PocketDbCard[] {
  const name = normalize(formatName(slug));
  const energies = new Set(gameTypes.flatMap((t) => POKEAPI_TO_TCG_TYPE[t] ?? []).map((t) => t.toLowerCase()));
  return cards
    .filter((c) => c.type === "pokemon" && c.rarity === "AR" && normalize(c.name) === name && energies.has(c.element ?? ""))
    .reverse();
}

// Best first: three-star, two-star special illustration, two-star full art, one-star.
const FORM_RARITIES = ["IM", "SAR", "SR", "AR"];

// Full-art cards of a named form, e.g. "Mega Sceptile" → "Mega Sceptile ex". Best rarity, then newest.
export function pocketDbFormCards(cards: PocketDbCard[], displayName: string): PocketDbCard[] {
  const name = normalize(displayName);
  return cards
    .filter((c) => (c.type ?? "pokemon") === "pokemon" && FORM_RARITIES.includes(c.rarity) && [name, `${name} ex`].includes(normalize(c.name)))
    .reverse()
    .sort((a, b) => FORM_RARITIES.indexOf(a.rarity) - FORM_RARITIES.indexOf(b.rarity));
}

// Full-art ("SR") Supporter cards, newest first.
export function pocketDbTrainerCards(cards: PocketDbCard[], searchNames: string[]): PocketDbCard[] {
  const names = new Set(searchNames.map(normalize));
  return cards.filter((c) => (c.type ?? "supporter") === "supporter" && c.rarity === "SR" && names.has(normalize(c.name))).reverse();
}

async function fetchCardFile(file: string): Promise<PocketDbCard[] | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      if (attempt > 0) await new Promise((r) => setTimeout(r, 500 * attempt));
      const res = await fetch(`${DB_BASE}/${file}`);
      if (!res.ok) continue;
      const cards = (await res.json()) as PocketDbCard[];
      if (Array.isArray(cards) && cards.length) return cards;
    } catch { /* retry */ }
  }
  return null;
}

let database: Promise<PocketDbCard[] | null> | undefined;

// null when the database can't be reached.
export function loadPocketDb(): Promise<PocketDbCard[] | null> {
  database ??= (async () => {
    const [cards, extra] = await Promise.all([fetchCardFile("cards.json"), fetchCardFile("cards.extra.json")]);
    if (!cards || !extra) {
      recordLookupFailure("pocketdb:all");
      return null;
    }
    const key = (c: PocketDbCard) => `${c.set}-${c.number}`;
    const extraByKey = new Map(extra.map((c) => [key(c), c]));
    return cards.map((c) => ({ ...c, type: extraByKey.get(key(c))?.type, element: extraByKey.get(key(c))?.element }));
  })();
  return database;
}

// The first card whose picture exists. `complete` is false if a picture couldn't be checked.
export async function firstAvailableImage(cards: PocketDbCard[]): Promise<{ url: string | null; complete: boolean }> {
  let complete = true;
  for (const card of cards) {
    const url = pocketDbImageUrl(card);
    try {
      const res = await fetch(url, { method: "HEAD" });
      if (res.ok) return { url, complete };
      if (res.status !== 404 && res.status !== 403) complete = false;
    } catch {
      complete = false;
    }
  }
  return { url: null, complete };
}

async function fetchImage(name: string, find: (cards: PocketDbCard[]) => PocketDbCard[]): Promise<string | null> {
  const cards = await loadPocketDb();
  if (!cards) return null;
  const { url, complete } = await firstAvailableImage(find(cards));
  if (!complete) recordLookupFailure(`pocket:${name}`);
  return url;
}

export function fetchPocketDbImage(slug: string, gameTypes: string[]): Promise<string | null> {
  return fetchImage(slug, (cards) => pocketDbPokemonCards(cards, slug, gameTypes));
}

export function fetchPocketDbFormImage(displayName: string): Promise<string | null> {
  return fetchImage(displayName, (cards) => pocketDbFormCards(cards, displayName));
}
