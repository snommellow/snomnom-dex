// How Pokémon, forms, moves, abilities and egg groups are written for people. Shared by the cards,
// the detail view and search so all three always agree.
import type { AltForm } from "./pokeapi";

const NAME_DISPLAY: Record<string, string> = {
  "nidoran-f": "Nidoran♀",
  "nidoran-m": "Nidoran♂",
  "mr-mime": "Mr. Mime",
  "ho-oh": "Ho-Oh",
  "farfetchd": "Farfetch'd",
  "deoxys-normal": "Deoxys",
  "wormadam-plant": "Wormadam",
  "giratina-altered": "Giratina",
  "shaymin-land": "Shaymin",
  "mime-jr": "Mime Jr.",
  "basculin-red-striped": "Basculin",
  "darmanitan-standard": "Darmanitan",
  "frillish-male": "Frillish",
  "jellicent-male": "Jellicent",
  "tornadus-incarnate": "Tornadus",
  "thundurus-incarnate": "Thundurus",
  "landorus-incarnate": "Landorus",
  "keldeo-ordinary": "Keldeo",
  "meloetta-aria": "Meloetta",
  "pyroar-male": "Pyroar",
  "flabebe": "Flabébé",
  "meowstic-male": "Meowstic",
  "aegislash-shield": "Aegislash",
  "pumpkaboo-average": "Pumpkaboo",
  "gourgeist-average": "Gourgeist",
  "zygarde-50": "Zygarde",
  "oricorio-baile": "Oricorio",
  "lycanroc-midday": "Lycanroc",
  "wishiwashi-solo": "Wishiwashi",
  "type-null": "Type: Null",
  "minior-red-meteor": "Minior",
  "mimikyu-disguised": "Mimikyu",
  "toxtricity-amped": "Toxtricity",
  "sirfetchd": "Sirfetch'd",
  "mr-rime": "Mr. Rime",
  "eiscue-ice": "Eiscue",
  "indeedee-male": "Indeedee",
  "morpeko-full-belly": "Morpeko",
  "urshifu-single-strike": "Urshifu",
  "basculegion-male": "Basculegion",
  "enamorus-incarnate": "Enamorus",
  "oinkologne-male": "Oinkologne",
  "maushold-family-of-four": "Maushold",
  "squawkabilly-green-plumage": "Squawkabilly",
  "palafin-zero": "Palafin",
  "tatsugiri-curly": "Tatsugiri",
  "dudunsparce-two-segment": "Dudunsparce",
  "porygon-z": "Porygon-Z",
  "jangmo-o": "Jangmo-o",
  "hakamo-o": "Hakamo-o",
  "kommo-o": "Kommo-o",
  "wo-chien": "Wo-Chien",
  "chien-pao": "Chien-Pao",
  "ting-lu": "Ting-Lu",
  "chi-yu": "Chi-Yu",
};

// Galar/Hisui/Paldea-exclusive evolutions (no non-regional base form exists in-game) have their
// region baked into the TCG card name, but showing it as part of the title truncates awkwardly
// on the fixed-width card — show it as a subtitle instead, matching every other regional-form
// label in this file.
const REGIONAL_ONLY_LABELS: Record<string, string> = {
  "obstagoon": "Galarian", "perrserker": "Galarian", "cursola": "Galarian",
  "sirfetchd": "Galarian", "mr-rime": "Galarian", "runerigus": "Galarian",
  "sneasler": "Hisuian", "overqwil": "Hisuian",
  "clodsire": "Paldean",
};

// Base entities with a same-named alt-form sibling (e.g. "Attack Forme Deoxys") that had no
// subtitle at all, making them visually indistinguishable from their own alt form in the grid.
const BASE_FORM_LABELS: Record<string, string> = {
  "meowstic-male": "Male",
  "basculin-red-striped": "Red-Striped",
  "aegislash-shield": "Shield Forme",
  "pumpkaboo-average": "Average Size",
  "gourgeist-average": "Average Size",
  "tornadus-incarnate": "Incarnate Forme",
  "thundurus-incarnate": "Incarnate Forme",
  "landorus-incarnate": "Incarnate Forme",
  "zygarde-50": "50% Forme",
  "hoopa": "Confined",
  "morpeko-full-belly": "Full Belly Mode",
  "indeedee-male": "Male",
  // Zacian/Zamazenta's base entity depicts the Crowned form per user request — see the swap in
  // scripts/generate-pokemon-data.ts.
  "zacian": "Crowned Sword",
  "zamazenta": "Crowned Shield",
  "oricorio-baile": "Baile Style",
  "lycanroc-midday": "Midday Form",
  "toxtricity-amped": "Amped Form",
  "urshifu-single-strike": "Single Strike Style",
  "ogerpon": "Teal Mask",
  "basculegion-male": "Hisuian Male",
  "deoxys-normal": "Normal Forme",
  "wormadam-plant": "Plant Cloak",
  "giratina-altered": "Altered Forme",
  "shaymin-land": "Land Forme",
  "darmanitan-standard": "Standard Mode",
  "keldeo-ordinary": "Ordinary Forme",
  "meloetta-aria": "Aria Forme",
  "wishiwashi-solo": "Solo Form",
  "mimikyu-disguised": "Disguised Form",
  "eiscue-ice": "Ice Face",
  "enamorus-incarnate": "Incarnate Forme",
  "oinkologne-male": "Male",
  "maushold-family-of-four": "Family of Four",
  "squawkabilly-green-plumage": "Green Plumage",
  "palafin-zero": "Zero Form",
  "tatsugiri-curly": "Curly Form",
  "dudunsparce-two-segment": "Two-Segment Form",
  "terapagos": "Normal Forme",
};

export function formatName(name: string): string {
  return NAME_DISPLAY[name]
    ?? name.split("-").map((w) => (w[0]?.toUpperCase() ?? "") + w.slice(1)).join(" ");
}

export function baseFormLabel(name: string): string | undefined {
  return BASE_FORM_LABELS[name] ?? REGIONAL_ONLY_LABELS[name];
}

// Moves, abilities and items whose official spelling can't be derived from the PokeAPI slug.
const TERM_DISPLAY: Record<string, string> = {
  "double-edge": "Double-Edge", "self-destruct": "Self-Destruct", "soft-boiled": "Soft-Boiled",
  "wake-up-slap": "Wake-Up Slap", "will-o-wisp": "Will-O-Wisp", "u-turn": "U-turn",
  "v-create": "V-create", "x-scissor": "X-Scissor", "lock-on": "Lock-On", "mud-slap": "Mud-Slap",
  "baby-doll-eyes": "Baby-Doll Eyes", "power-up-punch": "Power-Up Punch", "freeze-dry": "Freeze-Dry",
  "topsy-turvy": "Topsy-Turvy", "trick-or-treat": "Trick-or-Treat", "multi-attack": "Multi-Attack",
  "kings-shield": "King's Shield", "forests-curse": "Forest's Curse", "lands-wrath": "Land's Wrath",
  "natures-madness": "Nature's Madness", "soul-heart": "Soul-Heart", "rks-system": "RKS System",
  "dragons-maw": "Dragon's Maw", "minds-eye": "Mind's Eye", "well-baked-body": "Well-Baked Body",
  "kings-rock": "King's Rock", "up-grade": "Upgrade",
};
const SMALL_WORDS = new Set(["of", "to", "as"]);

export function formatTerm(slug: string): string {
  return TERM_DISPLAY[slug] ?? slug
    .split("-")
    .map((w, i) => (i > 0 && SMALL_WORDS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

// PokeAPI still uses the internal Gen 2 names for several egg groups.
const EGG_GROUP_DISPLAY: Record<string, string> = {
  ground: "Field", plant: "Grass", humanshape: "Human-Like", indeterminate: "Amorphous",
  "no-eggs": "No Eggs Discovered", water1: "Water 1", water2: "Water 2", water3: "Water 3",
};
export function formatEggGroup(slug: string): string {
  return EGG_GROUP_DISPLAY[slug] ?? formatTerm(slug);
}

const FORM_PREFIXES = ["Gigantamax ", "Alolan ", "Galarian ", "Hisuian ", "Paldean ", "Mega ", "Primal ", "Attack Forme ", "Defense Forme ", "Speed Forme ", "Sunny Forme ", "Rainy Forme ", "Snowy Forme ", "Blaze Breed ", "Aqua Breed ", "Sandy Cloak ", "Trash Cloak ", "Origin Forme ", "Sky Forme ", "Heat ", "Wash ", "Frost ", "Fan ", "Mow ", "White Plumage ", "White ", "Black ", "Therian Forme ", "Zen Mode ", "Resolute Forme ", "Pirouette Forme ", "Blue-Striped ", "White-Striped ", "Ash-", "10% Forme ", "Complete Forme ", "Blade Forme ", "Small ", "Large ", "Super ", "Dusk Mane ", "Dawn Wings ", "Ultra ", "Crowned Sword ", "Crowned Shield ", "Eternamax ", "Rapid Strike ", "Single Strike ", "Ice Rider ", "Shadow Rider ", "Bloodmoon ", "Wellspring Mask ", "Hearthflame Mask ", "Cornerstone Mask ", "Teal Mask ", "Female ", "Family of Three ", "Blue Plumage ", "Yellow Plumage ", "Droopy Form ", "Stretchy Form ", "Three-Segment Form ", "Hero Form ", "Roaming Form ", "Low Key Form ", "Amped ", "Low Key ", "Noice Face ", "Hangry Mode ", "Pom-Pom Style ", "Pa'u Style ", "Sensu Style ", "Midnight Form ", "Dusk Form ", "School Form ", "Busted Form ", "Terastal Forme ", "Stellar Forme "] as const;

export function extractAltFormParts(displayName: string, category: AltForm["category"]): { baseName: string; formLabel: string } {
  // Hoopa Unbound is a suffix form (base name first), unlike every other prefix-style forme.
  if (displayName === "Hoopa Unbound") return { baseName: "Hoopa", formLabel: "Unbound" };
  // Zacian/Zamazenta's Hero of Many Battles alt form (demoted from base per user request) is
  // also suffix-style.
  if (displayName === "Zacian Hero of Many Battles") return { baseName: "Zacian", formLabel: "Hero of Many Battles" };
  if (displayName === "Zamazenta Hero of Many Battles") return { baseName: "Zamazenta", formLabel: "Hero of Many Battles" };
  let baseName = displayName;
  // Keep stripping — some forms layer two prefixes (e.g. "Blaze Breed Paldean Tauros").
  let stripped = true;
  while (stripped) {
    stripped = false;
    for (const prefix of FORM_PREFIXES) {
      if (baseName.startsWith(prefix)) { baseName = baseName.slice(prefix.length); stripped = true; break; }
    }
  }
  if (category === "mega") baseName = baseName.replace(/ [XY]$/, "");

  let label = "";
  if (category === "mega") {
    label = displayName.endsWith(" X") ? "Mega X" : displayName.endsWith(" Y") ? "Mega Y" : "Mega";
  } else if (category === "gmax") {
    if (displayName.includes("Single Strike")) label = "Gigantamax Single Strike";
    else if (displayName.includes("Rapid Strike")) label = "Gigantamax Rapid Strike";
    else if (displayName.includes("Amped")) label = "Gigantamax Amped";
    else if (displayName.includes("Low Key")) label = "Gigantamax Low Key";
    else label = "Gigantamax";
  } else if (category === "regional") {
    if (displayName.startsWith("Alolan")) label = "Alolan";
    else if (displayName.startsWith("Galarian")) label = "Galarian";
    else if (displayName.startsWith("Hisuian")) label = "Hisuian";
    else if (displayName === "Paldean Tauros") label = "Combat Breed";
    else if (displayName.startsWith("Paldean")) label = "Paldean";
    else if (displayName.startsWith("Heat")) label = "Heat";
    else if (displayName.startsWith("Wash")) label = "Wash";
    else if (displayName.startsWith("Frost")) label = "Frost";
    else if (displayName.startsWith("Fan")) label = "Fan";
    else if (displayName.startsWith("Mow")) label = "Mow";
    else if (displayName.startsWith("Origin Forme")) label = "Origin Forme";
    else if (displayName.startsWith("White")) label = "White";
    else if (displayName.startsWith("Black")) label = "Black";
    else if (displayName.startsWith("Ash-")) label = "Battle Bond";
    else if (displayName.startsWith("Dusk Mane")) label = "Dusk Mane";
    else if (displayName.startsWith("Dawn Wings")) label = "Dawn Wings";
    else if (displayName.startsWith("Ultra")) label = "Ultra";
    else if (displayName.startsWith("Crowned Sword")) label = "Crowned Sword";
    else if (displayName.startsWith("Crowned Shield")) label = "Crowned Shield";
    else if (displayName.startsWith("Eternamax")) label = "Eternamax";
    else if (displayName.startsWith("Rapid Strike")) label = "Rapid Strike";
    else if (displayName.startsWith("Ice Rider")) label = "Ice Rider";
    else if (displayName.startsWith("Shadow Rider")) label = "Shadow Rider";
    else if (displayName.startsWith("Bloodmoon")) label = "Bloodmoon";
    else if (displayName.startsWith("Wellspring Mask")) label = "Wellspring Mask";
    else if (displayName.startsWith("Hearthflame Mask")) label = "Hearthflame Mask";
    else if (displayName.startsWith("Cornerstone Mask")) label = "Cornerstone Mask";
  } else if (category === "primal") {
    label = "Primal Reversion";
  } else if (category === "forme") {
    if (displayName.startsWith("Attack Forme")) label = "Attack Forme";
    else if (displayName.startsWith("Defense Forme")) label = "Defense Forme";
    else if (displayName.startsWith("Speed Forme")) label = "Speed Forme";
    else if (displayName.startsWith("Sunny Forme")) label = "Sunny Forme";
    else if (displayName.startsWith("Rainy Forme")) label = "Rainy Forme";
    else if (displayName.startsWith("Snowy Forme")) label = "Snowy Forme";
    else if (displayName.startsWith("Blaze Breed")) label = "Blaze Breed";
    else if (displayName.startsWith("Aqua Breed")) label = "Aqua Breed";
    else if (displayName.startsWith("Sandy Cloak")) label = "Sandy Cloak";
    else if (displayName.startsWith("Trash Cloak")) label = "Trash Cloak";
    else if (displayName.startsWith("Sky Forme")) label = "Sky Forme";
    else if (displayName.startsWith("Therian Forme")) label = "Therian Forme";
    else if (displayName.startsWith("Zen Mode Galarian")) label = "Zen Mode Galarian";
    else if (displayName.startsWith("Zen Mode")) label = "Zen Mode";
    else if (displayName.startsWith("Resolute Forme")) label = "Resolute Forme";
    else if (displayName.startsWith("Pirouette Forme")) label = "Pirouette Forme";
    else if (displayName.startsWith("Blue-Striped")) label = "Blue-Striped";
    else if (displayName.startsWith("White-Striped")) label = "White-Striped";
    else if (displayName.startsWith("10% Forme")) label = "10% Forme";
    else if (displayName.startsWith("Complete Forme")) label = "Complete Forme";
    else if (displayName.startsWith("Blade Forme")) label = "Blade Forme";
    else if (displayName.startsWith("Small")) label = "Small";
    else if (displayName.startsWith("Large")) label = "Large";
    else if (displayName.startsWith("Super")) label = "Super";
    else if (displayName.startsWith("Female")) label = "Female";
    else if (displayName.startsWith("Family of Three")) label = "Family of Three";
    else if (displayName.startsWith("Blue Plumage")) label = "Blue Plumage";
    else if (displayName.startsWith("Yellow Plumage")) label = "Yellow Plumage";
    else if (displayName.startsWith("White Plumage")) label = "White Plumage";
    else if (displayName.startsWith("Droopy Form")) label = "Droopy Form";
    else if (displayName.startsWith("Stretchy Form")) label = "Stretchy Form";
    else if (displayName.startsWith("Three-Segment Form")) label = "Three-Segment Form";
    else if (displayName.startsWith("Hero Form")) label = "Hero Form";
    else if (displayName.startsWith("Roaming Form")) label = "Roaming Form";
    else if (displayName.startsWith("Low Key Form")) label = "Low Key Form";
    else if (displayName.startsWith("Noice Face")) label = "Noice Face";
    else if (displayName.startsWith("Hangry Mode")) label = "Hangry Mode";
    else if (displayName.startsWith("Pom-Pom Style")) label = "Pom-Pom Style";
    else if (displayName.startsWith("Pa'u Style")) label = "Pa'u Style";
    else if (displayName.startsWith("Sensu Style")) label = "Sensu Style";
    else if (displayName.startsWith("Midnight Form")) label = "Midnight Form";
    else if (displayName.startsWith("Dusk Form")) label = "Dusk Form";
    else if (displayName.startsWith("School Form")) label = "School Form";
    else if (displayName.startsWith("Busted Form")) label = "Busted Form";
    else if (displayName.startsWith("Terastal Forme")) label = "Terastal Forme";
    else if (displayName.startsWith("Stellar Forme")) label = "Stellar Forme";
  }
  return { baseName, formLabel: label };
}

// For comparing names across card sources: no accents, case or punctuation.
export const normalizeCardName = (name: string): string =>
  name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
