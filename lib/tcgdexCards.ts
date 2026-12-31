// Backup for pokemontcg.io's illustration rares, from TCGdex (https://tcgdex.dev). Only these
// rarities are used: the two sources label them the same way, unlike the older ones.

const API_BASE = "https://api.tcgdex.net/v2/en";

interface TcgdexCard { id: string; localId: string; name: string; image?: string }

export interface BackupCard {
  id: string;
  number: string;
  name: string;
  rarity: string;
  subtypes: string[];
  set: { id: string };
  images: { small: string; large: string };
}

// TCGdex set IDs that don't follow the pattern in ptcgSetId.
const SET_ALIASES: Record<string, string> = { "sv10.5b": "zsv10pt5", "sv10.5w": "rsv10pt5", "30th": "me55", "30th-c": "me55c", "sm3.5": "sm35", "sm7.5": "sm75", "swsh3.5": "swsh35", "swsh4.5": "swsh45", "swsh10.5": "pgo" };

// "sv08" → "sv8", "me02.5" → "me2pt5"
export function ptcgSetId(set: string): string {
  return SET_ALIASES[set] ?? set.replace(/^([a-z]+)0*(\d+)(?:\.(\d+))?$/, (_, series, number, half) => series + number + (half ? `pt${half}` : ""));
}

// "https://assets.tcgdex.net/en/sv/sv08/049/high.webp" → "sv8-49", the ID pokemontcg.io uses.
// Pocket cards aren't on pokemontcg.io, so they have none.
export function ptcgIdFromTcgdexUrl(url: string): string | null {
  const match = url.match(/assets\.tcgdex\.net\/en\/(?!tcgp\/)[^/]+\/([^/]+)\/([^/]+)/);
  return match && `${ptcgSetId(match[1])}-${match[2].replace(/^0+(?=\d)/, "")}`;
}

export function toBackupCards(cards: TcgdexCard[], rarity: string): BackupCard[] {
  return cards.flatMap((c) => {
    const id = c.image && ptcgIdFromTcgdexUrl(c.image);
    if (!id) return [];
    // TCGdex doesn't mark Tera cards, which rank lower, so any card that could be one is left out.
    if (c.name.endsWith(" ex") && !c.name.startsWith("Mega ")) return [];
    const split = id.lastIndexOf("-");
    const url = `${c.image}/high.webp`;
    return [{ id, number: id.slice(split + 1), name: c.name, rarity, subtypes: [], set: { id: id.slice(0, split) }, images: { small: url, large: url } }];
  });
}

const lists = new Map<string, Promise<BackupCard[]>>();

// TCGdex capitalises only the first letter, and its filter is case-sensitive.
const tcgdexRarity = (rarity: string) => rarity[0] + rarity.slice(1).toLowerCase();

async function fetchRarity(rarity: string): Promise<BackupCard[]> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      if (attempt > 0) await new Promise((r) => setTimeout(r, 500 * attempt));
      const res = await fetch(`${API_BASE}/cards?rarity=eq:${encodeURIComponent(tcgdexRarity(rarity))}`);
      if (!res.ok) continue;
      const cards = await res.json();
      if (Array.isArray(cards) && cards.length) return toBackupCards(cards, rarity);
    } catch { /* retry */ }
  }
  return [];
}

export function fetchBackupCards(rarity: string): Promise<BackupCard[]> {
  if (!lists.has(rarity)) lists.set(rarity, fetchRarity(rarity));
  return lists.get(rarity)!;
}
