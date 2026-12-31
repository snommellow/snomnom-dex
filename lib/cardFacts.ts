// What is printed on a card, from TCGdex: asked for when a card is held up.
export interface CardFacts {
  category?: string; hp?: number; types?: string[]; stage?: string; evolveFrom?: string; trainerType?: string; energyType?: string; effect?: string; description?: string;
  rarity?: string; illustrator?: string; retreat?: number; regulationMark?: string; legal?: { standard?: boolean; expanded?: boolean };
  abilities?: { type?: string; name: string; effect?: string }[]; attacks?: { cost?: string[]; name?: string; effect?: string; damage?: number | string }[];
  weaknesses?: { type: string; value?: string }[]; resistances?: { type: string; value?: string }[];
}
const asked = new Map<string, Promise<CardFacts | null>>();
/** A card of the app as the other list has it: less, but the newest sets are there first. */
export interface AppCard { set: string; number: number; name: string; type?: string; stage?: string; element?: string; health?: number; retreatCost?: number; weakness?: string; evolvesFrom?: string }
const big = (word: string) => word[0].toUpperCase() + word.slice(1);
export const fromApp = (c: AppCard): CardFacts => (c.health && c.type === "pokemon"
  ? { category: "Pokemon", hp: c.health, ...(c.element ? { types: [big(c.element)] } : {}), ...(c.stage ? { stage: c.stage === "basic" ? "Basic" : `Stage${c.stage}` } : {}), ...(c.evolvesFrom ? { evolveFrom: c.evolvesFrom } : {}), ...(c.retreatCost !== undefined ? { retreat: c.retreatCost } : {}), ...(c.weakness ? { weaknesses: [{ type: big(c.weakness), value: "+20" }] } : {}) }
  : { category: "Trainer", ...(c.type ? { trainerType: big(c.type) } : {}) });
/** Promo B is PROMO-B there. */
const nameThere = (set: string) => set.replace(/^P-/, "PROMO-");
let appCards: Promise<AppCard[]> | undefined;
async function askApp(set: string, number: string): Promise<CardFacts | null> {
  appCards ??= fetch("https://cdn.jsdelivr.net/gh/flibustier/pokemon-tcg-pocket-database@main/dist/cards.extra.json", { signal: AbortSignal.timeout(15_000) }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<AppCard[]>; });
  appCards.catch(() => { appCards = undefined; });
  const card = (await appCards).find((c) => c.set === nameThere(set) && c.number === Number(number));
  return card ? fromApp(card) : null;
}
/** `app` is whether it is one of the app. Null when it is so new that nobody has it yet. */
export function cardFacts(set: string, number: string, app = false): Promise<CardFacts | null> {
  const key = `${set}-${number}`;
  let facts = asked.get(key);
  if (!facts) {
    facts = fetch(`https://api.tcgdex.net/v2/en/cards/${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(15_000) }).then((r) => { if (r.status === 404) return app ? askApp(set, number) : null; if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<CardFacts>; });
    asked.set(key, facts);
    facts.catch(() => asked.delete(key));
  }
  return facts;
}
const ENERGY: Record<string, string> = { grass: "grass", fire: "fire", water: "water", lightning: "electric", psychic: "psychic", fighting: "fighting", darkness: "dark", metal: "steel", fairy: "fairy", dragon: "dragon", colorless: "normal" };
/** The type of the games that an energy goes by. */
export const energyType = (name: string) => ENERGY[name.toLowerCase()];
const LETTERS: Record<string, string> = { G: "Grass", R: "Fire", W: "Water", L: "Lightning", P: "Psychic", F: "Fighting", D: "Darkness", M: "Metal", Y: "Fairy", N: "Dragon", C: "Colorless" };
/** "Discard 2 {R} Energy" in pieces, with the energies apart. */
export const inPieces = (text: string): (string | { energy: string })[] => text.split(/(\{[A-Z]\})/).filter(Boolean).map((p) => (/^\{[A-Z]\}$/.test(p) && LETTERS[p[1]] ? { energy: LETTERS[p[1]] } : p));
/** "Stage1" as it is said. */
export const stageName = (stage: string) => stage.replace(/([a-z])(\d)/, "$1 $2").replace(/^(VMAX|VSTAR|MEGA|BREAK|LEVEL-UP|V-UNION)$/i, (s) => s.toUpperCase());
