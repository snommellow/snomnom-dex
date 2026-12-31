import { recordLookupFailure } from "./lookupFailures";
import { formatName, formatTerm } from "./pokemonNames";
import { LANDS, LAND_FIRST, landOf } from "./lands";

const BASE_URL = "https://pokeapi.co/api/v2";

// Fetches and parses with retries. `parse` should throw on a malformed body (pokeapi.co sometimes
// returns 200 with a truncated one). Records failureKey and returns null after the last attempt.
async function fetchWithRetry<T>(url: string, failureKey: string, parse: (data: any) => T): Promise<T | null> { // eslint-disable-line @typescript-eslint/no-explicit-any
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      if (attempt > 0) await new Promise(r => setTimeout(r, 500 * attempt));
      const res = await fetch(url, { next: { revalidate: 86400 } });
      if (!res.ok) continue;
      return parse(await res.json());
    } catch { /* retry */ }
  }
  recordLookupFailure(failureKey);
  return null;
}

export interface PokemonType {
  slot: number;
  type: { name: string; url: string };
}

export interface PokemonSprites {
  front_default: string | null;
  other: {
    "official-artwork": { front_default: string | null };
  };
}

export interface Pokemon {
  id: number;
  name: string;
  types: PokemonType[];
  sprites: PokemonSprites;
  height: number;
  weight: number;
  stats: { base_stat: number; stat: { name: string } }[];
  abilities: { ability: { name: string }; is_hidden: boolean }[];
  moves: {
    move: { name: string };
    version_group_details: { level_learned_at: number; move_learn_method: { name: string }; version_group: { name: string; url: string } }[];
  }[];
}

export interface PokemonListItem {
  name: string;
  url: string;
}

export type FormCategory = "mega" | "regional" | "gmax" | "primal" | "forme" | "other";

// FormCategory (above) drives card-search STRATEGY, not display grouping — "regional" is reused
// as a catch-all for any alt form that's auto-searchable by its own full display name (Kyurem's
// colors, Calyrex's Riders, Necrozma's fusions, Rotom's appliances, Zacian/Zamazenta's Crowned
// forms, Ogerpon's masks, Ash-Greninja, etc.), regardless of whether it's a real-world region.
// DisplayCategory is the correct, separate classification for UI filtering/grouping purposes.
export type DisplayCategory = "regional" | "mega" | "gmax" | "forme" | "other";
export function deriveDisplayCategory(category: FormCategory, displayName: string): DisplayCategory {
  if (category === "mega" || category === "primal") return "mega";
  if (category === "gmax") return "gmax";
  if (category === "forme") return "forme";
  if (category === "regional") {
    if (LAND_FIRST.test(displayName)) return "regional";
    // Origin Forme (Dialga/Palkia/Giratina) groups with Mega/Primal per user request; every
    // other "regional"-tagged form here is really just a same-species forme with no distinct
    // real-world region (Kyurem colors, Calyrex Riders, Crowned Zacian/Zamazenta, etc.).
    if (displayName.startsWith("Origin Forme ")) return "mega";
    return "forme";
  }
  return "other";
}

// Everything the detail view shows that differs between a Pokémon and its alternate forms.
export interface PokemonDetails {
  heightM?: number;
  // Missing when the games list the weight as unknown (every Gigantamax form).
  weightKg?: number;
  abilities?: { name: string; isHidden: boolean; effect: string | null }[];
  stats?: { name: string; value: number }[];
  levelUpMoves?: { name: string; level: number }[];
  // The game levelUpMoves was taken from, as a PokeAPI version group ("scarlet-violet").
  movesGame?: string;
}

export interface AltForm extends PokemonDetails {
  slug: string;
  displayName: string;
  types: string[];
  artworkUrl: string | null;
  category: FormCategory;
  // UI filter/display bucket — see DisplayCategory for why this differs from `category`.
  displayCategory: DisplayCategory;
  tcgUrl: string | null;
  regularCardUrl?: string | null;
  // Only where it isn't the same as the standard form's. See PokemonSummary.home.
  home?: string;
  formSpriteUrl?: string | null;
  homeSpriteUrl: string | null;
  // Metres and kilograms, on the shelf page only and where they aren't the standard form's. Nobody
  // knows what a Gigantamax one weighs: null.
  size?: [number, number | null];
  // Priority-tier rank of tcgUrl (lower = better), using the same tier order as the base
  // Pokémon's own card. Undefined when tcgUrl is null or came from a manual/random pick not
  // ranked against the shared tiers. Lets the alt-forms filter show this card on the base
  // entity when its category is hidden but its card outranks the base's own card.
  cardRank?: number;
}

export async function fetchPokemonList(
  limit = 151,
  offset = 0
): Promise<PokemonListItem[]> {
  const list = await fetchWithRetry(`${BASE_URL}/pokemon?limit=${limit}&offset=${offset}`, "list", (data) => {
    if (!data.results?.length) throw new Error("empty list");
    return data.results as PokemonListItem[];
  });
  return list ?? [];
}

// Retries, like fetchAllPages/imageExists in lib/tcgapi.ts — firing 1025+ concurrent requests
// at once (see fetchFirst151 below) was silently dropping a handful of Pokémon under load with
// no retry, since a single transient failure here just returns null and gets filtered out with
// no trace (confirmed as the root cause of dex 1022-1025 going missing despite the PokeAPI list
// and individual fetches both working fine in isolation).
export async function fetchPokemon(
  nameOrId: string | number
): Promise<Pokemon | null> {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      if (attempt > 0) await new Promise(r => setTimeout(r, 500 * attempt));
      const res = await fetch(`${BASE_URL}/pokemon/${nameOrId}`, {
        next: { revalidate: 86400 },
      });
      if (!res.ok) continue;
      const data = await res.json();
      // pokeapi.co occasionally returns 200 with a truncated/malformed body under load — treat
      // that as a failed attempt too instead of handing a half-built Pokemon to the caller.
      if (!data?.types?.length || !data.stats?.length || !data.abilities || !data.moves || !data.sprites?.other) continue;
      return data;
    } catch { /* retry */ }
  }
  process.stderr.write(`[fetchPokemon] giving up on "${nameOrId}" after 4 attempts\n`);
  return null;
}

// Bounds concurrency so 1000+ Pokémon don't all hit pokeapi.co at once — reduces the rate of
// transient failures fetchPokemon's retries above have to absorb in the first place.
export async function mapWithConcurrency<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  }
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

// Everyone there is. The list of Pokémon goes on with their forms, so the species say where to stop.
export async function countSpecies(): Promise<number> {
  const count = await fetchWithRetry(`${BASE_URL}/pokemon-species?limit=1`, "species", (data) => {
    if (!(data.count >= 1025)) throw new Error(`only ${data.count} species`);
    return data.count as number;
  });
  return count ?? 1025;
}

export async function fetchFirst151(): Promise<Pokemon[]> {
  const list = await fetchPokemonList(await countSpecies());
  // The list's own URL is keyed by dex number. The by-name URL can keep serving a junk 200
  // (seen with /pokemon/seadra while /pokemon/117 was fine), so it's only the fallback.
  const results = await mapWithConcurrency(list, 20, async (p) => {
    const id = p.url.split("/").filter(Boolean).pop() ?? p.name;
    return await fetchPokemon(id) ?? await fetchPokemon(p.name);
  });
  return results.filter((p): p is Pokemon => p !== null);
}

// Pull out just what the UI needs so client bundles stay lean
export interface PokemonSummary extends PokemonDetails {
  id: number;
  name: string;
  types: string[];
  spriteUrl: string | null;
  artworkUrl: string | null;
  genus: string | null;
  // Ordered candidates for card background: TCG image → Pocket → official art
  bgCandidates: string[];
  // Regular TCG card used as artwork-only fallback (cropped to art area in UI)
  regularCardUrl?: string;
  altForms: AltForm[];
  // Where it lives, for a cover without a card (homeOf in lib/places.ts). Only in the grid.
  home?: string;
  // Evolution family grouping for the "family view" sort. familyId is the lowest dex number
  // among all members of this Pokémon's evolution chain (used to position the family group
  // relative to others); familyOrder is this Pokémon's index within the chain's evolution
  // order (baby → basic → stage 1 → stage 2), used to order members within the group.
  familyId: number;
  familyOrder: number;
  // Priority-tier rank of this entity's own card (see AltForm.cardRank for the full explanation).
  cardRank?: number;
  // Detail-view fields (Pokédex entry description, physical stats, abilities, base stats).
  // Optional because alt forms only have the ones that are known for that form.
  flavorText?: string | null;
  eggGroups?: string[];
  evolutionSteps?: EvolutionStep[];
}

// Older games' text is full of line-wrapping soft hyphens ("scav\u00ad enges") and all-caps POKéMON.
export function cleanFlavorText(text: string): string {
  return text
    .replace(/\u00ad\s*/g, "")
    .replace(/\s+/g, " ")
    .replace(/POK[éÉ]MON/g, "Pokémon")
    .replace(/POK[éÉ]/g, "Poké")
    .replace(/MAWHILE/g, "MAWILE") // PokeAPI typo
    // Other all-caps names ("SHELLDER"); short ones like DNA, UFO and KO are real acronyms.
    .replace(/\b[A-Z]{4,}s?\b/g, (w) => w[0] + w.slice(1).toLowerCase())
    .trim();
}

// Single species fetch: returns genus + non-default form slots + evolution chain URL
export async function fetchSpeciesData(id: number): Promise<{
  genus: string | null;
  altFormSlots: Array<{ name: string; url: string }>;
  evolutionChainUrl: string | null;
  flavorText: string | null;
  eggGroups: string[];
}> {
  const species = await fetchWithRetry(`${BASE_URL}/pokemon-species/${id}`, `species:${id}`, (data) => {
    const entry = (data.genera as { genus: string; language: { name: string } }[])
      .find((g) => g.language.name === "en");
    const alts = (data.varieties as Array<{ is_default: boolean; pokemon: { name: string; url: string } }>)
      .filter(v => !v.is_default)
      .map(v => v.pokemon);
    const eggGroups = (data.egg_groups as { name: string }[] ?? []).map((g) => g.name);
    const flavorEntry = (data.flavor_text_entries as { flavor_text: string; language: { name: string } }[])
      .find((f) => f.language.name === "en");
    const flavorText = flavorEntry ? cleanFlavorText(flavorEntry.flavor_text) : null;
    return {
      genus: entry?.genus ?? null,
      altFormSlots: alts,
      evolutionChainUrl: (data.evolution_chain as { url: string } | null)?.url ?? null,
      flavorText,
      eggGroups,
    };
  });
  return species ?? { genus: null, altFormSlots: [], evolutionChainUrl: null, flavorText: null, eggGroups: [] };
}

type Named = { name: string } | null;
export interface EvolutionDetail {
  is_default?: boolean;
  trigger: Named;
  min_level?: number | null;
  item?: Named;
  held_item?: Named;
  known_move?: Named;
  known_move_type?: Named;
  used_move?: Named;
  min_move_count?: number | null;
  location?: Named;
  min_happiness?: number | null;
  min_affection?: number | null;
  min_beauty?: number | null;
  min_steps?: number | null;
  time_of_day?: string;
  gender?: number | null;
  relative_physical_stats?: number | null;
  party_species?: Named;
  party_type?: Named;
  trade_species?: Named;
  needs_overworld_rain?: boolean;
  turn_upside_down?: boolean;
  region?: Named;
  required_pokemon_form?: Named;
  evolved_pokemon_form?: Named;
}

interface EvolutionNode {
  species: { name: string; url: string };
  evolves_to: EvolutionNode[];
  evolution_details: EvolutionDetail[];
}

function extractChainIds(node: EvolutionNode): number[] {
  const parts = node.species.url.split("/").filter(Boolean);
  const id = parseInt(parts[parts.length - 1] ?? "0");
  return [id, ...node.evolves_to.flatMap(extractChainIds)];
}

// Fetch all dex IDs in an evolution chain (including branching, e.g. Eevee)
export async function fetchEvolutionChainIds(url: string): Promise<number[]> {
  return await fetchWithRetry(url, `chain:${url}`, (data) => extractChainIds(data.chain as EvolutionNode)) ?? [];
}

export interface EvolutionStep {
  id: number;
  name: string;
  // Who it evolves from; null for the first stage.
  fromId: number | null;
  // How, in words ("Level up with high friendship"); null for the first stage.
  method: string | null;
}

const WHITE_STRIPED = /-white-striped$/;
// Triggers whose PokeAPI slug doesn't explain itself.
const TRIGGER_TEXT: Record<string, string> = {
  "three-critical-hits": "Land three critical hits in one battle",
  shed: "Evolve Nincada at level 20 with an empty party slot and a spare Poké Ball",
  spin: "Spin around while it holds a Sweet",
  "tower-of-darkness": "Train at the Tower of Darkness",
  "tower-of-waters": "Train at the Tower of Waters",
  "three-defeated-bisharp": "Defeat three Bisharp that hold a Leader's Crest",
  "gimmighoul-coins": "Level up with 999 Gimmighoul Coins",
  "meltan-candies": "Use 400 Meltan Candy in Pokémon GO",
};

function describeEvolutionDetail(d: EvolutionDetail): string {
  const trigger = d.trigger?.name ?? "";
  let text: string;
  if (trigger === "level-up") text = d.min_level ? `Level ${d.min_level}` : "Level up";
  else if (trigger === "in-battle-level-up") text = `Level ${d.min_level ?? 25} during a battle`;
  else if (trigger === "use-item" && d.item) text = `Use ${formatTerm(d.item.name)}`;
  else if (trigger === "trade") text = "Trade";
  else if (d.used_move) text = `Use ${formatTerm(d.used_move.name)} ${d.min_move_count ?? 20} times`;
  else if (trigger === "recoil-damage") text = "Lose 294 HP to recoil without fainting";
  else if (trigger === "take-damage") text = "Take 49 or more damage, then visit the stone arch in Dusty Bowl";
  else text = TRIGGER_TEXT[trigger] ?? formatTerm(trigger);

  if (d.held_item && trigger !== "spin") text += ` holding ${formatTerm(d.held_item.name)}`;
  if (d.trade_species) text += ` for ${formatName(d.trade_species.name)}`;
  if (d.known_move) text += ` knowing ${formatTerm(d.known_move.name)}`;
  if (d.known_move_type) text += ` knowing a ${formatTerm(d.known_move_type.name)}-type move`;
  if (d.min_happiness || d.min_affection) text += `${d.known_move_type ? "," : ""} with high friendship`;
  if (d.min_beauty) text += " with high Beauty";
  if (d.min_steps) text += ` after walking ${d.min_steps.toLocaleString("en-US")} steps together`;
  if (d.party_species) text += ` with ${formatName(d.party_species.name)} in the party`;
  if (d.party_type) text += ` with a ${formatTerm(d.party_type.name)}-type Pokémon in the party`;
  if (d.relative_physical_stats === 1) text += " with Attack higher than Defense";
  if (d.relative_physical_stats === -1) text += " with Defense higher than Attack";
  if (d.relative_physical_stats === 0) text += " with Attack equal to Defense";
  if (d.location && trigger !== "take-damage") text += ` at ${formatTerm(d.location.name)}`;
  if (d.needs_overworld_rain) text += " while it's raining";
  if (d.turn_upside_down) text += " with the console upside down";
  // Alcremie's time of day only picks its flavor, not whether it evolves.
  if (trigger === "spin") return text;
  if (d.time_of_day === "day") text += " during the day";
  else if (d.time_of_day === "night") text += " at night";
  else if (d.time_of_day === "dusk") text += " at dusk";
  else if (d.time_of_day === "full-moon") text += " under a full moon";
  if (d.gender) text += d.gender === 1 ? " (female)" : " (male)";
  return text;
}

// PokeAPI lists one entry per game and per form. Keeps the current method (is_default), and
// leaves out regional forms' own methods unless that's the only way to get this Pokémon.
export function describeEvolution(details: EvolutionDetail[]): string | null {
  const regionalForm = (d: EvolutionDetail) =>
    [d.required_pokemon_form?.name, d.evolved_pokemon_form?.name].find((n) => n && (landOf(n) || WHITE_STRIPED.test(n)));
  const isRegional = (d: EvolutionDetail) => !!d.region || !!regionalForm(d);
  const current = details.some((d) => d.is_default) ? details.filter((d) => d.is_default) : details;
  const standard = current.filter((d) => !isRegional(d));
  const texts = (standard.length ? standard : current).map((d) => {
    const text = describeEvolutionDetail(d);
    const form = d.required_pokemon_form?.name, land = landOf(form);
    if (!form) return text;
    return `${text} (${land ? LANDS[land][0] : "White-Striped"} form only)`;
  });
  // "Level 25 (male), or Level 25 (female)" just means either gender works.
  const either = texts.map((t) => {
    const other = t.includes("(male)") ? t.replace("(male)", "(female)") : t.replace("(female)", "(male)");
    return other !== t && texts.includes(other) ? t.replace(/ \((fe)?male\)/, "") : t;
  });
  return [...new Set(either)].join(", or ") || null;
}

// Flattened evolution steps, depth first; fromId says which earlier step each one evolves from.
function extractChainDetails(node: EvolutionNode, fromId: number | null = null): EvolutionStep[] {
  const id = Number(node.species.url.split("/").filter(Boolean).pop() ?? 0);
  return [
    { id, name: node.species.name, fromId, method: fromId === null ? null : describeEvolution(node.evolution_details) ?? "Linked by breeding, not evolution" },
    ...node.evolves_to.flatMap((child) => extractChainDetails(child, id)),
  ];
}

// Fetch the evolution chain with per-step trigger/level/item detail (for the Evolution tab).
export async function fetchEvolutionChainDetails(url: string): Promise<EvolutionStep[]> {
  return await fetchWithRetry(url, `chain:${url}`, (data) => extractChainDetails(data.chain as EvolutionNode)) ?? [];
}

// Keep for any callers that only need the genus string
export async function fetchGenus(id: number): Promise<string | null> {
  const { genus } = await fetchSpeciesData(id);
  return genus;
}

const FORM_BASE_NAME_OVERRIDES: Record<string, string> = {
  "farfetchd": "Farfetch'd",
  "mr-mime":   "Mr. Mime",
  "ho-oh":     "Ho-Oh",
};

// PokeAPI's default list entry for these species isn't the plain species name (e.g. Deoxys'
// default variety is "deoxys-normal", not "deoxys"), so form-slug prefix stripping below
// would otherwise never match its own sibling forms ("deoxys-attack" doesn't start with
// "deoxys-normal-").
const BASE_SLUG_OVERRIDES: Record<string, string> = {
  "deoxys-normal": "deoxys",
  "wormadam-plant": "wormadam",
  "giratina-altered": "giratina",
  "shaymin-land": "shaymin",
  "basculin-red-striped": "basculin",
  "darmanitan-standard": "darmanitan",
  "frillish-male": "frillish",
  "jellicent-male": "jellicent",
  "tornadus-incarnate": "tornadus",
  "thundurus-incarnate": "thundurus",
  "landorus-incarnate": "landorus",
  "keldeo-ordinary": "keldeo",
  "meloetta-aria": "meloetta",
  "pyroar-male": "pyroar",
  "meowstic-male": "meowstic",
  "aegislash-shield": "aegislash",
  "pumpkaboo-average": "pumpkaboo",
  "gourgeist-average": "gourgeist",
  "zygarde-50": "zygarde",
  "oricorio-baile": "oricorio",
  "lycanroc-midday": "lycanroc",
  "minior-red-meteor": "minior",
  "mimikyu-disguised": "mimikyu",
  "toxtricity-amped": "toxtricity",
  "indeedee-male": "indeedee",
  "morpeko-full-belly": "morpeko",
  "urshifu-single-strike": "urshifu",
  "basculegion-male": "basculegion",
  "enamorus-incarnate": "enamorus",
  "oinkologne-male": "oinkologne",
  "maushold-family-of-four": "maushold",
  "squawkabilly-green-plumage": "squawkabilly",
  "palafin-zero": "palafin",
  "tatsugiri-curly": "tatsugiri",
  "dudunsparce-two-segment": "dudunsparce",
  "wishiwashi-solo": "wishiwashi",
  "eiscue-ice": "eiscue",
};

function parseFormSlug(slug: string, rawBaseName: string): { displayName: string; category: FormCategory } {
  const baseName = BASE_SLUG_OVERRIDES[rawBaseName] ?? rawBaseName;
  const suffix = slug.startsWith(baseName + "-") ? slug.slice(baseName.length + 1) : slug;
  const cap = (s: string) => s.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  const base = FORM_BASE_NAME_OVERRIDES[baseName] ?? cap(baseName);

  if (suffix === "mega" || suffix === "male-mega") return { displayName: `Mega ${base}`,    category: "mega" };
  if (suffix === "mega-x") return { displayName: `Mega ${base} X`,  category: "mega" };
  if (suffix === "mega-y") return { displayName: `Mega ${base} Y`,  category: "mega" };
  if (LANDS[suffix]) return { displayName: `${LANDS[suffix][0]} ${base}`, category: "regional" };
  if (suffix === "gmax")   return { displayName: `Gigantamax ${base}`, category: "gmax" };
  if (suffix === "primal") return { displayName: `Primal ${base}`, category: "primal" };
  if (suffix === "attack")  return { displayName: `Attack Forme ${base}`,  category: "forme" };
  if (suffix === "defense") return { displayName: `Defense Forme ${base}`, category: "forme" };
  if (suffix === "speed")   return { displayName: `Speed Forme ${base}`,   category: "forme" };
  if (suffix === "sunny")   return { displayName: `Sunny Forme ${base}`,  category: "forme" };
  if (suffix === "rainy")   return { displayName: `Rainy Forme ${base}`,  category: "forme" };
  if (suffix === "snowy")   return { displayName: `Snowy Forme ${base}`,  category: "forme" };
  // Paldean Tauros' three breeds: Combat is the plain "Paldean Tauros" (auto-resolves via the
  // generic regional search below); Blaze/Aqua share that same card name in the TCG with no
  // distinguishing text, so they're hardcoded like Deoxys'/Castform's forme-only variants.
  if (suffix === "paldea-combat-breed") return { displayName: `Paldean ${base}`, category: "regional" };
  if (suffix === "paldea-blaze-breed")  return { displayName: `Blaze Breed Paldean ${base}`, category: "forme" };
  if (suffix === "paldea-aqua-breed")   return { displayName: `Aqua Breed Paldean ${base}`,  category: "forme" };
  if (suffix === "sandy") return { displayName: `Sandy Cloak ${base}`, category: "forme" };
  if (suffix === "trash") return { displayName: `Trash Cloak ${base}`, category: "forme" };
  // Dialga/Palkia/Giratina's Origin Formes are literally named "Origin Forme Dialga VSTAR"/
  // etc in the TCG (unlike Shaymin's Sky Forme, which shares its card name with Land Forme) —
  // auto-searchable, so reuse "regional"'s full-displayName search instead of "forme".
  if (suffix === "origin") return { displayName: `Origin Forme ${base}`, category: "regional" };
  if (suffix === "sky") return { displayName: `Sky Forme ${base}`, category: "forme" };
  // Rotom's appliance formes are literally named "Heat Rotom"/"Wash Rotom"/etc in the TCG, so
  // (unlike Deoxys/Castform) they're auto-searchable — reuse "regional"'s prefix+base search
  // behavior instead of hardcoding, even though it's not a real-world region.
  if (suffix === "heat")  return { displayName: `Heat ${base}`,  category: "regional" };
  if (suffix === "wash")  return { displayName: `Wash ${base}`,  category: "regional" };
  if (suffix === "frost") return { displayName: `Frost ${base}`, category: "regional" };
  if (suffix === "fan")   return { displayName: `Fan ${base}`,   category: "regional" };
  if (suffix === "mow")   return { displayName: `Mow ${base}`,   category: "regional" };
  // Kyurem's fusion formes are literally named "White Kyurem"/"Black Kyurem" in the TCG
  // (no "Forme" text), so auto-searchable like Rotom's appliance formes above.
  if (suffix === "white") return { displayName: `White ${base}`, category: "regional" };
  if (suffix === "black") return { displayName: `Black ${base}`, category: "regional" };
  // Tornadus/Thundurus/Landorus' Therian Formes, Darmanitan's Zen Mode, Keldeo's Resolute Forme,
  // Meloetta's Pirouette Forme, and Basculin's Blue-Striped form aren't distinguished by card
  // name in the TCG (same printing serves both formes), so treat as "forme" like Deoxys/Castform
  // — auto-search can't tell them apart, so they need per-form hardcoding to differ from base.
  if (suffix === "therian")    return { displayName: `Therian Forme ${base}`, category: "forme" };
  if (suffix === "zen")        return { displayName: `Zen Mode ${base}`, category: "forme" };
  if (suffix === "galar-zen")  return { displayName: `Zen Mode Galarian ${base}`, category: "forme" };
  // Darmanitan's plain Galarian variety slug carries a "-standard" suffix (unlike other
  // regional forms), so the generic "galar" branch above never matches it — same root cause as
  // the "-zen"/"-galar-zen" cases.
  if (suffix === "galar-standard") return { displayName: `Galarian ${base}`, category: "regional" };
  if (suffix === "resolute")   return { displayName: `Resolute Forme ${base}`, category: "forme" };
  if (suffix === "pirouette")  return { displayName: `Pirouette Forme ${base}`, category: "forme" };
  if (suffix === "blue-striped") return { displayName: `Blue-Striped ${base}`, category: "forme" };
  if (suffix === "white-striped") return { displayName: `White-Striped ${base}`, category: "forme" };
  // Ash-Greninja (Battle Bond power-up transformation) is literally named "Ash-Greninja" in the
  // TCG (hyphenated, no space), so auto-searchable like Rotom's appliance formes.
  if (suffix === "ash") return { displayName: `Ash-${base}`, category: "regional" };
  // Hoopa Unbound, Zygarde's 10%/Complete Formes, and Aegislash's Blade Forme all share their
  // base form's plain card name in the TCG (confirmed via search — no "Hoopa Unbound"/"Blade
  // Forme Aegislash" card exists), so treated as "forme" like Deoxys/Castform.
  if (suffix === "unbound")  return { displayName: `Hoopa Unbound`, category: "forme" };
  if (suffix === "10")       return { displayName: `10% Forme ${base}`, category: "forme" };
  if (suffix === "complete") return { displayName: `Complete Forme ${base}`, category: "forme" };
  if (suffix === "blade")    return { displayName: `Blade Forme ${base}`, category: "forme" };
  // Pumpkaboo/Gourgeist size variants: no TCG printing distinguishes sizes by name, AND no
  // full-art printing exists for any size yet (confirmed via search — every card is a plain
  // Common), so these get a randomized pick among the shared candidate pool instead of a price
  // ranking — see randomFormePick in generate-pokemon-data.ts. Revisit if an IR/SIR appears.
  if (suffix === "small") return { displayName: `Small ${base}`, category: "forme" };
  if (suffix === "large") return { displayName: `Large ${base}`,  category: "forme" };
  if (suffix === "super") return { displayName: `Super ${base}`,  category: "forme" };
  // Necrozma/Zacian/Zamazenta/Eternatus/Calyrex/Urshifu/Ogerpon's alt formes are all literally
  // named that way in the TCG (e.g. "Dusk Mane Necrozma", "Crowned Sword Zacian", "Ice Rider
  // Calyrex", "Rapid Strike Urshifu", "Wellspring Mask Ogerpon"), so auto-searchable.
  if (suffix === "dusk" && base !== "Lycanroc") return { displayName: `Dusk Mane ${base}`, category: "regional" };
  if (suffix === "dawn")   return { displayName: `Dawn Wings ${base}`, category: "regional" };
  if (suffix === "ultra")  return { displayName: `Ultra ${base}`, category: "regional" };
  if (suffix === "crowned") return { displayName: `Crowned ${base === "Zacian" ? "Sword" : "Shield"} ${base}`, category: "regional" };
  if (suffix === "eternamax") return { displayName: `Eternamax ${base}`, category: "regional" };
  if (suffix === "rapid-strike") return { displayName: `Rapid Strike ${base}`, category: "regional" };
  if (suffix === "ice")    return { displayName: `Ice Rider ${base}`, category: "regional" };
  if (suffix === "shadow") return { displayName: `Shadow Rider ${base}`, category: "regional" };
  if (suffix === "bloodmoon") return { displayName: `Bloodmoon ${base}`, category: "regional" };
  if (suffix === "wellspring-mask")  return { displayName: `Wellspring Mask ${base}`, category: "regional" };
  if (suffix === "hearthflame-mask") return { displayName: `Hearthflame Mask ${base}`, category: "regional" };
  if (suffix === "cornerstone-mask") return { displayName: `Cornerstone Mask ${base}`, category: "regional" };
  // Gigantamax Urshifu/Toxtricity have two distinct Gigantamax forms (one per base variant),
  // unlike every other Gigantamax species which only has one — so these need their own suffix
  // branches rather than the generic "gmax" one, to keep both distinct.
  if (suffix === "single-strike-gmax") return { displayName: `Gigantamax Single Strike ${base}`, category: "gmax" };
  if (suffix === "rapid-strike-gmax")  return { displayName: `Gigantamax Rapid Strike ${base}`, category: "gmax" };
  if (suffix === "amped-gmax")  return { displayName: `Gigantamax Amped ${base}`, category: "gmax" };
  if (suffix === "low-key-gmax") return { displayName: `Gigantamax Low Key ${base}`, category: "gmax" };
  // These cosmetic/gender/color variants aren't distinguished by card name in the TCG (every
  // printing shares the base form's card name), so treated as "forme" like Deoxys/Castform.
  if (suffix === "female")        return { displayName: `Female ${base}`, category: "forme" };
  if (suffix === "family-of-three") return { displayName: `Family of Three ${base}`, category: "forme" };
  if (suffix === "blue-plumage")   return { displayName: `Blue Plumage ${base}`, category: "forme" };
  if (suffix === "yellow-plumage") return { displayName: `Yellow Plumage ${base}`, category: "forme" };
  if (suffix === "white-plumage")  return { displayName: `White Plumage ${base}`, category: "forme" };
  if (suffix === "droopy")   return { displayName: `Droopy Form ${base}`, category: "forme" };
  if (suffix === "stretchy") return { displayName: `Stretchy Form ${base}`, category: "forme" };
  if (suffix === "three-segment") return { displayName: `Three-Segment Form ${base}`, category: "forme" };
  if (suffix === "hero") return { displayName: `Hero Form ${base}`, category: "forme" };
  if (suffix === "roaming") return { displayName: `Roaming Form ${base}`, category: "forme" };
  if (suffix === "low-key") return { displayName: `Low Key Form ${base}`, category: "forme" };
  if (suffix === "noice")   return { displayName: `Noice Face ${base}`, category: "forme" };
  if (suffix === "hangry")  return { displayName: `Hangry Mode ${base}`, category: "forme" };
  if (suffix === "pom-pom") return { displayName: `Pom-Pom Style ${base}`, category: "forme" };
  if (suffix === "pau")     return { displayName: `Pa'u Style ${base}`, category: "forme" };
  if (suffix === "sensu")   return { displayName: `Sensu Style ${base}`, category: "forme" };
  if (suffix === "midnight") return { displayName: `Midnight Form ${base}`, category: "forme" };
  if (suffix === "dusk" && base === "Lycanroc") return { displayName: `Dusk Form ${base}`, category: "forme" };
  if (suffix === "school") return { displayName: `School Form ${base}`, category: "forme" };
  if (suffix === "busted") return { displayName: `Busted Form ${base}`, category: "forme" };
  // Terapagos' Terastal/Stellar Formes aren't distinguished by card name in the TCG (every
  // printing is just plain "Terapagos"/"Terapagos ex"), so treated as "forme" like Deoxys/
  // Castform — needs manual hardcoding to differ from the Normal Form base.
  if (suffix === "terastal") return { displayName: `Terastal Forme ${base}`, category: "forme" };
  if (suffix === "stellar")  return { displayName: `Stellar Forme ${base}`,  category: "forme" };
  return { displayName: cap(slug), category: "other" };
}

export async function fetchAltForms(
  baseName: string,
  slots: Array<{ name: string; url: string }>
): Promise<AltForm[]> {
  if (!slots.length) return [];
  const forms = await Promise.all(
    slots.map(({ name: slug, url }) =>
      fetchWithRetry(url, `form:${slug}`, (p) => {
        const { displayName, category } = parseFormSlug(slug, baseName);
        return {
          slug,
          displayName,
          types: (p.types as PokemonType[]).map(t => t.type.name),
          artworkUrl: p.sprites?.other?.["official-artwork"]?.front_default ?? null,
          formSpriteUrl: p.sprites?.other?.["official-artwork"]?.front_default ?? p.sprites?.front_default ?? null,
          // The base Pokémon's HOME sprite (keyed by national dex ID) would show the wrong
          // form here — each alt form has its own numeric id with its own HOME sprite.
          homeSpriteUrl: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/${p.id}.png`,
          category,
          displayCategory: deriveDisplayCategory(category, displayName),
          tcgUrl: null,
          ...extractDetails(p),
          // Temporary battle forms share the species' moves; PokeAPI's copies are from older games.
          ...(["mega", "primal", "gmax"].includes(category) && { levelUpMoves: undefined, movesGame: undefined }),
        } as AltForm;
      })
    )
  );
  // Exclude "other" category — totem, starter, hat variants, etc. are not meaningful alt forms
  return forms.filter((f): f is AltForm => f !== null && f.category !== "other");
}

// Fetches the short English effect text for a single ability.
export async function fetchAbilityEffect(name: string): Promise<string | null> {
  return fetchWithRetry(`${BASE_URL}/ability/${name}`, `ability:${name}`, (data) => {
    const entry = (data.effect_entries as { short_effect: string; language: { name: string } }[])
      .find((e) => e.language.name === "en");
    return entry?.short_effect ?? null;
  });
}

// Builds a name → effect map for every unique ability in the given list — far fewer
// network calls than fetching per-Pokémon, since abilities repeat heavily across species.
export async function fetchAllAbilityEffects(names: string[]): Promise<Map<string, string | null>> {
  const uniqueNames = [...new Set(names)];
  const effects = await mapWithConcurrency(uniqueNames, 20, fetchAbilityEffect);
  return new Map(uniqueNames.map((name, i) => [name, effects[i]]));
}

// Side games with their own learnsets; only used when a Pokémon has no moves from a main game.
const SIDE_GAME_RE = /^(legends-|lets-go-|colosseum|xd)|-japan$/;

// Level-up moves from the newest game this Pokémon has any in. Taking all moves from one game
// matters: merging games lists moves that no longer exist and levels that don't belong together.
export function extractLevelUpMoves(p: Pokemon): { moves: { name: string; level: number }[]; game?: string } {
  const byGame = new Map<string, { order: number; moves: { name: string; level: number }[] }>();
  for (const m of p.moves) {
    for (const d of m.version_group_details) {
      if (d.move_learn_method.name !== "level-up") continue;
      const order = Number(d.version_group.url.split("/").filter(Boolean).pop());
      const game = byGame.get(d.version_group.name) ?? { order, moves: [] };
      game.moves.push({ name: m.move.name, level: d.level_learned_at });
      byGame.set(d.version_group.name, game);
    }
  }
  const [best] = [...byGame.entries()].sort(([a, x], [b, y]) =>
    Number(SIDE_GAME_RE.test(a)) - Number(SIDE_GAME_RE.test(b)) || y.order - x.order);
  if (!best) return { moves: [] };
  // A move can be listed twice (on evolving and at level 1); keep the earliest.
  const seen = new Set<string>();
  const moves = best[1].moves
    .sort((a, b) => a.level - b.level)
    .filter((m) => !seen.has(m.name) && seen.add(m.name));
  return { moves, game: best[0] };
}

const STAT_LABELS: Record<string, string> = {
  hp: "HP",
  attack: "Attack",
  defense: "Defense",
  "special-attack": "Sp. Atk",
  "special-defense": "Sp. Def",
  speed: "Speed",
};

// PokeAPI's stand-in for Gigantamax forms' unknown ("????") weight, in hectograms.
const UNKNOWN_WEIGHT = 10000;

export function extractDetails(p: Pokemon, abilityEffects: Map<string, string | null> = new Map()): PokemonDetails {
  const { moves, game } = extractLevelUpMoves(p);
  return {
    // PokeAPI reports height in decimeters, weight in hectograms.
    heightM: p.height ? p.height / 10 : undefined,
    weightKg: p.weight && p.weight !== UNKNOWN_WEIGHT ? p.weight / 10 : undefined,
    abilities: p.abilities.map((a) => ({
      name: a.ability.name,
      isHidden: a.is_hidden,
      effect: abilityEffects.get(a.ability.name) ?? null,
    })),
    stats: p.stats.map((s) => ({
      name: STAT_LABELS[s.stat.name] ?? s.stat.name,
      value: s.base_stat,
    })),
    levelUpMoves: moves,
    movesGame: game,
  };
}

export function pickDetails({ heightM, weightKg, abilities, stats, levelUpMoves, movesGame }: PokemonDetails): PokemonDetails {
  return { heightM, weightKg, abilities, stats, levelUpMoves, movesGame };
}

export function toPokemonSummary(
  p: Pokemon,
  tcgResult: { tcgUrl: string | null; isOldStyle?: boolean } = { tcgUrl: null },
  pocketUrls: string[] = [],
  genus: string | null = null,
  altForms: AltForm[] = [],
  regularCardUrl?: string,
  family?: { familyId: number; familyOrder: number },
  cardRank?: number,
  flavorText: string | null = null,
  abilityEffects: Map<string, string | null> = new Map(),
  eggGroups: string[] = [],
  evolutionSteps: EvolutionStep[] = [],
): PokemonSummary {
  const bg: string[] = [];
  let resolvedRegularCard = regularCardUrl;
  if (tcgResult.tcgUrl) {
    if (tcgResult.isOldStyle) {
      // Old-style EX/GX cards: use crop treatment — always prefer over plain Rare Holo fallback
      resolvedRegularCard = tcgResult.tcgUrl;
    } else {
      bg.push(tcgResult.tcgUrl);
    }
  }
  bg.push(...pocketUrls);
  return {
    id: p.id,
    name: p.name,
    types: p.types.map((t) => t.type.name),
    spriteUrl: p.sprites.front_default,
    artworkUrl: p.sprites.other["official-artwork"].front_default,
    genus,
    bgCandidates: bg,
    regularCardUrl: resolvedRegularCard,
    altForms,
    familyId: family?.familyId ?? p.id,
    familyOrder: family?.familyOrder ?? 0,
    cardRank,
    flavorText,
    ...extractDetails(p, abilityEffects),
    eggGroups,
    evolutionSteps,
  };
}
