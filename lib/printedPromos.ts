// Full-art printed promos (Black Star Promos), which no card source marks as full art. TCGdex lists
// the cards, Limitless has the pictures TCGdex lacks, and the picture itself shows which are full art.
import sharp from "sharp";
import { recordLookupFailure } from "./lookupFailures";
import { formatName, normalizeCardName } from "./pokemonNames";

const API_BASE = "https://api.tcgdex.net/v2/en";
const IMAGE_BASE = "https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci";

// The panel check was measured on cards from this promo set onwards; older layouts differ.
const FIRST_PROMO_SET = "svp";

export interface PromoCard { set: string; number: string; name: string; image?: string }

export function promoImageUrl({ set, number, image }: PromoCard): string {
  if (image) return `${image}/high.webp`;
  return `${IMAGE_BASE}/${set.toUpperCase()}/${set.toUpperCase()}_${number}_R_EN.png`;
}

// Promo sets we can judge, newest first. `sets` is in release order.
export function promoSetIds(sets: { id: string; name: string }[]): string[] {
  const first = sets.findIndex((s) => s.id === FIRST_PROMO_SET);
  return first < 0 ? [] : sets.slice(first).filter((s) => /Black Star Promos/i.test(s.name)).map((s) => s.id).reverse();
}

// The plain Pokémon's promos, newest first. "ex" cards are bordered in a way the check can't see.
export function promosNamed(cards: PromoCard[], slug: string): PromoCard[] {
  const name = normalizeCardName(formatName(slug));
  return cards.filter((c) => normalizeCardName(c.name) === name);
}

// How much of the text area is one plain colour: high on bordered cards, whose text sits on a
// panel, and low on full art, where the illustration carries on behind it.
export async function plainPanelShare(image: Buffer): Promise<number> {
  const width = 120, height = 168;
  const data = await sharp(image).removeAlpha().toColourspace("srgb").resize(width, height, { fit: "fill" }).raw().toBuffer();
  const pixels: number[][] = [];
  for (let y = Math.round(height * 0.56); y < height * 0.86; y++) {
    for (let x = Math.round(width * 0.08); x < width * 0.92; x++) {
      const i = (y * width + x) * 3;
      pixels.push([data[i], data[i + 1], data[i + 2]]);
    }
  }
  const median = [0, 1, 2].map((c) => pixels.map((p) => p[c]).sort((a, b) => a - b)[pixels.length >> 1]);
  return pixels.filter((p) => Math.hypot(p[0] - median[0], p[1] - median[1], p[2] - median[2]) < 45).length / pixels.length;
}

// Promos measured up to 0.41 for full art and from 0.63 for bordered cards.
export const isFullArt = async (image: Buffer): Promise<boolean> => (await plainPanelShare(image)) < 0.45;

// null when the server says it doesn't exist; throws when it can't be reached.
async function get(url: string): Promise<Response | null> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
      if (res.status === 404 || res.status === 403) return null;
      throw new Error(`${url}: ${res.status}`);
    } catch (e) {
      if (attempt === 2) throw e;
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    }
  }
}

let promos: Promise<PromoCard[]> | undefined;

async function loadPromos(): Promise<PromoCard[]> {
  const sets = (await (await get(`${API_BASE}/sets`))?.json()) as { id: string; name: string }[];
  const perSet = await Promise.all(promoSetIds(sets).map(async (set) => {
    const { cards } = (await (await get(`${API_BASE}/sets/${set}`))!.json()) as { cards: { localId: string; name: string; image?: string }[] };
    return cards.map((c) => ({ set, number: c.localId, name: c.name, image: c.image })).reverse();
  }));
  return perSet.flat();
}

export async function fetchFullArtPromo(slug: string): Promise<string | null> {
  try {
    promos ??= loadPromos();
    for (const card of promosNamed(await promos, slug)) {
      const url = promoImageUrl(card);
      const res = await get(url);
      if (res && await isFullArt(Buffer.from(await res.arrayBuffer()))) return url;
    }
  } catch {
    recordLookupFailure(`promo:${slug}`);
  }
  return null;
}
