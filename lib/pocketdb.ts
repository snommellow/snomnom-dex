// Pokémon TCG Pocket cards from a community database, for sets TCGdex hasn't added yet.
// https://github.com/flibustier/pokemon-tcg-pocket-database (MIT). Images come from Limitless.
// Used where TCGdex has no Pocket card. Set names aren't listed anywhere, so new sets just work.
import { recordLookupFailure } from "./lookupFailures";
import { LAND_FIRST } from "./lands";
import { POKEAPI_TO_TCG_TYPE } from "./pocketapi";
import { formatName, normalizeCardName as normalize } from "./pokemonNames";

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

const newestFirst = (cards: PocketDbCard[], rarities: string[]) =>
  cards.filter((c) => (c.type ?? "pokemon") === "pokemon" && rarities.includes(c.rarity)).reverse().sort((a, b) => rarities.indexOf(a.rarity) - rarities.indexOf(b.rarity));

// The illustrations of the plain Pokémon: its ex with a scene from edge to edge first (three stars, or two with a rainbow
// border), then the others, newest first (the database is in release order). A two-star without a scene (SR) isn't used.
// Matching the energy type as well keeps out regional forms listed under the plain name. A Pokémon that only exists in one
// region is listed with it: "Galarian Perrserker ex".
const POKEMON_RARITIES = ["IM", "SAR", "AR"];
const isSpecial = (c: PocketDbCard) => ["IM", "SAR"].includes(c.rarity) && / ex$/.test(c.name);
export function pocketDbPokemonCards(cards: PocketDbCard[], slug: string, gameTypes: string[], forms?: string[]): PocketDbCard[] {
  const name = normalize(formatName(slug)), others = new Set(forms?.map(normalize));
  const energies = new Set(gameTypes.flatMap((t) => POKEAPI_TO_TCG_TYPE[t] ?? []).map((t) => t.toLowerCase()));
  return newestFirst(cards, POKEMON_RARITIES).filter((c) => {
    const called = c.name.replace(/ ex$/, ""), bare = called.replace(LAND_FIRST, "");
    return (c.type ?? "pokemon") === "pokemon" && normalize(bare) === name && (bare === called || (!!forms && !others.has(normalize(called)))) && (energies.has(c.element ?? "") || (!c.element && isSpecial(c)));
  }).sort((a, b) => Number(isSpecial(b)) - Number(isSpecial(a)) || (isSpecial(a) ? 0 : cards.indexOf(b) - cards.indexOf(a)));
}

// Best first: three-star, two-star special illustration, two-star full art, one-star.
const FORM_RARITIES = ["IM", "SAR", "SR", "AR"];

// Full-art cards of a named form, e.g. "Mega Sceptile" → "Mega Sceptile ex". Best rarity, then newest.
export function pocketDbFormCards(cards: PocketDbCard[], displayName: string): PocketDbCard[] {
  const name = normalize(displayName);
  return newestFirst(cards, FORM_RARITIES).filter((c) => [name, `${name} ex`].includes(normalize(c.name)));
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

const keyOf = (url: string) => url.match(/\/pocket\/([^/]+)\/\1_(\d+)_|\/tcgp\/([^/]+)\/(\d+)\//)?.slice(1).filter(Boolean).map((x, i) => (i ? Number(x) : x)).join("-");

/** What would do better than the Pocket card already found: only a special one, when that isn't special itself. */
export function betterThan(current: string | null, all: PocketDbCard[], mine: PocketDbCard[]): PocketDbCard[] {
  if (!current) return mine;
  const now = all.find((c) => keyOf(pocketDbImageUrl(c)) === keyOf(current));
  return now && !isSpecial(now) ? mine.filter(isSpecial) : [];
}

async function fetchImage(name: string, current: string | null, find: (cards: PocketDbCard[]) => PocketDbCard[]): Promise<string | null> {
  const cards = await loadPocketDb();
  if (!cards) return current;
  const { url, complete } = await firstAvailableImage(betterThan(current, cards, find(cards)));
  if (!complete) recordLookupFailure(`pocket:${name}`);
  return url ?? current;
}

/** The Pocket card for a Pokémon: the one TCGdex gave, unless there is a better one in a set it doesn't have. */
export function fetchPocketDbImage(slug: string, gameTypes: string[], forms: string[], current: string | null = null, notThese: string[] = []): Promise<string | null> {
  return fetchImage(slug, current, (cards) => pocketDbPokemonCards(cards, slug, gameTypes, forms).filter((c) => !notThese.includes(pocketDbImageUrl(c))));
}

export function fetchPocketDbFormImage(displayName: string, current: string | null = null): Promise<string | null> {
  return fetchImage(displayName, current, (cards) => pocketDbFormCards(cards, displayName));
}
