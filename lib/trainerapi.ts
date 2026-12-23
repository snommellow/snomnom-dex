// Trainer roster source: PokeAPI has zero trainer data, so the actual trainer list comes from
// pret/pokered plus Bulbapedia-verified additions — the open-source
// decompilation of Pokémon Red/Blue (constants/trainer_constants.asm lists every trainer class
// and named character, e.g. Brock/Misty/gym leaders are each their own "class" of one).
// pokemontcg.io's Trainer/Supporter cards are used ONLY for portrait art where a name matches —
// they no longer define who counts as a trainer, per the point of this page being a dex of
// trainers, not a catalog of every card that happens to exist.

import { trainerSprite } from "./trainerSprites";
import { firstAvailableImage, loadPocketDb, pocketDbTrainerCards } from "./pocketdb";

const PTCGIO_BASE = "https://api.pokemontcg.io/v2";

function getHeaders(): HeadersInit {
  const key = process.env.POKEMONTCG_API_KEY;
  return key ? { "X-Api-Key": key } : {};
}

interface PtcgCard {
  id: string;
  number: string;
  name: string;
  rarity: string;
  set: { id: string };
  images: { small: string; large: string | null };
  tcgplayer?: { prices?: Record<string, { market?: number | null; mid?: number | null }> };
}

export interface TrainerEntry {
  name: string;
  slug: string;
  region: string;
  roles: string[];
  imageUrl: string | null;
  // Whether imageUrl is a borderless full-art illustration vs a plain bordered card with a
  // rules text box — most Supporter cards are the latter, so they need the same "cropped"
  // scale-and-shift treatment the Pokémon pipeline uses for non-full-art cards (regularCardUrl),
  // not the full-bleed background treatment, or the rules text bleeds through mid-card.
  isFullArt: boolean;
  // Artist to credit for a fan-made sprite.
  imageCredit?: string;
}

// pokemontcg.io set IDs for the original WotC-era prints (1998-2003) — Base Set through Neo
// Destiny plus the Expedition/Aquapolis/Skyridge e-Card sets. These predate the "Supporter"
// subtype mechanic entirely (introduced in EX Ruby & Sapphire, 2003), so a card search scoped to
// subtypes:Supporter silently excludes every classic trainer-class card from the pool — the
// bug behind every match coming back as a modern anime-style reimagining instead of the
// period-accurate Gen 1 look.
const CLASSIC_SET_RE = /^(base|gym|neo|ecard)/i;

// Same rarity-tier idea as the Pokémon pipeline's RARITY_ORDER, but scoped to what Supporter
// cards actually carry — full-art illustration tiers first, then holo/secret tiers, then plain.
// "Ultra Rare" (modern SV/SWSH naming) and "Rare Ultra" (older EX/pre-SWSH naming) are the same
// tier under two different strings pokemontcg.io has used across eras — both must be listed, or
// a card tagged with whichever one is missing scores a fallback 99 (worse than Uncommon), which
// let vintage bordered cards win over modern full-art ones for named trainers. "Rare Rainbow" is
// deliberately NOT in this list — mirrors tcgapi.ts's fetchFormCard gmax branch, which excludes
// Rare Rainbow everywhere except a curated GMAX_RAINBOW_SETS allowlist of confirmed-good sets,
// rather than trusting the tier by default and reactively blacklisting bad prints as they turn up
// (Roxanne's swsh10-206, Brawly's swsh6-212 were both busy/Rapid-Strike-branded despite the tier).
// RAINBOW_ALLOWLIST below is the equivalent: specific card IDs confirmed to be genuine clean full
// art, opted in one at a time instead of opted out.
const SUPPORTER_RARITY_ORDER = [
  "Special Illustration Rare",
  "Illustration Rare",
  "Hyper Rare",
  "Rare Secret",
  "Trainer Gallery Rare Holo",
  "Rare Shiny",
  "Ultra Rare",
  "Rare Ultra",
  "Rare Holo Star",
  "Rare Holo",
  "Rare",
  "Uncommon",
  "Common",
  "Promo",
];

// Same idea as IR_RARITIES/VGX_RARITIES in tcgapi.ts — the tiers that print as a borderless
// full-bleed illustration rather than the classic bordered card with a rules text box.
const FULL_ART_RARITIES = new Set([
  "Special Illustration Rare",
  "Illustration Rare",
  "Hyper Rare",
  "Rare Secret",
  "Trainer Gallery Rare Holo",
  "Ultra Rare",
  "Rare Ultra",
]);

// Rare Rainbow cards confirmed (user feedback / direct inspection) to be genuine clean full art,
// opted in individually — see the SUPPORTER_RARITY_ORDER comment above for why this is an
// allowlist rather than a blacklist. me1-185 "Lt. Surge": confirmed full-bleed illustration, no
// border, no trainer-partner branding.
const RAINBOW_ALLOWLIST = new Set(["me1-185"]);

function rarityScore(rarity: string, id: string): number {
  if (rarity === "Rare Rainbow") return RAINBOW_ALLOWLIST.has(id) ? SUPPORTER_RARITY_ORDER.indexOf("Rare Secret") : 99;
  const idx = SUPPORTER_RARITY_ORDER.indexOf(rarity);
  return idx === -1 ? 99 : idx;
}

function marketPrice(card: PtcgCard): number {
  const prices = card.tcgplayer?.prices;
  if (!prices) return 0;
  return Math.max(0, ...Object.values(prices).map((p) => p?.market ?? p?.mid ?? 0));
}

function cardImageUrl(card: PtcgCard): string {
  return card.images.large ?? card.images.small;
}

// TG-numbered cards (Trainer Gallery) are always full-art, but pokemontcg.io's `rarity` field
// for them is inconsistent — mirrors the identical TG_RE check in tcgapi.ts's pickBestCard.
const TG_RE = /^TG\d+$/;
function effectiveRarityScore(card: PtcgCard): number {
  if (TG_RE.test(card.number)) return rarityScore("Trainer Gallery Rare Holo", card.id);
  return rarityScore(card.rarity, card.id);
}

// Cards confirmed to depict a DIFFERENT character than the roster entry they'd otherwise match —
// genuine name collisions with an unrelated card, not a visual-quality issue. (Previously
// contained sv4pt5-78/227/236 "Clive", on the assumption he was an obscure Hoenn NPC — but
// Bulbapedia's own categories for "Clive" show only Scarlet and Violet/Paldean Winds/Pokémon
// Horizons, no Hoenn category at all, so those Paldean Fates cards were the right character
// after all. Moved to Paldea below instead of blacklisted.)
const WRONG_CHARACTER_BLACKLIST = new Set<string>([]);

export function isRejectedTrainerCard(cardId: string): boolean {
  return WRONG_CHARACTER_BLACKLIST.has(cardId);
}

function pickBestCard(cards: PtcgCard[]): PtcgCard | null {
  cards = cards.filter((c) => !WRONG_CHARACTER_BLACKLIST.has(c.id));
  if (!cards.length) return null;
  return cards.reduce((a, b) => {
    const ra = effectiveRarityScore(a), rb = effectiveRarityScore(b);
    if (ra !== rb) return ra < rb ? a : b;
    const pa = marketPrice(a), pb = marketPrice(b);
    if (pa !== pb) return pb > pa ? b : a;
    if (a.set.id !== b.set.id) return b.set.id > a.set.id ? b : a;
    const aNum = parseInt(a.number) || 0, bNum = parseInt(b.number) || 0;
    return bNum >= aNum ? b : a;
  });
}

async function fetchAllPages(q: string): Promise<{ cards: PtcgCard[]; complete: boolean }> {
  const results: PtcgCard[] = [];
  let page = 1;
  let totalCount: number | null = null;
  let consecutiveFailures = 0;
  while (true) {
    const url = `${PTCGIO_BASE}/cards?q=${encodeURIComponent(q)}&pageSize=250&page=${page}&select=id,number,name,rarity,set,images,tcgplayer`;
    let data: PtcgCard[] | null = null;
    let succeeded = false;
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const res = await fetch(url, { headers: getHeaders() });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        if (!text) throw new Error("empty body");
        const json = JSON.parse(text);
        const parsed = json.data;
        // A 200 response with an empty/missing data array on page 1 is indistinguishable from
        // "query legitimately has zero matches" at the HTTP level, but for a broad query like
        // supertype:Trainer that's always known to have thousands of results — treating it as
        // success here silently truncated the entire card catalog to nothing with no error
        // logged. Retry instead of accepting it.
        if (page === 1 && (!parsed || parsed.length === 0)) throw new Error("empty data on page 1");
        data = parsed;
        if (typeof json.totalCount === "number") totalCount = json.totalCount;
        succeeded = true;
        break;
      } catch {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
    if (!succeeded) {
      // A page failing all retries used to be treated as "reached the end," silently dropping
      // every later page too — for a query with 15+ pages, one bad page anywhere truncated the
      // rest of the catalog with no error logged beyond this line. Skip the page and keep going
      // instead: pagination only stops on a genuinely short/empty successful page, or once we've
      // accounted for the API's own reported totalCount, or after too many consecutive failures
      // (a real outage, not a one-off blip).
      console.log(`[fetchAllPages] giving up on page ${page} for query "${q}" after 5 attempts — this page's results will be missing`);
      consecutiveFailures++;
      if (consecutiveFailures >= 5) break;
      page++;
      continue;
    }
    consecutiveFailures = 0;
    if (data && data.length > 0) results.push(...data);
    if (!data || data.length < 250) break;
    if (totalCount !== null && results.length >= totalCount) break;
    page++;
  }
  return { cards: results, complete: totalCount !== null && results.length >= totalCount };
}

// Role(s) shown in the card subtitle, replacing the generic "Trainer of {region}." filler that
// duplicated the region already shown in the bottom pill. Grouped by role rather than listed
// inline per roster entry to keep the roster itself readable; anything not listed here (mostly
// minor named NPCs with no crisp title) falls back to "Trainer". Many characters hold more than
// one title across the games they appear in (e.g. Lance is Elite Four in Gen 1, Champion in
// Gen 2; Molayne is a Trial Captain who's later promoted to Elite Four in the Ultra games) — a
// name can appear in multiple assignRole calls and all of them are kept, in call order.
const TRAINER_ROLES: Record<string, string[]> = {};
function assignRole(role: string, names: string[]) {
  for (const n of names) (TRAINER_ROLES[n] ??= []).push(role);
}
assignRole("Gym Leader", [
  "Brock", "Misty", "Lt. Surge", "Erika", "Koga", "Sabrina", "Blaine", "Giovanni",
  "Falkner", "Bugsy", "Whitney", "Morty", "Chuck", "Jasmine", "Pryce", "Clair",
  "Roxanne", "Brawly", "Wattson", "Flannery", "Norman", "Winona", "Tate", "Liza", "Wallace", "Juan",
  "Roark", "Gardenia", "Maylene", "Crasher Wake", "Fantina", "Byron", "Candice", "Volkner",
  "Cilan", "Chili", "Cress", "Lenora", "Burgh", "Elesa", "Clay", "Skyla", "Brycen", "Drayden", "Roxie", "Marlon",
  "Viola", "Grant", "Korrina", "Ramos", "Clemont", "Valerie", "Olympia", "Wulfric",
  "Milo", "Nessa", "Kabu", "Bea", "Allister", "Opal", "Gordie", "Melony", "Piers", "Raihan",
  "Katy", "Brassius", "Iono", "Kofu", "Larry", "Ryme", "Tulip", "Grusha", "Tyme",
]);
assignRole("Elite Four", [
  "Lorelei", "Bruno", "Agatha", "Lance", "Will", "Karen",
  "Sidney", "Phoebe", "Glacia", "Drake",
  "Aaron", "Bertha", "Flint", "Lucian",
  "Shauntal", "Marshal", "Grimsley", "Caitlin",
  "Malva", "Siebold", "Wikstrom", "Drasna",
  "Rika", "Poppy", "Hassel",
]);
assignRole("Champion", ["Lance", "Wallace", "Steven", "Cynthia", "Alder", "Iris", "Diantha", "Leon", "Geeta", "Trace"]);
assignRole("Rival", [
  "Blue", "Green", "Silver", "May", "Brendan", "Wally", "Barry", "Cheren", "Bianca", "Hugh",
  "Serena", "Calem", "Shauna", "Tierno", "Trevor", "Hau", "Hop", "Marnie", "Bede", "Nemona", "Arven",
  "Trace", "Taunie", "Urbain",
]);
assignRole("Protagonist", [
  "Red", "Leaf", "Ethan", "Lyra", "Kris", "Dawn", "Lucas", "Hilda", "Hilbert", "Rosa", "Nate",
  "Gloria", "Victor", "Elio", "Selene", "Florian", "Juliana", "Akari", "Rei",
  "Chase", "Elaine", "Harmony", "Paxton",
]);
// May/Brendan/Calem/Serena are also playable protagonists (whichever you don't pick becomes your
// rival) — already listed under Rival above; adding Protagonist here gives them both roles.
assignRole("Protagonist", ["May", "Brendan", "Calem", "Serena"]);
assignRole("Professor", [
  "Professor Oak", "Professor Elm", "Professor Birch", "Professor Rowan", "Professor Juniper",
  "Professor Sycamore", "Professor Kukui", "Professor Burnet", "Professor Cozmo", "Professor Magnolia",
  "Professor Sada", "Professor Turo", "Professor Laventon", "Cedric Juniper", "Samson Oak",
  "Professor Ivy", "Professor Willow",
]);
assignRole("Team Leader", [
  "Archie", "Maxie", "Cyrus", "Ghetsis", "Lysandre", "Guzma", "Rose", "Giacomo", "Mela", "Atticus", "Ortega", "Eri",
  "Blanche", "Candela", "Spark", "Corbeau", "Grisham",
]);
assignRole("Team Admin", [
  "Ariana", "Proton", "Petrel", "Archer", "Mars", "Jupiter", "Saturn", "Charon",
  "N", "Colress", "Zinnia", "Xerosic", "Plumeria", "Lusamine", "Faba", "Wicke", "Oleana",
  "Cassiopeia", "Penny", "Sordward", "Shielbert", "Emma",
  "Domino", "Matt", "Shelly", "Tabitha", "Courtney",
  "Zinzolin", "Rood", "Gorm", "Bronius", "Ryoku", "Giallo",
  "Aliana", "Celosia", "Bryony", "Mable",
]);
assignRole("Kahuna", ["Hala", "Olivia", "Nanu", "Hapu"]);
assignRole("Trial Captain", ["Ilima", "Lana", "Kiawe", "Mallow", "Sophocles", "Acerola", "Mina", "Kahili", "Molayne"]);
// Molayne is promoted from Trial Captain to Elite Four in Ultra Sun/Ultra Moon.
assignRole("Elite Four", ["Molayne"]);
assignRole("Frontier Brain", [
  "Scott", "Anabel", "Noland", "Greta", "Tucker", "Lucy", "Spenser", "Brandon",
  "Palmer", "Argenta", "Dahlia", "Darach", "Thorton",
]);
// Team Rocket Grunt is conceptually a generic class (every other Team X Grunt gets "Trainer
// Class" automatically since they aren't `special`) — it's only marked `special: true` so its
// card-picking prefers a modern print over an old classic one, not because it's a unique named
// individual. Without this, it fell through to the generic "Trainer" fallback instead.
assignRole("Trainer Class", ["Team Rocket Grunt"]);

function assignRolesFor(name: string): string[] {
  return TRAINER_ROLES[name] ?? ["Trainer"];
}

// Region display order = release order (mainline generation number for the 9 core regions;
// side-game regions placed right after the mainline region they spun off from, since they aren't
// numbered generations of their own). Matches REGION_ACCENT's key order in components/
// TrainerCard.tsx, so the grid's grouping lines up with the color coding already established
// there. Universal (generic classes with no single region) sorts last, after every real region.
const REGION_GENERATION: Record<string, number> = {
  Kanto: 1,
  Johto: 2,
  Hoenn: 3,
  Sinnoh: 4,
  Unova: 5,
  Kalos: 6,
  Alola: 7,
  Galar: 8,
  Paldea: 9,
  Hisui: 4.5, // Legends: Arceus — set in Sinnoh's past
  Lumiose: 6.5, // Legends: Z-A — set in a modern-day Kalos city
  "Pokémon GO": 10,
  Universal: 11,
};
function regionRank(region: string): number {
  return REGION_GENERATION[region] ?? 11;
}

// Within a region: Gym Leader -> Elite Four -> Champion -> Protagonist first, then every other
// named-individual role (Rival, Professor, Team Leader, etc.) as a single "special trainer"
// bucket, with generic (non-special) Trainer Class entries last.
const ROLE_RANK: Record<string, number> = {
  "Gym Leader": 0,
  "Elite Four": 1,
  Champion: 2,
  Protagonist: 3,
  "Trainer Class": 5,
};
function bestRoleRank(roles: string[]): number {
  return Math.min(...roles.map((r) => ROLE_RANK[r] ?? 4));
}

export function toTrainerSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/♂/g, "-m")
    .replace(/♀/g, "-f")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// Kanto (Gen 1) roster, sourced from pret/pokered's constants/trainer_constants.asm — every
// trainer class and named character the games define. Ordered by game progression: Gym Leaders
// (fought first) → Elite Four → Champion (fought last) → other named characters → generic
// trainer classes last. RIVAL2/RIVAL3 are the same person as RIVAL1 at later battle stages, so
// they collapse into one "Rival" entry rather than three. searchNames are the candidate TCG
// Supporter-card names to try for portrait art, tried in order — a miss just means no art, not
// a missing trainer. special marks named individuals (gym leaders, Elite Four, Champion, Rival,
// Professor Oak, Team Rocket/Giovanni) — these get the single best/most valuable card regardless
// of era, unlike generic trainer classes which prefer the period-accurate 1998-2003 WotC-era
// print.
// bulbapediaPage is the exact article to take fallback art from, for names whose plain title is a
// different character or a disambiguation page.
const KANTO_ROSTER: { name: string; searchNames: string[]; special?: boolean; region?: string; bulbapediaPage?: string }[] = [
  // Gym Leaders
  { name: "Brock", searchNames: ["Brock"], special: true },
  { name: "Misty", searchNames: ["Misty"], special: true },
  { name: "Lt. Surge", searchNames: ["Lt. Surge", "Surge"], special: true },
  { name: "Erika", searchNames: ["Erika"], special: true },
  { name: "Koga", searchNames: ["Koga"], special: true },
  { name: "Sabrina", searchNames: ["Sabrina"], special: true },
  { name: "Blaine", searchNames: ["Blaine"], special: true },
  { name: "Giovanni", searchNames: ["Giovanni"], special: true },
  // Elite Four
  { name: "Lorelei", searchNames: ["Lorelei"], special: true },
  { name: "Bruno", searchNames: ["Bruno"], special: true },
  { name: "Agatha", searchNames: ["Agatha"], special: true },
  { name: "Lance", searchNames: ["Lance"], special: true },
  // Protagonist & Rival — RIVAL1/RIVAL2/RIVAL3 collapse to "Blue" (their canon English name)
  // rather than the generic constant name "Rival"; "Red" is the player character and "Green"
  // is the rival's Japanese-canon name, both with their own TCG cards.
  { name: "Red", searchNames: ["Red"], special: true },
  { name: "Blue", searchNames: ["Blue"], special: true },
  { name: "Green", searchNames: ["Green"], special: true },
  // Other named characters
  { name: "Professor Oak", searchNames: ["Professor Oak", "Oak"], special: true },
  { name: "Team Rocket Grunt", searchNames: ["Team Rocket Grunt", "Rocket Grunt"], special: true, region: "Universal" },
  { name: "Bill", searchNames: ["Bill"], special: true },
  { name: "Mr. Fuji", searchNames: ["Mr. Fuji", "Fuji"], special: true },
  { name: "Daisy", searchNames: ["Daisy"], special: true },
  { name: "Copycat", searchNames: ["Copycat"], special: true },
  { name: "Leaf", searchNames: ["Leaf"], special: true },
  { name: "Janine", searchNames: ["Janine"], special: true },
  { name: "Jessie", searchNames: ["Jessie"], special: true },
  { name: "James", searchNames: ["James"], special: true },
  // Domino ("Agent 009"): a named Team Rocket agent from Pokémon Yellow.
  { name: "Domino", searchNames: ["Domino"], special: true },
  { name: "Professor Ivy", searchNames: ["Professor Ivy", "Ivy"], special: true },
  // Let's Go: its two protagonists and Trace, the rival who becomes Champion.
  { name: "Trace", searchNames: ["Trace"], special: true, bulbapediaPage: "Trace (game)" },
  { name: "Chase", searchNames: ["Chase"], special: true, bulbapediaPage: "Chase (game)" },
  { name: "Elaine", searchNames: ["Elaine"], special: true, bulbapediaPage: "Elaine (game)" },
  // Koichi leads Saffron's Fighting Dojo; Gideon and Selphy are fought in the Sevii Islands (FRLG).
  { name: "Koichi", searchNames: ["Koichi"], special: true },
  { name: "Gideon", searchNames: ["Gideon"], special: true },
  { name: "Selphy", searchNames: ["Selphy"], special: true },
  { name: "Celio", searchNames: ["Celio"], special: true },
  // Johto (Gen 2) named characters. Bruno, Koga, and Lance are NOT repeated here — they're the
  // same people already listed above, canonically reappearing as Johto's Elite Four (Bruno,
  // Koga) and Champion (Lance).
  { name: "Falkner", searchNames: ["Falkner"], special: true, region: "Johto" },
  { name: "Bugsy", searchNames: ["Bugsy"], special: true, region: "Johto" },
  { name: "Whitney", searchNames: ["Whitney"], special: true, region: "Johto" },
  { name: "Morty", searchNames: ["Morty"], special: true, region: "Johto" },
  { name: "Chuck", searchNames: ["Chuck"], special: true, region: "Johto" },
  { name: "Jasmine", searchNames: ["Jasmine"], special: true, region: "Johto" },
  { name: "Pryce", searchNames: ["Pryce"], special: true, region: "Johto" },
  { name: "Clair", searchNames: ["Clair"], special: true, region: "Johto" },
  { name: "Will", searchNames: ["Will"], special: true, region: "Johto" },
  { name: "Karen", searchNames: ["Karen"], special: true, region: "Johto" },
  { name: "Silver", searchNames: ["Silver"], special: true, region: "Johto" },
  { name: "Professor Elm", searchNames: ["Professor Elm", "Elm"], special: true, region: "Johto" },
  { name: "Ariana", searchNames: ["Ariana"], special: true, region: "Johto" },
  { name: "Proton", searchNames: ["Proton"], special: true, region: "Johto" },
  { name: "Petrel", searchNames: ["Petrel"], special: true, region: "Johto" },
  { name: "Archer", searchNames: ["Archer"], special: true, region: "Johto" },
  { name: "Eusine", searchNames: ["Eusine"], special: true, region: "Johto" },
  { name: "Mr. Pokémon", searchNames: ["Mr. Pokémon", "Mr. Pokemon"], special: true, region: "Johto" },
  { name: "Kurt", searchNames: ["Kurt"], special: true, region: "Johto" },
  { name: "Ethan", searchNames: ["Ethan"], special: true, region: "Johto" },
  { name: "Lyra", searchNames: ["Lyra"], special: true, region: "Johto" },
  // Crystal's own protagonist design, distinct from HGSS's Lyra.
  { name: "Kris", searchNames: ["Kris"], special: true, region: "Johto" },
  // Kiyo leads the Fighting Dojo in Gen 2, Li is Sprout Tower's Elder, and Cal and Carrie are
  // fought in the Trainer House.
  { name: "Kiyo", searchNames: ["Kiyo"], special: true, region: "Johto" },
  { name: "Li", searchNames: ["Li"], special: true, region: "Johto" },
  { name: "Cal", searchNames: ["Cal"], special: true, region: "Johto", bulbapediaPage: "Cal (game)" },
  { name: "Carrie", searchNames: ["Carrie"], special: true, region: "Johto", bulbapediaPage: "Carrie (game)" },
  // Hoenn (Gen 3) named characters. Steven is Ruby/Sapphire's Champion; Wallace succeeds him as
  // Emerald's Champion (and is also the 8th Gym Leader in Ruby/Sapphire) — both kept as their
  // own entries since both are canonically Champion depending on version.
  { name: "Roxanne", searchNames: ["Roxanne"], special: true, region: "Hoenn" },
  { name: "Brawly", searchNames: ["Brawly"], special: true, region: "Hoenn" },
  { name: "Wattson", searchNames: ["Wattson"], special: true, region: "Hoenn" },
  { name: "Flannery", searchNames: ["Flannery"], special: true, region: "Hoenn" },
  { name: "Norman", searchNames: ["Norman"], special: true, region: "Hoenn" },
  { name: "Winona", searchNames: ["Winona"], special: true, region: "Hoenn" },
  { name: "Tate", searchNames: ["Tate"], special: true, region: "Hoenn" },
  { name: "Liza", searchNames: ["Liza"], special: true, region: "Hoenn" },
  { name: "Wallace", searchNames: ["Wallace"], special: true, region: "Hoenn" },
  { name: "Juan", searchNames: ["Juan"], special: true, region: "Hoenn" },
  { name: "Sidney", searchNames: ["Sidney"], special: true, region: "Hoenn" },
  { name: "Phoebe", searchNames: ["Phoebe"], special: true, region: "Hoenn" },
  { name: "Glacia", searchNames: ["Glacia"], special: true, region: "Hoenn" },
  { name: "Drake", searchNames: ["Drake"], special: true, region: "Hoenn" },
  { name: "Steven", searchNames: ["Steven"], special: true, region: "Hoenn" },
  { name: "May", searchNames: ["May"], special: true, region: "Hoenn" },
  { name: "Brendan", searchNames: ["Brendan"], special: true, region: "Hoenn" },
  { name: "Professor Birch", searchNames: ["Professor Birch", "Birch"], special: true, region: "Hoenn" },
  { name: "Archie", searchNames: ["Archie"], special: true, region: "Hoenn" },
  { name: "Maxie", searchNames: ["Maxie"], special: true, region: "Hoenn" },
  { name: "Matt", searchNames: ["Matt"], special: true, region: "Hoenn" },
  { name: "Shelly", searchNames: ["Shelly"], special: true, region: "Hoenn" },
  { name: "Tabitha", searchNames: ["Tabitha"], special: true, region: "Hoenn" },
  { name: "Courtney", searchNames: ["Courtney"], special: true, region: "Hoenn" },
  { name: "Wally", searchNames: ["Wally"], special: true, region: "Hoenn" },
  { name: "Mr. Briney", searchNames: ["Mr. Briney"], special: true, region: "Hoenn" },
  { name: "Mr. Stone", searchNames: ["Mr. Stone"], special: true, region: "Hoenn" },
  { name: "Zinnia", searchNames: ["Zinnia"], special: true, region: "Hoenn" },
  { name: "Lisia", searchNames: ["Lisia"], special: true, region: "Hoenn" },
  { name: "Lanette", searchNames: ["Lanette"], special: true, region: "Hoenn" },
  { name: "Professor Cozmo", searchNames: ["Professor Cozmo"], special: true, region: "Hoenn" },
  // Battle Frontier (Emerald) — Scott recruits the player; the 7 Frontier Brains each head one
  // facility (Anabel/Battle Tower, Noland/Battle Factory, Greta/Battle Arena, Tucker/Battle
  // Dome, Lucy/Battle Pike, Spenser/Battle Palace, Brandon/Battle Pyramid).
  { name: "Scott", searchNames: ["Scott"], special: true, region: "Hoenn" },
  { name: "Anabel", searchNames: ["Anabel"], special: true, region: "Hoenn" },
  { name: "Noland", searchNames: ["Noland"], special: true, region: "Hoenn" },
  { name: "Greta", searchNames: ["Greta"], special: true, region: "Hoenn" },
  { name: "Tucker", searchNames: ["Tucker"], special: true, region: "Hoenn" },
  { name: "Lucy", searchNames: ["Lucy"], special: true, region: "Hoenn" },
  { name: "Spenser", searchNames: ["Spenser"], special: true, region: "Hoenn" },
  { name: "Brandon", searchNames: ["Brandon"], special: true, region: "Hoenn" },
  { name: "Gabby and Ty", searchNames: ["Gabby and Ty"], special: true, region: "Hoenn" },
  { name: "Aarune", searchNames: ["Aarune"], special: true, region: "Hoenn" },
  // Sinnoh (Gen 4) named characters
  { name: "Roark", searchNames: ["Roark"], special: true, region: "Sinnoh" },
  { name: "Gardenia", searchNames: ["Gardenia"], special: true, region: "Sinnoh" },
  { name: "Maylene", searchNames: ["Maylene"], special: true, region: "Sinnoh" },
  { name: "Crasher Wake", searchNames: ["Crasher Wake"], special: true, region: "Sinnoh" },
  { name: "Fantina", searchNames: ["Fantina"], special: true, region: "Sinnoh" },
  { name: "Byron", searchNames: ["Byron"], special: true, region: "Sinnoh" },
  { name: "Candice", searchNames: ["Candice"], special: true, region: "Sinnoh" },
  { name: "Volkner", searchNames: ["Volkner"], special: true, region: "Sinnoh" },
  { name: "Aaron", searchNames: ["Aaron"], special: true, region: "Sinnoh" },
  { name: "Bertha", searchNames: ["Bertha"], special: true, region: "Sinnoh" },
  { name: "Flint", searchNames: ["Flint"], special: true, region: "Sinnoh" },
  { name: "Lucian", searchNames: ["Lucian"], special: true, region: "Sinnoh" },
  { name: "Cynthia", searchNames: ["Cynthia"], special: true, region: "Sinnoh" },
  { name: "Barry", searchNames: ["Barry"], special: true, region: "Sinnoh" },
  { name: "Dawn", searchNames: ["Dawn"], special: true, region: "Sinnoh" },
  { name: "Lucas", searchNames: ["Lucas"], special: true, region: "Sinnoh" },
  { name: "Professor Rowan", searchNames: ["Professor Rowan", "Rowan"], special: true, region: "Sinnoh" },
  { name: "Cyrus", searchNames: ["Cyrus"], special: true, region: "Sinnoh" },
  { name: "Mars", searchNames: ["Mars"], special: true, region: "Sinnoh" },
  { name: "Jupiter", searchNames: ["Jupiter"], special: true, region: "Sinnoh" },
  { name: "Saturn", searchNames: ["Saturn"], special: true, region: "Sinnoh" },
  { name: "Charon", searchNames: ["Charon"], special: true, region: "Sinnoh" },
  { name: "Looker", searchNames: ["Looker"], special: true, region: "Sinnoh" },
  { name: "Cheryl", searchNames: ["Cheryl"], special: true, region: "Sinnoh" },
  { name: "Buck", searchNames: ["Buck"], special: true, region: "Sinnoh" },
  { name: "Marley", searchNames: ["Marley"], special: true, region: "Sinnoh" },
  { name: "Riley", searchNames: ["Riley"], special: true, region: "Sinnoh" },
  { name: "Felicity", searchNames: ["Felicity"], special: true, region: "Sinnoh" },
  // Stat Trainer partner, like Cheryl/Buck/Marley/Riley above.
  { name: "Mira", searchNames: ["Mira"], special: true, region: "Sinnoh" },
  { name: "Roseanne", searchNames: ["Roseanne"], special: true, region: "Sinnoh" },
  { name: "Bebe", searchNames: ["Bebe"], special: true, region: "Sinnoh" },
  // Battle Frontier (Platinum) — Palmer heads the Battle Tower; Argenta (Battle Castle), Dahlia
  // (Battle Hall), Darach (Battle Arcade), and Thorton (Battle Factory) each head another
  // facility.
  { name: "Palmer", searchNames: ["Palmer"], special: true, region: "Sinnoh" },
  { name: "Argenta", searchNames: ["Argenta"], special: true, region: "Sinnoh" },
  { name: "Dahlia", searchNames: ["Dahlia"], special: true, region: "Sinnoh" },
  { name: "Darach", searchNames: ["Darach"], special: true, region: "Sinnoh" },
  { name: "Thorton", searchNames: ["Thorton"], special: true, region: "Sinnoh" },
  // Unova (Gen 5) named characters
  { name: "Cilan", searchNames: ["Cilan"], special: true, region: "Unova" },
  { name: "Chili", searchNames: ["Chili"], special: true, region: "Unova" },
  { name: "Cress", searchNames: ["Cress"], special: true, region: "Unova" },
  { name: "Lenora", searchNames: ["Lenora"], special: true, region: "Unova" },
  { name: "Burgh", searchNames: ["Burgh"], special: true, region: "Unova" },
  { name: "Elesa", searchNames: ["Elesa"], special: true, region: "Unova" },
  { name: "Clay", searchNames: ["Clay"], special: true, region: "Unova" },
  { name: "Skyla", searchNames: ["Skyla"], special: true, region: "Unova" },
  { name: "Brycen", searchNames: ["Brycen"], special: true, region: "Unova" },
  { name: "Drayden", searchNames: ["Drayden"], special: true, region: "Unova" },
  { name: "Roxie", searchNames: ["Roxie"], special: true, region: "Unova" },
  { name: "Marlon", searchNames: ["Marlon"], special: true, region: "Unova" },
  { name: "Shauntal", searchNames: ["Shauntal"], special: true, region: "Unova" },
  { name: "Marshal", searchNames: ["Marshal"], special: true, region: "Unova" },
  { name: "Grimsley", searchNames: ["Grimsley"], special: true, region: "Unova" },
  { name: "Caitlin", searchNames: ["Caitlin"], special: true, region: "Unova" },
  { name: "Alder", searchNames: ["Alder"], special: true, region: "Unova" },
  { name: "Iris", searchNames: ["Iris"], special: true, region: "Unova" },
  { name: "Cheren", searchNames: ["Cheren"], special: true, region: "Unova" },
  { name: "Bianca", searchNames: ["Bianca"], special: true, region: "Unova" },
  { name: "Benga", searchNames: ["Benga"], special: true, region: "Unova" },
  { name: "Hugh", searchNames: ["Hugh"], special: true, region: "Unova" },
  { name: "Emmet", searchNames: ["Emmet"], special: true, region: "Unova" },
  // Ingo's card was matched via his Legends: Arceus cameo appearance, but his primary identity
  // is Unova's Subway Boss (twin brother of Emmet, listed above) — grouped with Emmet here
  // rather than under Hisui, where he's only a late-game crossover appearance.
  { name: "Ingo", searchNames: ["Ingo"], special: true, region: "Unova" },
  { name: "Professor Juniper", searchNames: ["Professor Juniper", "Juniper"], special: true, region: "Unova" },
  { name: "Ghetsis", searchNames: ["Ghetsis"], special: true, region: "Unova" },
  { name: "N", searchNames: ["N"], special: true, region: "Unova" },
  { name: "Colress", searchNames: ["Colress"], special: true, region: "Unova" },
  { name: "Anthea", searchNames: ["Anthea"], special: true, region: "Unova" },
  { name: "Concordia", searchNames: ["Concordia"], special: true, region: "Unova" },
  // Seven Sages: Team Plasma's council of elders (Ghetsis is their leader, already listed above).
  { name: "Zinzolin", searchNames: ["Zinzolin"], special: true, region: "Unova" },
  { name: "Rood", searchNames: ["Rood"], special: true, region: "Unova" },
  { name: "Gorm", searchNames: ["Gorm"], special: true, region: "Unova" },
  { name: "Bronius", searchNames: ["Bronius"], special: true, region: "Unova" },
  { name: "Ryoku", searchNames: ["Ryoku"], special: true, region: "Unova" },
  { name: "Giallo", searchNames: ["Giallo"], special: true, region: "Unova" },
  { name: "Shadow Triad", searchNames: ["Shadow Triad"], special: true, region: "Unova" },
  { name: "Harlequin", searchNames: ["Harlequin"], special: true, region: "Unova" },
  { name: "Cedric Juniper", searchNames: ["Cedric Juniper"], special: true, region: "Unova" },
  { name: "Fennel", searchNames: ["Fennel"], special: true, region: "Unova" },
  { name: "Rosa", searchNames: ["Rosa"], special: true, region: "Unova" },
  { name: "Nate", searchNames: ["Nate"], special: true, region: "Unova" },
  { name: "Hilda", searchNames: ["Hilda"], special: true, region: "Unova" },
  { name: "Hilbert", searchNames: ["Hilbert"], special: true, region: "Unova" },
  { name: "Charles", searchNames: ["Charles"], special: true, region: "Unova" },
  // Kalos (Gen 6) named characters
  { name: "Viola", searchNames: ["Viola"], special: true, region: "Kalos" },
  { name: "Grant", searchNames: ["Grant"], special: true, region: "Kalos" },
  { name: "Korrina", searchNames: ["Korrina"], special: true, region: "Kalos" },
  { name: "Ramos", searchNames: ["Ramos"], special: true, region: "Kalos" },
  { name: "Clemont", searchNames: ["Clemont"], special: true, region: "Kalos" },
  { name: "Valerie", searchNames: ["Valerie"], special: true, region: "Kalos" },
  { name: "Olympia", searchNames: ["Olympia"], special: true, region: "Kalos" },
  { name: "Wulfric", searchNames: ["Wulfric"], special: true, region: "Kalos" },
  { name: "Malva", searchNames: ["Malva"], special: true, region: "Kalos" },
  { name: "Siebold", searchNames: ["Siebold"], special: true, region: "Kalos" },
  { name: "Wikstrom", searchNames: ["Wikstrom"], special: true, region: "Kalos" },
  { name: "Drasna", searchNames: ["Drasna"], special: true, region: "Kalos" },
  { name: "Diantha", searchNames: ["Diantha"], special: true, region: "Kalos" },
  { name: "Serena", searchNames: ["Serena"], special: true, region: "Kalos" },
  { name: "Calem", searchNames: ["Calem"], special: true, region: "Kalos" },
  { name: "Shauna", searchNames: ["Shauna"], special: true, region: "Kalos" },
  { name: "Tierno", searchNames: ["Tierno"], special: true, region: "Kalos" },
  { name: "Trevor", searchNames: ["Trevor"], special: true, region: "Kalos" },
  { name: "Professor Sycamore", searchNames: ["Professor Sycamore", "Sycamore"], special: true, region: "Kalos" },
  { name: "Lysandre", searchNames: ["Lysandre"], special: true, region: "Kalos" },
  { name: "Xerosic", searchNames: ["Xerosic"], special: true, region: "Kalos" },
  // Team Flare's Science Team, alongside Xerosic above.
  { name: "Aliana", searchNames: ["Aliana"], special: true, region: "Kalos" },
  { name: "Celosia", searchNames: ["Celosia"], special: true, region: "Kalos" },
  { name: "Bryony", searchNames: ["Bryony"], special: true, region: "Kalos" },
  { name: "Mable", searchNames: ["Mable"], special: true, region: "Kalos" },
  { name: "AZ", searchNames: ["AZ"], special: true, region: "Kalos" },
  { name: "Bonnie", searchNames: ["Bonnie"], special: true, region: "Kalos" },
  // Dana/Nita: Battle Chateau-titled trainers (Bulbapedia-confirmed X and Y characters).
  { name: "Dana", searchNames: ["Dana"], special: true, region: "Kalos" },
  { name: "Nita", searchNames: ["Nita"], special: true, region: "Kalos" },
  // Morgan/Evelyn: her own card requires discarding "Dana, Evelyn, and Nita" — the same Battle
  // Chateau trio as Dana/Nita, not Hoenn/ORAS as previously guessed from category order.
  { name: "Morgan", searchNames: ["Morgan"], special: true, region: "Kalos" },
  { name: "Evelyn", searchNames: ["Evelyn"], special: true, region: "Kalos" },
  { name: "Cassius", searchNames: ["Cassius"], special: true, region: "Kalos" },
  { name: "Emma", searchNames: ["Emma"], special: true, region: "Kalos" },
  // Sina/Dexio: Professor Sycamore's assistants, fought in Alola. Inver runs Inverse Battles.
  { name: "Sina", searchNames: ["Sina"], special: true, region: "Kalos" },
  { name: "Dexio", searchNames: ["Dexio"], special: true, region: "Kalos" },
  { name: "Chalmers", searchNames: ["Chalmers"], special: true, region: "Kalos" },
  { name: "Inver", searchNames: ["Inver"], special: true, region: "Kalos" },
  // Alola (Gen 7) named characters
  { name: "Ilima", searchNames: ["Ilima"], special: true, region: "Alola" },
  { name: "Lana", searchNames: ["Lana"], special: true, region: "Alola" },
  { name: "Kiawe", searchNames: ["Kiawe"], special: true, region: "Alola" },
  { name: "Mallow", searchNames: ["Mallow"], special: true, region: "Alola" },
  { name: "Sophocles", searchNames: ["Sophocles"], special: true, region: "Alola" },
  { name: "Acerola", searchNames: ["Acerola"], special: true, region: "Alola" },
  { name: "Mina", searchNames: ["Mina"], special: true, region: "Alola" },
  { name: "Hala", searchNames: ["Hala"], special: true, region: "Alola" },
  { name: "Olivia", searchNames: ["Olivia"], special: true, region: "Alola" },
  { name: "Nanu", searchNames: ["Nanu"], special: true, region: "Alola" },
  { name: "Hapu", searchNames: ["Hapu"], special: true, region: "Alola" },
  { name: "Professor Kukui", searchNames: ["Professor Kukui", "Kukui"], special: true, region: "Alola" },
  { name: "Professor Burnet", searchNames: ["Professor Burnet", "Burnet"], special: true, region: "Alola" },
  { name: "Hau", searchNames: ["Hau"], special: true, region: "Alola" },
  { name: "Elio", searchNames: ["Elio"], special: true, region: "Alola" },
  { name: "Selene", searchNames: ["Selene"], special: true, region: "Alola" },
  { name: "Guzma", searchNames: ["Guzma"], special: true, region: "Alola" },
  { name: "Plumeria", searchNames: ["Plumeria"], special: true, region: "Alola" },
  { name: "Lusamine", searchNames: ["Lusamine"], special: true, region: "Alola" },
  { name: "Gladion", searchNames: ["Gladion"], special: true, region: "Alola" },
  { name: "Lillie", searchNames: ["Lillie"], special: true, region: "Alola" },
  // Mohn: Lusamine's husband, Lillie/Gladion's father, Aether Foundation.
  { name: "Mohn", searchNames: ["Mohn"], special: true, region: "Alola" },
  { name: "Kahili", searchNames: ["Kahili"], special: true, region: "Alola" },
  { name: "Molayne", searchNames: ["Molayne"], special: true, region: "Alola" },
  { name: "Samson Oak", searchNames: ["Samson Oak"], special: true, region: "Alola" },
  { name: "Zisu", searchNames: ["Zisu"], special: true, region: "Hisui" },
  { name: "Welder", searchNames: ["Welder"], special: true, region: "Alola" },
  { name: "Faba", searchNames: ["Faba"], special: true, region: "Alola" },
  { name: "Wicke", searchNames: ["Wicke"], special: true, region: "Alola" },
  { name: "Ryuki", searchNames: ["Ryuki"], special: true, region: "Alola" },
  { name: "Harper and Sarah", searchNames: ["Harper and Sarah"], special: true, region: "Alola" },
  // Ultra Recon Squad (Ultra Sun/Ultra Moon): from Ultra Megalopolis, but only met in Alola.
  { name: "Dulse", searchNames: ["Dulse"], special: true, region: "Alola" },
  { name: "Zossie", searchNames: ["Zossie"], special: true, region: "Alola" },
  { name: "Soliera", searchNames: ["Soliera"], special: true, region: "Alola" },
  { name: "Phyco", searchNames: ["Phyco"], special: true, region: "Alola" },
  // Galar (Gen 8) named characters
  { name: "Milo", searchNames: ["Milo"], special: true, region: "Galar" },
  { name: "Nessa", searchNames: ["Nessa"], special: true, region: "Galar" },
  { name: "Kabu", searchNames: ["Kabu"], special: true, region: "Galar" },
  { name: "Bea", searchNames: ["Bea"], special: true, region: "Galar" },
  { name: "Allister", searchNames: ["Allister"], special: true, region: "Galar" },
  { name: "Opal", searchNames: ["Opal"], special: true, region: "Galar" },
  { name: "Gordie", searchNames: ["Gordie"], special: true, region: "Galar" },
  { name: "Melony", searchNames: ["Melony"], special: true, region: "Galar" },
  { name: "Piers", searchNames: ["Piers"], special: true, region: "Galar" },
  { name: "Raihan", searchNames: ["Raihan"], special: true, region: "Galar" },
  { name: "Leon", searchNames: ["Leon"], special: true, region: "Galar" },
  { name: "Hop", searchNames: ["Hop"], special: true, region: "Galar" },
  { name: "Marnie", searchNames: ["Marnie"], special: true, region: "Galar" },
  { name: "Bede", searchNames: ["Bede"], special: true, region: "Galar" },
  { name: "Professor Magnolia", searchNames: ["Professor Magnolia", "Magnolia"], special: true, region: "Galar" },
  { name: "Sonia", searchNames: ["Sonia"], special: true, region: "Galar" },
  { name: "Rose", searchNames: ["Rose"], special: true, region: "Galar" },
  { name: "Oleana", searchNames: ["Oleana"], special: true, region: "Galar" },
  { name: "Peony", searchNames: ["Peony"], special: true, region: "Galar" },
  { name: "Peonia", searchNames: ["Peonia"], special: true, region: "Galar" },
  { name: "Klara", searchNames: ["Klara"], special: true, region: "Galar" },
  { name: "Avery", searchNames: ["Avery"], special: true, region: "Galar" },
  { name: "Sordward", searchNames: ["Sordward"], special: true, region: "Galar" },
  { name: "Shielbert", searchNames: ["Shielbert"], special: true, region: "Galar" },
  { name: "The Masked Royal", searchNames: ["The Masked Royal"], special: true, region: "Galar" },
  { name: "Gloria", searchNames: ["Gloria"], special: true, region: "Galar" },
  { name: "Victor", searchNames: ["Victor"], special: true, region: "Galar" },
  { name: "Honey", searchNames: ["Honey"], special: true, region: "Galar" },
  // Mustard's cards are named "Rapid Strike Style Mustard" / "Single Strike Style Mustard" — no
  // possessive, so soloIndexName's stripping doesn't reduce them to "Mustard" alone; listed as
  // literal candidates instead of writing new parsing logic for this one case.
  { name: "Mustard", searchNames: ["Mustard", "Rapid Strike Style Mustard", "Single Strike Style Mustard"], special: true, region: "Galar" },
  // Paldea (Gen 9) named characters
  { name: "Katy", searchNames: ["Katy"], special: true, region: "Paldea" },
  { name: "Brassius", searchNames: ["Brassius"], special: true, region: "Paldea" },
  { name: "Iono", searchNames: ["Iono"], special: true, region: "Paldea" },
  { name: "Kofu", searchNames: ["Kofu"], special: true, region: "Paldea" },
  { name: "Larry", searchNames: ["Larry"], special: true, region: "Paldea" },
  { name: "Ryme", searchNames: ["Ryme"], special: true, region: "Paldea" },
  { name: "Tulip", searchNames: ["Tulip"], special: true, region: "Paldea" },
  { name: "Grusha", searchNames: ["Grusha"], special: true, region: "Paldea" },
  { name: "Rika", searchNames: ["Rika"], special: true, region: "Paldea" },
  { name: "Poppy", searchNames: ["Poppy"], special: true, region: "Paldea" },
  { name: "Hassel", searchNames: ["Hassel"], special: true, region: "Paldea" },
  { name: "Geeta", searchNames: ["Geeta"], special: true, region: "Paldea" },
  { name: "Nemona", searchNames: ["Nemona"], special: true, region: "Paldea" },
  { name: "Florian", searchNames: ["Florian"], special: true, region: "Paldea" },
  { name: "Juliana", searchNames: ["Juliana"], special: true, region: "Paldea" },
  { name: "Clive", searchNames: ["Clive"], special: true, region: "Paldea" },
  { name: "O'Nare", searchNames: ["O'Nare", "O’Nare"], special: true, region: "Paldea" },
  // Tyme: Bulbapedia-tagged Gym Leader + Rock-type Trainer, from the Paldean Winds short.
  { name: "Tyme", searchNames: ["Tyme"], special: true, region: "Paldea" },
  { name: "Arven", searchNames: ["Arven"], special: true, region: "Paldea" },
  { name: "Penny", searchNames: ["Penny"], special: true, region: "Paldea" },
  { name: "Clavell", searchNames: ["Clavell"], special: true, region: "Paldea" },
  { name: "Jacq", searchNames: ["Jacq"], special: true, region: "Paldea" },
  { name: "Amarys", searchNames: ["Amarys"], special: true, region: "Paldea" },
  { name: "Giacomo", searchNames: ["Giacomo"], special: true, region: "Paldea" },
  { name: "Mela", searchNames: ["Mela"], special: true, region: "Paldea" },
  { name: "Atticus", searchNames: ["Atticus"], special: true, region: "Paldea" },
  { name: "Ortega", searchNames: ["Ortega"], special: true, region: "Paldea" },
  { name: "Eri", searchNames: ["Eri"], special: true, region: "Paldea" },
  // Kitakami/Blueberry Academy (Teal Mask / Indigo Disk DLC)
  { name: "Kieran", searchNames: ["Kieran"], special: true, region: "Paldea" },
  { name: "Carmine", searchNames: ["Carmine"], special: true, region: "Paldea" },
  { name: "Perrin", searchNames: ["Perrin"], special: true, region: "Paldea" },
  { name: "Briar", searchNames: ["Briar"], special: true, region: "Paldea" },
  { name: "Crispin", searchNames: ["Crispin"], special: true, region: "Paldea" },
  { name: "Lacey", searchNames: ["Lacey"], special: true, region: "Paldea" },
  { name: "Drayton", searchNames: ["Drayton"], special: true, region: "Paldea" },
  { name: "Cara Liss", searchNames: ["Cara Liss"], special: true, region: "Galar" },
  { name: "Dendra", searchNames: ["Dendra"], special: true, region: "Paldea" },
  { name: "Gwynn", searchNames: ["Gwynn"], special: true, region: "Lumiose" },
  { name: "Iscan", searchNames: ["Iscan"], special: true, region: "Hisui" },
  { name: "Miriam", searchNames: ["Miriam"], special: true, region: "Paldea" },
  { name: "Naveen", searchNames: ["Naveen"], special: true, region: "Lumiose" },
  { name: "Raifort", searchNames: ["Raifort"], special: true, region: "Paldea" },
  { name: "Saguaro", searchNames: ["Saguaro"], special: true, region: "Paldea" },
  { name: "Salvatore", searchNames: ["Salvatore"], special: true, region: "Paldea" },
  { name: "Tarragon", searchNames: ["Tarragon"], special: true, region: "Lumiose" },
  { name: "Arezu", searchNames: ["Arezu"], special: true, region: "Hisui" },
  { name: "Jacinthe", searchNames: ["Jacinthe"], special: true, region: "Lumiose" },
  { name: "Professor Sada", searchNames: ["Professor Sada", "Sada"], special: true, region: "Paldea" },
  { name: "Professor Turo", searchNames: ["Professor Turo", "Turo"], special: true, region: "Paldea" },
  { name: "Cassiopeia", searchNames: ["Cassiopeia"], special: true, region: "Paldea" },
  // Billy is O'Nare's husband; Bulbapedia covers the pair in one "Glitterati" article.
  { name: "Billy", searchNames: ["Billy"], special: true, region: "Paldea", bulbapediaPage: "Glitterati" },
  { name: "Yukito and Hideko", searchNames: ["Yukito and Hideko"], special: true, region: "Paldea" },
  { name: "Harrington", searchNames: ["Harrington"], special: true, region: "Paldea" },
  { name: "Carmen", searchNames: ["Carmen"], special: true, region: "Paldea" },
  { name: "Youssef", searchNames: ["Youssef"], special: true, region: "Paldea" },
  { name: "Cyrano", searchNames: ["Cyrano"], special: true, region: "Paldea" },
  // Hisui (Legends: Arceus) named characters
  { name: "Professor Laventon", searchNames: ["Professor Laventon", "Laventon"], special: true, region: "Hisui" },
  { name: "Cyllene", searchNames: ["Cyllene"], special: true, region: "Hisui" },
  { name: "Adaman", searchNames: ["Adaman"], special: true, region: "Hisui" },
  { name: "Irida", searchNames: ["Irida"], special: true, region: "Hisui" },
  { name: "Volo", searchNames: ["Volo"], special: true, region: "Hisui" },
  { name: "Akari", searchNames: ["Akari"], special: true, region: "Hisui" },
  { name: "Rei", searchNames: ["Rei"], special: true, region: "Hisui" },
  { name: "Cogita", searchNames: ["Cogita"], special: true, region: "Hisui" },
  { name: "Kamado", searchNames: ["Kamado"], special: true, region: "Hisui" },
  { name: "Choy", searchNames: ["Choy"], special: true, region: "Hisui" },
  // Remaining Diamond/Pearl Clan wardens (Iscan and Arezu are listed above).
  { name: "Mai", searchNames: ["Mai"], special: true, region: "Hisui" },
  { name: "Lian", searchNames: ["Lian"], special: true, region: "Hisui" },
  { name: "Palina", searchNames: ["Palina"], special: true, region: "Hisui" },
  { name: "Gaeric", searchNames: ["Gaeric"], special: true, region: "Hisui" },
  { name: "Melli", searchNames: ["Melli"], special: true, region: "Hisui" },
  { name: "Calaba", searchNames: ["Calaba"], special: true, region: "Hisui" },
  { name: "Sabi", searchNames: ["Sabi"], special: true, region: "Hisui" },
  // Galaxy Team fighters, then the Miss Fortune sisters.
  { name: "Beni", searchNames: ["Beni"], special: true, region: "Hisui" },
  { name: "Ress", searchNames: ["Ress"], special: true, region: "Hisui" },
  { name: "Charm", searchNames: ["Charm"], special: true, region: "Hisui", bulbapediaPage: "Charm (Hisui)" },
  { name: "Clover", searchNames: ["Clover"], special: true, region: "Hisui" },
  { name: "Coin", searchNames: ["Coin"], special: true, region: "Hisui", bulbapediaPage: "Coin (Hisui)" },
  // Lumiose (Legends: Z-A) named characters. AZ already exists as a Kalos entry above and
  // returns in Z-A, so not duplicated here. Most have no card yet, so they use Bulbapedia art.
  { name: "Urbain", searchNames: ["Urbain"], special: true, region: "Lumiose" },
  { name: "Canari", searchNames: ["Canari"], special: true, region: "Lumiose" },
  { name: "Philippe", searchNames: ["Philippe"], special: true, region: "Lumiose" },
  { name: "Jett", searchNames: ["Jett"], special: true, region: "Lumiose" },
  { name: "Harmony", searchNames: ["Harmony"], special: true, region: "Lumiose", bulbapediaPage: "Harmony (game)" },
  { name: "Paxton", searchNames: ["Paxton"], special: true, region: "Lumiose", bulbapediaPage: "Paxton (game)" },
  { name: "Taunie", searchNames: ["Taunie"], special: true, region: "Lumiose" },
  { name: "Lida", searchNames: ["Lida"], special: true, region: "Lumiose" },
  { name: "Ansha", searchNames: ["Ansha"], special: true, region: "Lumiose" },
  { name: "Vinnie", searchNames: ["Vinnie"], special: true, region: "Lumiose" },
  { name: "Corbeau", searchNames: ["Corbeau"], special: true, region: "Lumiose" },
  { name: "Ivor", searchNames: ["Ivor"], special: true, region: "Lumiose" },
  { name: "Josée", searchNames: ["Josée"], special: true, region: "Lumiose" },
  { name: "Lebanne", searchNames: ["Lebanne"], special: true, region: "Lumiose" },
  { name: "Grisham", searchNames: ["Grisham"], special: true, region: "Lumiose" },
  { name: "Griselle", searchNames: ["Griselle"], special: true, region: "Lumiose" },
  { name: "Mani", searchNames: ["Mani"], special: true, region: "Lumiose" },
  { name: "Asami", searchNames: ["Asami"], special: true, region: "Lumiose" },
  // Z-A Royale promotion-match opponents.
  { name: "Zach", searchNames: ["Zach"], special: true, region: "Lumiose" },
  { name: "Xavi", searchNames: ["Xavi"], special: true, region: "Lumiose" },
  { name: "Yvon", searchNames: ["Yvon"], special: true, region: "Lumiose" },
  { name: "Rintaro", searchNames: ["Rintaro"], special: true, region: "Lumiose" },
  { name: "Andi", searchNames: ["Andi"], special: true, region: "Lumiose" },
  // Pokémon GO — the three Team Leaders, not tied to any mainline region.
  { name: "Blanche", searchNames: ["Blanche"], special: true, region: "Pokémon GO" },
  { name: "Candela", searchNames: ["Candela"], special: true, region: "Pokémon GO" },
  { name: "Spark", searchNames: ["Spark"], special: true, region: "Pokémon GO" },
  { name: "Professor Willow", searchNames: ["Professor Willow", "Willow"], special: true, region: "Pokémon GO" },
  // Generic trainer classes — not Kanto-specific (every region has these), tagged "Universal".
  // Kanto's own roster (Gen 1) first, then every other generic class introduced across Gen
  // 2-9, deduplicated where a later game reused an earlier class name.
  { name: "Youngster", searchNames: ["Youngster"] },
  { name: "Bug Catcher", searchNames: ["Bug Catcher"] },
  { name: "Lass", searchNames: ["Lass"] },
  { name: "Sailor", searchNames: ["Sailor"] },
  { name: "Jr. Trainer♂", searchNames: ["Jr. Trainer"] },
  { name: "Jr. Trainer♀", searchNames: ["Jr. Trainer"] },
  { name: "Pokémaniac", searchNames: ["Pokemaniac", "Pokémaniac"] },
  { name: "Super Nerd", searchNames: ["Super Nerd"] },
  { name: "Hiker", searchNames: ["Hiker"] },
  { name: "Biker", searchNames: ["Biker"] },
  { name: "Burglar", searchNames: ["Burglar"] },
  { name: "Engineer", searchNames: ["Engineer"] },
  { name: "Fisherman", searchNames: ["Fisherman", "Fisher"] },
  { name: "Swimmer", searchNames: ["Swimmer"] },
  { name: "Cue Ball", searchNames: ["Cue Ball"] },
  { name: "Gambler", searchNames: ["Gambler"] },
  { name: "Beauty", searchNames: ["Beauty"] },
  { name: "Psychic", searchNames: ["Psychic"] },
  { name: "Rocker", searchNames: ["Rocker"] },
  { name: "Juggler", searchNames: ["Juggler"] },
  { name: "Tamer", searchNames: ["Tamer"] },
  { name: "Bird Keeper", searchNames: ["Bird Keeper"] },
  { name: "Blackbelt", searchNames: ["Black Belt", "Blackbelt"] },
  { name: "Chief", searchNames: ["Chief"] },
  { name: "Scientist", searchNames: ["Scientist"] },
  { name: "Cooltrainer♂", searchNames: ["Cooltrainer", "Ace Trainer"] },
  { name: "Cooltrainer♀", searchNames: ["Cooltrainer", "Ace Trainer"] },
  { name: "Gentleman", searchNames: ["Gentleman"] },
  { name: "Channeler", searchNames: ["Channeler"] },
  // Gen 2 (Johto)
  { name: "Camper", searchNames: ["Camper"] },
  { name: "Picnicker", searchNames: ["Picnicker"] },
  // Unlike Cooltrainer♂/♀ and Jr. Trainer♂/♀ (which both resolve to real art), the constructed
  // "Pokéfan♂"/"Pokéfan♀" Bulbapedia lookup titles never matched anything — same situation as
  // Swimmer: the real class page is titled "Poké Fan" (with a space, no gender symbol), not two
  // distinct gendered articles. Merged back to a single unisex entry so it actually gets art.
  { name: "Poké Fan", searchNames: ["Pokéfan", "Pokefan", "Poké Fan"] },
  { name: "Teacher", searchNames: ["Teacher"] },
  { name: "Boarder", searchNames: ["Boarder"] },
  { name: "Skier", searchNames: ["Skier"] },
  { name: "Medium", searchNames: ["Medium"] },
  { name: "Kimono Girl", searchNames: ["Kimono Girl"] },
  { name: "Sage", searchNames: ["Sage"] },
  { name: "Officer", searchNames: ["Officer", "Policeman"] },
  { name: "Firebreather", searchNames: ["Firebreather"] },
  { name: "Guitarist", searchNames: ["Guitarist"] },
  // Gen 3 (Hoenn)
  { name: "Aroma Lady", searchNames: ["Aroma Lady"] },
  { name: "Bug Maniac", searchNames: ["Bug Maniac"] },
  { name: "Collector", searchNames: ["Collector"] },
  { name: "Crush Girl", searchNames: ["Crush Girl"] },
  { name: "Expert", searchNames: ["Expert"] },
  { name: "Kindler", searchNames: ["Kindler"] },
  { name: "Lady", searchNames: ["Lady"] },
  { name: "Ninja Boy", searchNames: ["Ninja Boy"] },
  { name: "Old Couple", searchNames: ["Old Couple"] },
  { name: "Rich Boy", searchNames: ["Rich Boy"] },
  { name: "Ruin Maniac", searchNames: ["Ruin Maniac"] },
  { name: "School Kid", searchNames: ["School Kid"] },
  { name: "Sis and Bro", searchNames: ["Sis and Bro"] },
  { name: "Triathlete", searchNames: ["Triathlete"] },
  { name: "Tuber", searchNames: ["Tuber"] },
  { name: "Twins", searchNames: ["Twins"] },
  { name: "Team Aqua Grunt", searchNames: ["Team Aqua Grunt", "Aqua Grunt"] },
  { name: "Team Magma Grunt", searchNames: ["Team Magma Grunt", "Magma Grunt"] },
  // Gen 4 (Sinnoh) — "Ace Trainer" is the modern rename of Cooltrainer (merged above), and
  // "Policeman" the same NPC archetype as Officer (merged above), so neither gets its own entry.
  { name: "Battle Girl", searchNames: ["Battle Girl"] },
  { name: "Cyclist", searchNames: ["Cyclist"] },
  { name: "Dragon Tamer", searchNames: ["Dragon Tamer"] },
  { name: "Roughneck", searchNames: ["Roughneck"] },
  { name: "Veteran", searchNames: ["Veteran"] },
  { name: "Waitress", searchNames: ["Waitress"] },
  { name: "Worker", searchNames: ["Worker"] },
  { name: "Team Galactic Grunt", searchNames: ["Team Galactic Grunt", "Galactic Grunt"] },
  // Gen 5 (Unova)
  { name: "Artist", searchNames: ["Artist"] },
  { name: "Backpacker", searchNames: ["Backpacker"] },
  { name: "Baker", searchNames: ["Baker"] },
  { name: "Clerk", searchNames: ["Clerk"] },
  { name: "Depot Agent", searchNames: ["Depot Agent"] },
  { name: "Doctor", searchNames: ["Doctor"] },
  { name: "Nurse", searchNames: ["Nurse"] },
  { name: "Nursery Aide", searchNames: ["Nursery Aide"] },
  { name: "Parasol Lady", searchNames: ["Parasol Lady"] },
  { name: "Pokémon Breeder", searchNames: ["Pokémon Breeder", "Pokemon Breeder"] },
  { name: "Pokémon Ranger", searchNames: ["Pokémon Ranger", "Pokemon Ranger"] },
  { name: "Preschooler", searchNames: ["Preschooler"] },
  { name: "Socialite", searchNames: ["Socialite"] },
  { name: "Waiter", searchNames: ["Waiter"] },
  { name: "Musician", searchNames: ["Musician"] },
  { name: "Team Plasma Grunt", searchNames: ["Team Plasma Grunt", "Plasma Grunt"] },
  // Gen 6 (Kalos)
  { name: "Fairy Tale Girl", searchNames: ["Fairy Tale Girl"] },
  { name: "Furisode Girl", searchNames: ["Furisode Girl"] },
  { name: "Hex Maniac", searchNames: ["Hex Maniac"] },
  { name: "Punk Guy", searchNames: ["Punk Guy"] },
  { name: "Punk Girl", searchNames: ["Punk Girl"] },
  { name: "Sky Trainer", searchNames: ["Sky Trainer"] },
  { name: "Team Flare Grunt", searchNames: ["Team Flare Grunt", "Flare Grunt"] },
  // Gen 7 (Alola)
  { name: "Delinquent", searchNames: ["Delinquent"] },
  { name: "Golfer", searchNames: ["Golfer"] },
  { name: "Office Worker", searchNames: ["Office Worker"] },
  { name: "Rising Star", searchNames: ["Rising Star"] },
  { name: "Surfer", searchNames: ["Surfer"] },
  { name: "Team Skull Grunt", searchNames: ["Team Skull Grunt", "Skull Grunt"] },
  { name: "Aether Foundation Employee", searchNames: ["Aether Foundation Employee"] },
  // Gen 8 (Galar)
  { name: "League Staff", searchNames: ["League Staff"] },
  { name: "Team Yell Grunt", searchNames: ["Team Yell Grunt", "Yell Grunt"] },
  { name: "Cheerleader", searchNames: ["Cheerleader"] },
  // Gen 9 (Paldea)
  { name: "Rancher", searchNames: ["Rancher"] },
  { name: "Restaurant Employee", searchNames: ["Restaurant Employee"] },
  { name: "Sports Student", searchNames: ["Sports Student"] },
  { name: "Student", searchNames: ["Student"] },
  // Additional generic classes/ranks found in a full catalog sweep, missed the first pass
  { name: "Schoolboy", searchNames: ["Schoolboy"] },
  { name: "Schoolgirl", searchNames: ["Schoolgirl"] },
  { name: "Poké Kid", searchNames: ["Poké Kid", "Poke Kid"] },
  { name: "Roller Skater", searchNames: ["Roller Skater"] },
  { name: "Ruffian", searchNames: ["Ruffian"] },
  { name: "Sightseer", searchNames: ["Sightseer"] },
  { name: "TV Reporter", searchNames: ["TV Reporter"] },
  { name: "Traveling Merchant", searchNames: ["Traveling Merchant"] },
  { name: "Team Star Grunt", searchNames: ["Team Star Grunt"] },
  { name: "Team Aqua Admin", searchNames: ["Team Aqua Admin"] },
  { name: "Team Magma Admin", searchNames: ["Team Magma Admin"] },
  // Rust Syndicate: Legends: Z-A's villain faction, Bulbapedia-confirmed as a real trainer class.
  { name: "Rust Syndicate Grunt", searchNames: ["Rust Syndicate Grunt"] },
  // Full Bulbapedia Category:Trainer classes diff — every remaining generic class documented
  // there that wasn't already covered by name (job/archetype titles, duo/group classes, etc.).
  { name: "A-list Actor", searchNames: ["A-list Actor"] },
  { name: "Ace Duo", searchNames: ["Ace Duo"] },
  { name: "Actor", searchNames: ["Actor"] },
  { name: "Actress", searchNames: ["Actress"] },
  { name: "Alpha Trainer", searchNames: ["Alpha Trainer"] },
  { name: "Area Leader", searchNames: ["Area Leader"] },
  { name: "Artist Family", searchNames: ["Artist Family"] },
  { name: "Assistant", searchNames: ["Assistant"] },
  { name: "Athlete", searchNames: ["Athlete"] },
  { name: "Athletic Siblings", searchNames: ["Athletic Siblings"] },
  { name: "Backers", searchNames: ["Backers"] },
  { name: "Bandana Guy", searchNames: ["Bandana Guy"] },
  { name: "Bandit", searchNames: ["Bandit"] },
  { name: "Baron", searchNames: ["Baron"] },
  { name: "Baroness", searchNames: ["Baroness"] },
  { name: "Battle Chatelaine", searchNames: ["Battle Chatelaine"] },
  { name: "Battle Legend", searchNames: ["Battle Legend"] },
  { name: "Beginning Trainer", searchNames: ["Beginning Trainer"] },
  { name: "Bellhop", searchNames: ["Bellhop"] },
  { name: "Big Star", searchNames: ["Big Star"] },
  { name: "Bodybuilder", searchNames: ["Bodybuilder"] },
  { name: "Bolts & Brawn", searchNames: ["Bolts & Brawn"] },
  { name: "Boss Trainer", searchNames: ["Boss Trainer"] },
  { name: "Brains & Brawn", searchNames: ["Brains & Brawn"] },
  { name: "Bug-Catching Man", searchNames: ["Bug-Catching Man"] },
  { name: "Butler", searchNames: ["Butler"] },
  { name: "Cabbie", searchNames: ["Cabbie"] },
  { name: "Café Master", searchNames: ["Café Master"] },
  { name: "Cameraman", searchNames: ["Cameraman"] },
  { name: "Capoeira Couple", searchNames: ["Capoeira Couple"] },
  { name: "Casual Dude", searchNames: ["Casual Dude"] },
  { name: "Casual Guy", searchNames: ["Casual Guy"] },
  { name: "Celebrity", searchNames: ["Celebrity"] },
  { name: "Challenger", searchNames: ["Challenger"] },
  { name: "Chaser", searchNames: ["Chaser"] },
  { name: "Chef", searchNames: ["Chef"] },
  { name: "Chic Actress", searchNames: ["Chic Actress"] },
  { name: "Child Star", searchNames: ["Child Star"] },
  { name: "Close Siblings", searchNames: ["Close Siblings"] },
  { name: "Clown", searchNames: ["Clown"] },
  { name: "Coach Trainer", searchNames: ["Coach Trainer"] },
  { name: "Coffee Aficionados", searchNames: ["Coffee Aficionados"] },
  { name: "Colleagues", searchNames: ["Colleagues"] },
  { name: "Colosseum Leader", searchNames: ["Colosseum Leader"] },
  { name: "Colosseum Master", searchNames: ["Colosseum Master"] },
  { name: "Comedian", searchNames: ["Comedian"] },
  { name: "Commander", searchNames: ["Commander"] },
  { name: "Cool Beauty", searchNames: ["Cool Beauty"] },
  { name: "Cool Couple", searchNames: ["Cool Couple"] },
  { name: "Countess", searchNames: ["Countess"] },
  { name: "Courier", searchNames: ["Courier"] },
  { name: "Cowgirl", searchNames: ["Cowgirl"] },
  { name: "Crush Kin", searchNames: ["Crush Kin"] },
  { name: "Curmudgeon", searchNames: ["Curmudgeon"] },
  { name: "Cute Maniac", searchNames: ["Cute Maniac"] },
  { name: "Cute Trainer", searchNames: ["Cute Trainer"] },
  { name: "Dancer", searchNames: ["Dancer"] },
  { name: "Dancing Family", searchNames: ["Dancing Family"] },
  { name: "Daring Couple", searchNames: ["Daring Couple"] },
  { name: "Double Team", searchNames: ["Double Team"] },
  { name: "Driver", searchNames: ["Driver"] },
  { name: "Duchess", searchNames: ["Duchess"] },
  { name: "Duke", searchNames: ["Duke"] },
  { name: "Earl", searchNames: ["Earl"] },
  { name: "Electrifying Guy", searchNames: ["Electrifying Guy"] },
  { name: "Executive", searchNames: ["Executive"] },
  { name: "Factory Head", searchNames: ["Factory Head"] },
  { name: "Festival Boy", searchNames: ["Festival Boy"] },
  { name: "Festival Girl", searchNames: ["Festival Girl"] },
  { name: "Fine Actor", searchNames: ["Fine Actor"] },
  { name: "Firefighter", searchNames: ["Firefighter"] },
  { name: "Fist of Justice", searchNames: ["Fist of Justice"] },
  { name: "Free Diver", searchNames: ["Free Diver"] },
  { name: "Freshwoman", searchNames: ["Freshwoman"] },
  { name: "Fun Old Man", searchNames: ["Fun Old Man"] },
  { name: "Future Girl", searchNames: ["Future Girl"] },
  { name: "Gardener", searchNames: ["Gardener"] },
  { name: "Garçon", searchNames: ["Garçon"] },
  { name: "Girl In Love", searchNames: ["Girl In Love"] },
  { name: "Girlfriend", searchNames: ["Girlfriend"] },
  { name: "Glasses Man", searchNames: ["Glasses Man"] },
  { name: "Golf Buddies", searchNames: ["Golf Buddies"] },
  { name: "Gourmet", searchNames: ["Gourmet"] },
  { name: "Grade-Schooler", searchNames: ["Grade-Schooler"] },
  { name: "Grand Duchess", searchNames: ["Grand Duchess"] },
  { name: "Grand Duke", searchNames: ["Grand Duke"] },
  { name: "Guy", searchNames: ["Guy"] },
  { name: "Gym Challenger", searchNames: ["Gym Challenger"] },
  { name: "Gym Trainer", searchNames: ["Gym Trainer"] },
  { name: "Hardheaded Girl", searchNames: ["Hardheaded Girl"] },
  { name: "Haunted Man", searchNames: ["Haunted Man"] },
  { name: "High-Tech Maniac", searchNames: ["High-Tech Maniac"] },
  { name: "Hiking Club Member", searchNames: ["Hiking Club Member"] },
  { name: "Hiking Girl", searchNames: ["Hiking Girl"] },
  { name: "Honeymooners", searchNames: ["Honeymooners"] },
  { name: "Hooligans", searchNames: ["Hooligans"] },
  { name: "Hoopster", searchNames: ["Hoopster"] },
  { name: "Hunter", searchNames: ["Hunter"] },
  { name: "Hyperspace Trainer", searchNames: ["Hyperspace Trainer"] },
  { name: "Icy Guy", searchNames: ["Icy Guy"] },
  { name: "Idol", searchNames: ["Idol"] },
  { name: "Infielder", searchNames: ["Infielder"] },
  { name: "Instructor", searchNames: ["Instructor"] },
  { name: "Interviewers", searchNames: ["Interviewers"] },
  { name: "Janitor", searchNames: ["Janitor"] },
  { name: "Jogger", searchNames: ["Jogger"] },
  { name: "Junior Representative", searchNames: ["Junior Representative"] },
  { name: "Karate Family", searchNames: ["Karate Family"] },
  { name: "Lady in Suit", searchNames: ["Lady in Suit"] },
  { name: "Leader-in-Training", searchNames: ["Leader-in-Training"] },
  { name: "League Club", searchNames: ["League Club"] },
  { name: "Linebacker", searchNames: ["Linebacker"] },
  { name: "Lone Wolf", searchNames: ["Lone Wolf"] },
  { name: "Lumiose Gang Member", searchNames: ["Lumiose Gang Member"] },
  { name: "Lumiose Safety Group", searchNames: ["Lumiose Safety Group"] },
  { name: "Madame", searchNames: ["Madame"] },
  { name: "Magician's Apprentice", searchNames: ["Magician's Apprentice"] },
  { name: "Maid", searchNames: ["Maid"] },
  { name: "Marchioness", searchNames: ["Marchioness"] },
  { name: "Marquis", searchNames: ["Marquis"] },
  { name: "Masked Man", searchNames: ["Masked Man"] },
  { name: "Masked Woman", searchNames: ["Masked Woman"] },
  { name: "Master & Apprentice", searchNames: ["Master & Apprentice"] },
  { name: "Master Class", searchNames: ["Master Class"] },
  { name: "Master Dojo Student", searchNames: ["Master Dojo Student"] },
  { name: "Master Mimic", searchNames: ["Master Mimic"] },
  { name: "Master Representative", searchNames: ["Master Representative"] },
  { name: "Matron", searchNames: ["Matron"] },
  { name: "Mature Couple", searchNames: ["Mature Couple"] },
  { name: "May-December Couple", searchNames: ["May-December Couple"] },
  { name: "Medical Team", searchNames: ["Medical Team"] },
  { name: "Model", searchNames: ["Model"] },
  { name: "Monsieur", searchNames: ["Monsieur"] },
  { name: "Movie Star", searchNames: ["Movie Star"] },
  { name: "Music Crew", searchNames: ["Music Crew"] },
  { name: "Mysterious Sisters", searchNames: ["Mysterious Sisters"] },
  { name: "Mystery Man", searchNames: ["Mystery Man"] },
  { name: "Myth Trainer", searchNames: ["Myth Trainer"] },
  { name: "Navigator", searchNames: ["Navigator"] },
  { name: "New Actress", searchNames: ["New Actress"] },
  { name: "New Star", searchNames: ["New Star"] },
  { name: "Newscaster", searchNames: ["Newscaster"] },
  { name: "Novice", searchNames: ["Novice"] },
  { name: "Ordinary Guy", searchNames: ["Ordinary Guy"] },
  { name: "Ordinary Lady", searchNames: ["Ordinary Lady"] },
  { name: "Owner", searchNames: ["Owner"] },
  { name: "Painter", searchNames: ["Painter"] },
  { name: "Passionate Man", searchNames: ["Passionate Man"] },
  { name: "Passionate Rider", searchNames: ["Passionate Rider"] },
  { name: "Patissier Pair", searchNames: ["Patissier Pair"] },
  { name: "PI", searchNames: ["PI"] },
  { name: "Picnic Girl", searchNames: ["Picnic Girl"] },
  { name: "Pikachu Fan", searchNames: ["Pikachu Fan"] },
  { name: "Pilot", searchNames: ["Pilot"] },
  { name: "Poison Tongue Boy", searchNames: ["Poison Tongue Boy"] },
  { name: "Poké Fan Family", searchNames: ["Poké Fan Family"] },
  { name: "Poké Maniac", searchNames: ["Poké Maniac"] },
  { name: "Police Officer", searchNames: ["Police Officer"] },
  { name: "Postman", searchNames: ["Postman"] },
  { name: "Principal", searchNames: ["Principal"] },
  { name: "Punk Couple", searchNames: ["Punk Couple"] },
  { name: "Punk Pair", searchNames: ["Punk Pair"] },
  { name: "Raichu Duo", searchNames: ["Raichu Duo"] },
  { name: "Rail Staff", searchNames: ["Rail Staff"] },
  { name: "Rangers", searchNames: ["Rangers"] },
  { name: "Reporter", searchNames: ["Reporter"] },
  { name: "Rider", searchNames: ["Rider"] },
  { name: "Rising Star Duo", searchNames: ["Rising Star Duo"] },
  { name: "Roller Boy", searchNames: ["Roller Boy"] },
  { name: "Rookie", searchNames: ["Rookie"] },
  { name: "Rotation Girl", searchNames: ["Rotation Girl"] },
  { name: "Sashay Fan Club", searchNames: ["Sashay Fan Club"] },
  { name: "Sci-Fi Maniac", searchNames: ["Sci-Fi Maniac"] },
  { name: "Scuba Diver", searchNames: ["Scuba Diver"] },
  { name: "Secret Base Trainer", searchNames: ["Secret Base Trainer"] },
  { name: "Senior Representative", searchNames: ["Senior Representative"] },
  { name: "Shady Guy", searchNames: ["Shady Guy"] },
  { name: "Shocking Girl", searchNames: ["Shocking Girl"] },
  { name: "Sisters in Suffering", searchNames: ["Sisters in Suffering"] },
  { name: "Smasher", searchNames: ["Smasher"] },
  { name: "Sparring Partners", searchNames: ["Sparring Partners"] },
  { name: "Spy", searchNames: ["Spy"] },
  { name: "Star Actor", searchNames: ["Star Actor"] },
  { name: "Steel Spirit", searchNames: ["Steel Spirit"] },
  { name: "Street Thug", searchNames: ["Street Thug"] },
  { name: "Striker", searchNames: ["Striker"] },
  { name: "Stubborn Boy", searchNames: ["Stubborn Boy"] },
  { name: "Supertrainer", searchNames: ["Supertrainer"] },
  { name: "Swimmer Girls", searchNames: ["Swimmer Girls"] },
  { name: "Swimming Champ", searchNames: ["Swimming Champ"] },
  { name: "Swimming Club Member", searchNames: ["Swimming Club Member"] },
  { name: "Teammates", searchNames: ["Teammates"] },
  { name: "Three Brothers", searchNames: ["Three Brothers"] },
  { name: "Three Sisters", searchNames: ["Three Sisters"] },
  { name: "Tomboy", searchNames: ["Tomboy"] },
  { name: "Tourist", searchNames: ["Tourist"] },
  { name: "Tourist Couple", searchNames: ["Tourist Couple"] },
  { name: "Tower Tycoon", searchNames: ["Tower Tycoon"] },
  { name: "Traveling Guy", searchNames: ["Traveling Guy"] },
  { name: "Traveling Lady", searchNames: ["Traveling Lady"] },
  { name: "Trial Guide", searchNames: ["Trial Guide"] },
  { name: "Twin Brothers", searchNames: ["Twin Brothers"] },
  { name: "Twin Sisters", searchNames: ["Twin Sisters"] },
  { name: "Unique Star", searchNames: ["Unique Star"] },
  { name: "Unstoppable Forces", searchNames: ["Unstoppable Forces"] },
  { name: "Veteran Duo", searchNames: ["Veteran Duo"] },
  { name: "Veteran Star", searchNames: ["Veteran Star"] },
  { name: "Viscount", searchNames: ["Viscount"] },
  { name: "Viscountess", searchNames: ["Viscountess"] },
  { name: "Warden", searchNames: ["Warden"] },
  { name: "Warlord", searchNames: ["Warlord"] },
  { name: "Warrior", searchNames: ["Warrior"] },
  // The Winstrates are a specific named family near Mauville City, not a recurring generic
  // class every region has — region-locked to Hoenn, unlike its neighbors in this list.
  { name: "Winstrate Family", searchNames: ["Winstrate Family"], region: "Hoenn" },
  // Same for these named groups, each tied to a single game's challenge.
  { name: "Eevee Users", searchNames: ["Eevee Users"], region: "Alola", bulbapediaPage: "Eevee users" },
  { name: "Furfrou League", searchNames: ["Furfrou League"], region: "Lumiose" },
  { name: "World Champion", searchNames: ["World Champion"] },
  { name: "World Finalist", searchNames: ["World Finalist"] },
  { name: "World Runner-up", searchNames: ["World Runner-up"] },
  { name: "Young Couple", searchNames: ["Young Couple"] },
  { name: "Youth Athlete", searchNames: ["Youth Athlete"] },
  { name: "Youthful Couple", searchNames: ["Youthful Couple"] },
  { name: "Kruger Family", searchNames: ["Kruger Family"] },
  { name: "Team Flare Admin", searchNames: ["Team Flare Admin"] },
  { name: "Team Flare Nouveau", searchNames: ["Team Flare Nouveau"] },
  { name: "Team GO Rocket Grunt", searchNames: ["Team GO Rocket Grunt"] },
  { name: "Team GO Rocket Leader", searchNames: ["Team GO Rocket Leader"] },
  { name: "Team Rainbow Rocket Grunt", searchNames: ["Team Rainbow Rocket Grunt"] },
  { name: "Cipher Admin", searchNames: ["Cipher Admin"] },
  { name: "Cipher Peon", searchNames: ["Cipher Peon"] },
];

// The point of the Trainers page is one tile per trainer, not one per card — pokemontcg.io
// names most Supporter cards after their signature move ("Bill's Analysis", "Bill's
// Maintenance", "Bill's Transfer"), so the possessive prefix is the trainer's actual name.
function soloIndexName(cardName: string): string {
  const noVariantTag = cardName.replace(/\s*\([^)]*\)\s*$/, "");
  // Both apostrophe variants matter here — vintage Gym Heroes/Gym Challenge card names (e.g.
  // "Bill's Maintenance", "Brock's Grit", "Sabrina's Suggestion") use a typographic curly
  // apostrophe (’, U+2019) in pokemontcg.io's data, not the straight one ('). Only matching
  // straight quotes silently failed every one of these vintage possessive cards — they never
  // stripped down to the trainer's name and so never matched their roster entry at all.
  const possessiveMatch = noVariantTag.match(/^(.+?)['’]s\s+.+$/);
  return (possessiveMatch ? possessiveMatch[1] : noVariantTag).toLowerCase();
}

// Organizations whose Supporter cards flip the usual possessive pattern: instead of "Ariana's
// Something" (person's signature move — the standard shape soloIndexName handles), these are
// "Team Rocket's Ariana" (org's member) — the actual person's name is what comes AFTER 's, not
// before. Missing this meant Ariana/Proton/Petrel/Archer's cards indexed under "team rocket"
// and never matched their own roster entries at all.
const ORG_POSSESSIVE_PREFIXES = ["Team Rocket", "Team Aqua", "Team Magma", "Team Galactic", "Team Plasma", "Team Flare", "Team Skull", "Team Yell"];

// Tag-team/combo cards ("Misty & Lorelei", "Red & Blue") indexed under each individual name
// they contain — kept in a SEPARATE map from solo cards, and only ever consulted as a fallback
// when a trainer has no solo card. Mixing them into the same pool let a co-starring card (which
// can be pricier/rarer, e.g. a Tag Team GX) outrank and steal a trainer's own dedicated card
// (Red's "Red's Challenge" and Blue's "Blue's Tactics" were both getting replaced by the shared
// "Red & Blue" tag-team card this way before the split).
function comboIndexNames(cardName: string): string[] {
  const names: string[] = [];
  // "Professor's Research (Professor Magnolia)" — a shared card template reused across every
  // region, where the parenthetical is the actual identifying info (which professor), not a
  // disambiguating variant tag. soloIndexName's trailing-parenthetical strip treats it as noise
  // and collapses every one of these to generic "Professor's Research" -> "professor", so none
  // of them ever matched their specific professor's roster entry.
  const professorMatch = cardName.match(/^Professor['’]?s Research \((?:Professor\s+)?(.+)\)$/i);
  if (professorMatch) {
    const person = professorMatch[1].trim();
    names.push(person.toLowerCase(), `professor ${person}`.toLowerCase());
  }
  // "Boss's Orders (Ghetsis)" / "Boss's Orders (Giovanni)" — same shared-template shape as
  // Professor's Research above (identity is in the parenthetical, not the card name itself),
  // used for whichever team's leader/boss appears. Without this, every team leader's own
  // signature Supporter card collapsed to generic "boss" and never matched their roster entry.
  const bossMatch = cardName.match(/^Boss['’]s Orders \((.+)\)$/i);
  if (bossMatch) {
    names.push(bossMatch[1].trim().toLowerCase());
  }
  const noVariantTag = cardName.replace(/\s*\([^)]*\)\s*$/, "");
  if (/ & /.test(noVariantTag)) {
    names.push(...noVariantTag.split(" & ").map((p) => p.trim().toLowerCase()).filter(Boolean));
  }
  for (const org of ORG_POSSESSIVE_PREFIXES) {
    const match = noVariantTag.match(new RegExp(`^${org}['’]s\\s+(.+)$`, "i"));
    if (match) names.push(match[1].trim().toLowerCase());
  }
  return names;
}

// --- Pocket (TCGdex) fallback — used only when no paper-TCG card matches a trainer ---

const TCGDEX_BASE = "https://api.tcgdex.net/v2/en";

// Same rate-limit queue pattern as pocketapi.ts — with 300+ trainers now, every miss firing an
// unthrottled TCGdex request at once (150+ concurrent) is a likely cause of the request
// failures/rate-limiting seen in recent regens, on top of the fetchAllPages pagination bug.
function createRateLimit(maxConcurrent: number) {
  let active = 0;
  const queue: Array<() => void> = [];
  return <T>(fn: () => Promise<T>): Promise<T> =>
    new Promise((resolve, reject) => {
      const run = () => {
        active++;
        fn().then(resolve, reject).finally(() => {
          active--;
          if (queue.length > 0) queue.shift()!();
        });
      };
      if (active < maxConcurrent) run();
      else queue.push(run);
    });
}
const withTcgdexRateLimit = createRateLimit(20);
const withBulbapediaRateLimit = createRateLimit(4);

interface TcgdexCard {
  id: string;
  localId: string;
  name: string;
  image?: string;
  rarity?: string;
  category?: string;
  trainerType?: string;
}

const POCKET_STAR_SCORE: Record<string, number> = { "Three Star": 0, "Two Star": 1, "One Star": 2 };

function isPocketSetId(setId: string): boolean {
  return /^[AB]\d/i.test(setId);
}

// Throws once retries run out, so callers can tell "lookup failed" from "no such card".
async function fetchTcgdexJson<T>(url: string): Promise<T> {
  return withTcgdexRateLimit(async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        if (attempt > 0) await new Promise((r) => setTimeout(r, 500 * attempt));
        const res = await fetch(url, { next: { revalidate: 86400 } } as RequestInit);
        if (res.ok) return (await res.json()) as T;
      } catch { /* retry */ }
    }
    throw new Error(`TCGdex lookup failed: ${url}`);
  });
}

async function fetchPocketTrainerImage(searchNames: string[]): Promise<{ url: string | null; isFullArt: boolean }> {
  for (const name of searchNames) {
    const list = await fetchTcgdexJson<TcgdexCard[]>(`${TCGDEX_BASE}/cards?name=${encodeURIComponent(name)}`);
    const candidates = list.filter(
      (c) => c.name.toLowerCase() === name.toLowerCase() && isPocketSetId(c.id.split("-")[0] ?? "")
    );
    if (!candidates.length) continue;
    const details = await Promise.all(candidates.map((c) => fetchTcgdexJson<TcgdexCard>(`${TCGDEX_BASE}/cards/${c.id}`)));
    const supporterCards = details.filter(
      (d) => d.category === "Trainer" && d.trainerType === "Supporter" && !!d.image
    );
    if (!supporterCards.length) continue;
    const best = supporterCards.reduce((a, b) => {
      const ra = POCKET_STAR_SCORE[a.rarity ?? ""] ?? 99;
      const rb = POCKET_STAR_SCORE[b.rarity ?? ""] ?? 99;
      if (ra !== rb) return ra < rb ? a : b;
      return b.id > a.id ? b : a;
    });
    // Pocket has no bordered/plain print style — every card is a full-bleed illustration.
    return { url: `${best.image}/high.webp`, isFullArt: true };
  }
  return { url: null, isFullArt: false };
}

const BULBAPEDIA_API = "https://bulbapedia.bulbagarden.net/w/api.php";

// Last-resort art source for trainers with zero TCG/Pocket card of their own — mirrors the
// Pokédex's PokeAPI official-artwork fallback for Pokémon with no matching card. Bulbapedia isn't
// reachable from the sandbox this code is edited in, but is reachable from the CI runner that
// actually executes this at data-generation time (confirmed separately). "(game)" is Bulbapedia's
// usual disambiguator when a named trainer's plain name collides with another article (e.g. an
// anime character or move of the same name); "(Trainer class)" is the equivalent disambiguator
// Bulbapedia uses for generic trainer-class pages (e.g. "Skier (Trainer class)"), which is why
// generic classes need it tried too, not just named individuals. redirects=1 handles the common
// case where the plain title is itself a redirect to the disambiguated page.
//
// `complete` is false when any title's lookup failed (Bulbapedia blocks GitHub Actions, for one):
// the right page may have been missed, even if a later title did return something.
async function fetchBulbapediaArtwork(name: string, page?: string): Promise<{ url: string | null; complete: boolean }> {
  let complete = true;
  for (const title of page ? [page] : [name, `${name} (game)`, `${name} (Trainer class)`]) {
    try {
      const url = `${BULBAPEDIA_API}?action=query&titles=${encodeURIComponent(title)}&prop=pageimages&piprop=original&format=json&redirects=1`;
      const res = await withBulbapediaRateLimit(() => fetch(url));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (!json?.query?.pages) throw new Error("malformed body");
      const page = Object.values(json.query.pages)[0] as { missing?: unknown; original?: { source?: string } } | undefined;
      if (!page || page.missing !== undefined) continue;
      if (page.original?.source) return { url: page.original.source, complete };
    } catch {
      complete = false; // try next candidate title
    }
  }
  return { url: null, complete };
}

// Builds the Kanto trainer roster with portrait art pulled from pokemontcg.io Trainer cards
// where a name matches, falling back to Pocket (TCGdex) only when the paper TCG has nothing —
// the card catalogs are art lookup only, not the trainer list itself. Queries all
// supertype:Trainer cards, not just subtypes:Supporter, since the classic 1998-2003 WotC-era
// cards that best represent the original Gen 1 look predate the Supporter subtype and would
// otherwise be invisible to a Supporter-scoped search.
//
// `incomplete` holds the slugs whose art lookup hit a failure, so their pick can't be trusted.
export async function fetchTrainerEntries(): Promise<{ entries: TrainerEntry[]; incomplete: Set<string> }> {
  const { cards, complete: catalogComplete } = await fetchAllPages("supertype:Trainer");
  if (!catalogComplete) console.warn("Trainer card catalog is incomplete this run.");
  const incomplete = new Set<string>();
  const soloByName = new Map<string, PtcgCard[]>();
  const comboByName = new Map<string, PtcgCard[]>();
  for (const c of cards) {
    if (!c.images?.large) continue;
    const soloKey = soloIndexName(c.name);
    const soloList = soloByName.get(soloKey);
    if (soloList) soloList.push(c);
    else soloByName.set(soloKey, [c]);
    for (const comboKey of comboIndexNames(c.name)) {
      const comboList = comboByName.get(comboKey);
      if (comboList) comboList.push(c);
      else comboByName.set(comboKey, [c]);
    }
  }

  function pickFromGroup(group: PtcgCard[], special: boolean | undefined): { imageUrl: string; isFullArt: boolean } | null {
    let best: PtcgCard | null;
    let usedClassic = false;
    if (special) {
      // Named individuals get whatever card is most valuable, any era — their best modern
      // full-art illustrations are the point, not a vintage-accurate print.
      best = pickBestCard(group);
    } else {
      // Generic trainer classes prefer the original WotC-era print when one exists —
      // period-accurate for a Kanto dex — falling back to the full pool otherwise.
      const classicCards = group.filter((c) => CLASSIC_SET_RE.test(c.set.id));
      usedClassic = classicCards.length > 0;
      best = pickBestCard(usedClassic ? classicCards : group);
    }
    if (!best) return null;
    return {
      imageUrl: cardImageUrl(best),
      // Classic-era Trainer cards are always bordered — no full-art printing existed yet.
      isFullArt: usedClassic ? false : (TG_RE.test(best.number) || FULL_ART_RARITIES.has(best.rarity) || RAINBOW_ALLOWLIST.has(best.id)),
    };
  }

  const entries = await Promise.all(
    KANTO_ROSTER.map(async ({ name, searchNames, special, region, bulbapediaPage }, rosterIndex) => {
      let imageUrl: string | null = null;
      let isFullArt = false;
      const slug = toTrainerSlug(name);
      if (!catalogComplete) incomplete.add(slug);
      // Solo cards always win first — a co-starring tag-team card is only used if the trainer
      // has no dedicated card of their own at all.
      for (const map of [soloByName, comboByName]) {
        if (imageUrl) break;
        for (const candidate of searchNames) {
          const group = map.get(candidate.toLowerCase());
          if (!group) continue;
          const picked = pickFromGroup(group, special);
          if (picked) { imageUrl = picked.imageUrl; isFullArt = picked.isFullArt; break; }
        }
      }
      if (!imageUrl) {
        try {
          const pocket = await fetchPocketTrainerImage(searchNames);
          imageUrl = pocket.url;
          isFullArt = pocket.isFullArt;
        } catch {
          incomplete.add(slug);
        }
      }
      // Newer Pocket sets that TCGdex doesn't have yet.
      if (!imageUrl) {
        const db = await loadPocketDb();
        const card = db && await firstAvailableImage(pocketDbTrainerCards(db, searchNames));
        if (!card?.complete) incomplete.add(slug);
        if (card?.url) { imageUrl = card.url; isFullArt = true; }
      }
      let imageCredit: string | undefined;
      if (!imageUrl) {
        const sprite = trainerSprite(name);
        if (sprite) { imageUrl = sprite.url; imageCredit = sprite.artist; isFullArt = true; }
      }
      // Last, because Bulbapedia blocks other sites from showing most of its pictures.
      // Generic trainer classes (Youngster, Sailor, etc.) get a Bulbapedia lookup too — they
      // have their own "X (Trainer class)" pages with official art, same as named individuals.
      if (!imageUrl) {
        const artwork = await fetchBulbapediaArtwork(name, bulbapediaPage);
        imageUrl = artwork.url;
        if (!artwork.complete) incomplete.add(slug);
        // Character art, not a bordered TCG card — same full-bleed treatment as a full-art card.
        isFullArt = imageUrl !== null;
      }
      // Generic trainer classes (Youngster, Sailor, etc.) aren't region-specific — every region
      // has its own Youngsters and Sailors — so only named individuals get a real region tag,
      // defaulting to Kanto when not overridden (Johto entries set region explicitly).
      return {
        name,
        slug,
        region: region ?? (special ? "Kanto" : "Universal"),
        roles: special ? assignRolesFor(name) : ["Trainer Class"],
        imageUrl,
        isFullArt,
        ...(imageCredit ? { imageCredit } : {}),
        rosterIndex,
      };
    })
  );
  entries.sort((a, b) => {
    const regionDiff = regionRank(a.region) - regionRank(b.region);
    if (regionDiff !== 0) return regionDiff;
    const roleDiff = bestRoleRank(a.roles) - bestRoleRank(b.roles);
    if (roleDiff !== 0) return roleDiff;
    // KANTO_ROSTER's own entry order is already hand-curated to match game-encounter order
    // within each role group (e.g. Kanto Gym Leaders are listed Brock -> Misty -> ... -> Giovanni,
    // the actual gym sequence, not alphabetical) — use that instead of re-alphabetizing over it.
    return a.rosterIndex - b.rosterIndex;
  });
  return {
    entries: entries.map((entry) => {
      const { rosterIndex, ...rest } = entry;
      void rosterIndex;
      return rest;
    }),
    incomplete,
  };
}
