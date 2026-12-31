#!/usr/bin/env tsx
// Generates lib/card-image-sets.json: which of the cards we show have a smaller picture on TCGdex.
// Run after the other two generators: npm run generate:images
import { existsSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { parseCardUrl, PRESSED, tcgdexImageUrl, type CardImageSet } from "../lib/cardImages";
import { mapWithConcurrency, type PokemonSummary } from "../lib/pokeapi";
import type { TrainerEntry } from "../lib/trainerapi";

const LIB = join(import.meta.dirname, "../lib");
const OUT_PATH = join(LIB, "card-image-sets.json");
const TCGDEX_BASE = "https://api.tcgdex.net/v2/en";

// Before Black & White, TCGdex's pictures are dull scans with foil speckles, so those cards keep
// their original picture.
const CLEAN_SERIES = new Set(["bw", "xy", "sm", "swsh", "sv", "me"]);

// pokemontcg.io set IDs that don't follow the pattern in tcgdexSetId.
const SET_ALIASES: Record<string, string> = {
  zsv10pt5: "sv10.5b",
  rsv10pt5: "sv10.5w",
  pgo: "swsh10.5",
  base6: "lc",
  hsp: "hgssp",
  bp: "bog",
  cel25c: "cel25cc",
  swsh35: "swsh3.5",
  swsh45: "swsh4.5",
  swsh45sv: "swsh4.5sv",
  sm35: "sm3.5",
  sm75: "sm7.5",
};

// "sv8" → "sv08", "sv3pt5" → "sv03.5", "swsh12pt5gg" → "swsh12.5gg"
function tcgdexSetId(set: string): string {
  if (SET_ALIASES[set]) return SET_ALIASES[set];
  const match = set.match(/^(sv|me|swsh)(\d+)(?:pt(\d+))?(tg|gg)?$/);
  if (!match) return set;
  const [, series, number, half, gallery] = match;
  return series + (series === "swsh" ? number : number.padStart(2, "0")) + (half ? `.${half}` : "") + (gallery ?? "");
}

async function withRetries<T>(request: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await request();
    } catch (e) {
      if (attempt === 4) throw e;
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
}

async function main() {
  const readJson = <T,>(file: string) => JSON.parse(readFileSync(join(LIB, file), "utf-8")) as T;
  const urls = [
    ...readJson<PokemonSummary[]>("pokemon-data.json").flatMap((p) => [
      ...p.bgCandidates, p.regularCardUrl, ...p.altForms.flatMap((f) => [f.tcgUrl, f.regularCardUrl]),
    ]),
    ...readJson<TrainerEntry[]>("trainer-data.json").map((t) => t.imageUrl),
  ];
  const numbersBySet = new Map<string, Set<string>>();
  for (const url of urls) {
    const card = url && parseCardUrl(url);
    if (card) numbersBySet.set(card.set, (numbersBySet.get(card.set) ?? new Set()).add(card.number));
  }

  const prices = readJson<{ sets: Record<string, { rare?: Record<string, string> }> }>("tcg-prices.json").sets;
  const pressedIn = (set: string) => Object.entries(prices[tcgdexSetId(set)]?.rare ?? {}).filter(([, rare]) => rare === PRESSED).map(([number]) => number.replace(/^0+(?=\d)/, "")).sort();

  const found = await mapWithConcurrency([...numbersBySet].sort(([a], [b]) => a.localeCompare(b)), 8, async ([setId, used]): Promise<[string, CardImageSet][]> => {
    const cards = await withRetries(async () => {
      const res = await fetch(`${TCGDEX_BASE}/sets/${tcgdexSetId(setId)}`);
      if (res.status === 404) return [];
      if (!res.ok) throw new Error(`TCGdex set ${setId}: ${res.status}`);
      return ((await res.json()) as { cards: { localId: string; image?: string }[] }).cards;
    });
    const withImage = cards.filter((c) => c.image);
    if (!withImage.length) return [];

    const path = withImage[0].image!.split("/en/")[1].split("/").slice(0, 2).join("/");
    if (!CLEAN_SERIES.has(path.split("/")[0])) return [];
    const digits = Math.min(...cards.filter((c) => /^\d+$/.test(c.localId)).map((c) => c.localId.length), 3);
    const pressed = pressedIn(setId), set: CardImageSet = { path, digits, ...(pressed.length ? { pressed } : {}) };
    // TCGdex can list a picture that isn't there, so ask for each one we'd use.
    const listed = new Set(withImage.map((c) => `${c.image}/high.webp`));
    const checked = await mapWithConcurrency([...used].sort(), 4, async (number) => {
      const url = tcgdexImageUrl(set, number);
      const exists = listed.has(url) && await withRetries(async () => {
        const res = await fetch(url, { method: "HEAD" });
        if (!res.ok && res.status !== 404) throw new Error(`${url}: ${res.status}`);
        return res.ok;
      });
      return { number, exists };
    });
    const missing = checked.filter((c) => !c.exists).map((c) => c.number);
    if (missing.length === used.size) return [];
    return [[setId, missing.length ? { ...set, missing } : set]];
  });

  const sets = Object.fromEntries(found.flat());
  const total = [...numbersBySet.values()].reduce((n, s) => n + s.size, 0);
  const small = Object.entries(sets).reduce((n, [id, s]) => n + numbersBySet.get(id)!.size - (s.missing?.length ?? 0), 0);
  if (!small) throw new Error("No smaller pictures found");
  writeFileSync(OUT_PATH, JSON.stringify(sets, null, 2) + "\n");
  console.log(`${small} of ${total} cards have a smaller picture.`);
}

main().catch((e) => {
  // Without an update, new cards simply load their original picture.
  console.error(e);
  if (!existsSync(OUT_PATH)) process.exit(1);
  console.warn("Kept the existing card-image-sets.json.");
});
