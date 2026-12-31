// Everything the Pokémon GO tab shows, for every Pokémon and form. Run with: npm run generate:go
// Stats, moves, costs: the game's own files. What is out, and the league rankings: PvPoke (MIT, https://pvpoke.com).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { GoEntry, GoFile, GoMove, League } from "../lib/go";
import type { PokemonSummary } from "../lib/pokeapi";
import { LANDS } from "../lib/lands";

const OUT = join(import.meta.dirname, "../lib/go.json");
const PVPOKE = "https://raw.githubusercontent.com/pvpoke/pvpoke/master/src/data/";
const GAME = "https://raw.githubusercontent.com/alexelgt/game_masters/master/GAME_MASTER.json";
const RELEASED = "https://pogoapi.net/api/v1/released_pokemon.json";
const SHINY = "https://pogoapi.net/api/v1/shiny_pokemon.json";

interface PvPokemon {
  dex: number; speciesId: string; baseStats: { atk: number; def: number; hp: number }; types: string[];
  fastMoves: string[]; chargedMoves: string[]; eliteMoves?: string[]; tags?: string[]; buddyDistance?: number; thirdMoveCost?: number | false; released: boolean;
}
interface PvMove { moveId: string; name: string; type: string; power: number; energy: number; energyGain: number; turns?: number }
interface Branch {
  evolution?: string; candyCost?: number; form?: string; temporaryEvolution?: string; temporaryEvolutionEnergyCost?: number;
  evolutionItemRequirement?: string; evolutionItemRequirementCost?: number; lureItemRequirement?: string; kmBuddyDistanceRequirement?: number;
  onlyDaytime?: boolean; onlyNighttime?: boolean; onlyFullMoon?: boolean; onlyDuskPeriod?: boolean; onlyUpsideDown?: boolean; genderRequirement?: string;
  questDisplay?: { questRequirementTemplateId: string }[];
}
interface Settings { pokemonId: string; form?: string; evolutionBranch?: Branch[]; thirdMove?: { stardustToUnlock?: number; candyToUnlock?: number } }
interface Template {
  templateId: string;
  data?: {
    pokemonSettings?: Settings;
    moveSettings?: { movementId: string | number; power?: number; durationMs?: number; energyDelta?: number };
    evolutionQuestTemplate?: { questType: string; goals: { target: number }[]; display?: { title?: string } };
  };
}

async function get<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.json() as Promise<T>;
}

// Names that differ between PokéAPI and PvPoke.
const SAME: Record<string, string> = {
  "nidoran-f": "nidoran_female", "nidoran-m": "nidoran_male", burmy: "burmy_plant", cherrim: "cherrim_overcast", "minior-red-meteor": "minior_core",
  zacian: "zacian_hero", zamazenta: "zamazenta_hero", "zacian-crowned": "zacian_crowned_sword", "zamazenta-crowned": "zamazenta_crowned_shield",
  "tauros-paldea-combat-breed": "tauros_combat", "tauros-paldea-blaze-breed": "tauros_blaze", "tauros-paldea-aqua-breed": "tauros_aqua",
  "necrozma-dusk": "necrozma_dusk_mane", "necrozma-dawn": "necrozma_dawn_wings", "calyrex-ice": "calyrex_ice_rider", "calyrex-shadow": "calyrex_shadow_rider",
};
// These only look different.
const LOOKS = /-(gmax|(red|blue|white)-striped|\w+-plumage|roaming|three-segment)$/;
const REGIONS = Object.entries(LANDS).map(([slug, [word]]) => [slug, word.toLowerCase()]);
const theirs = (slug: string) => SAME[slug] ?? REGIONS.reduce((s, [a, b]) => s.replace(new RegExp(`-${a}\\b`), `-${b}`), slug).replaceAll("-", "_");

const ITEMS: Record<string, string> = {
  ITEM_SUN_STONE: "a Sun Stone", ITEM_KINGS_ROCK: "a King's Rock", ITEM_METAL_COAT: "a Metal Coat", ITEM_DRAGON_SCALE: "a Dragon Scale", ITEM_UP_GRADE: "an Up-Grade",
  ITEM_GEN4_EVOLUTION_STONE: "a Sinnoh Stone", ITEM_GEN5_EVOLUTION_STONE: "a Unova Stone", ITEM_OTHER_EVOLUTION_STONE_A: "Gimmighoul Coins",
  ITEM_OTHER_EVOLUTION_STONE_MAPLE_A: "Sweet Apples", ITEM_OTHER_EVOLUTION_STONE_MAPLE_B: "Tart Apples", ITEM_OTHER_EVOLUTION_STONE_MAPLE_C: "Syrupy Apples",
  ITEM_TROY_DISK_MAGNETIC: "Magnetic", ITEM_TROY_DISK_MOSSY: "Mossy", ITEM_TROY_DISK_GLACIAL: "Glacial", ITEM_TROY_DISK_RAINY: "Rainy",
};
function quest(type: string, title: string, n: number): string | null {
  const kind = title.match(/type_(.+?)(?:_plural|_singular|_type)*$/)?.[1]?.split("_").map((w) => (w === "or" ? "or" : w[0].toUpperCase() + w.slice(1))).join(" ");
  switch (type) {
    case "QUEST_BUDDY_EVOLUTION_WALK": return `Walk ${n} km as your buddy`;
    case "QUEST_BUDDY_EARN_AFFECTION_POINTS": return `Earn ${n} hearts as your buddy`;
    case "QUEST_BUDDY_FEED": return `Feed it ${n} treats as your buddy`;
    case "QUEST_USE_INCENSE": return "Use Incense with it as your buddy";
    case "QUEST_LAND_THROW": return `Make ${n} Excellent Throws`;
    case "QUEST_CATCH_POKEMON": return kind ? `Catch ${n} ${kind}-type Pokémon` : null;
    case "QUEST_FIGHT_POKEMON": return title.includes("ghost_psychic") ? `Defeat ${n} Ghost- or Psychic-type Pokémon` : kind ? `Defeat ${n} ${kind}-type Pokémon` : null;
    case "QUEST_COMPLETE_RAID_BATTLE": return `Win ${n} raids`;
    case "QUEST_COMPLETE_BATTLE": {
      const types = title.match(/defeat_(.+?)_type/)?.[1].split("_or_").map((w) => `${w[0].toUpperCase()}${w.slice(1)}`);
      return types ? `Win ${n} raids${title.includes("max") ? " or Max Battles" : ""} against ${types.join("- or ")}-type Pokémon` : null;
    }
    default: return null;
  }
}

async function main() {
  const [pv, game, released, shiny, great, ultra, master] = await Promise.all([
    get<{ pokemon: PvPokemon[]; moves: PvMove[]; shadowPokemon: string[] }>(`${PVPOKE}gamemaster.json`),
    get<Template[]>(GAME),
    // PvPoke leaves out what can't battle, such as Ditto and Cosmog.
    get<Record<string, unknown>>(RELEASED),
    // Only ever adds a "shiny": without it everything else still works.
    get<Record<string, unknown>>(SHINY).catch(() => null),
    ...[1500, 2500, 10000].map((cap) => get<{ speciesId: string; moveset: string[] }[]>(`${PVPOKE}rankings/all/overall/rankings-${cap}.json`)),
  ] as const) as [{ pokemon: PvPokemon[]; moves: PvMove[] }, Template[], Record<string, unknown>, Record<string, unknown> | null, ...{ speciesId: string; moveset: string[] }[][]];
  const pokemon = JSON.parse(readFileSync(join(import.meta.dirname, "../lib/pokemon-data.json"), "utf-8")) as PokemonSummary[];
  const saved = existsSync(OUT) ? (JSON.parse(readFileSync(OUT, "utf-8")) as { entries: Record<number, GoFile["entries"]> }) : null;

  const pvMoves = new Map(pv.moves.map((m) => [m.moveId, m]));
  const raidMoves = new Map(game.flatMap(({ data }) => (data?.moveSettings ? [[String(data.moveSettings.movementId), data.moveSettings] as const] : [])));
  const quests = new Map(game.flatMap(({ templateId, data }) => (data?.evolutionQuestTemplate ? [[templateId, data.evolutionQuestTemplate] as const] : [])));
  const settings = new Map<number, Settings[]>();
  for (const { templateId, data } of game) {
    const dex = Number(templateId.match(/^V(\d{4})_POKEMON_/)?.[1]);
    if (dex && data?.pokemonSettings) settings.set(dex, [...(settings.get(dex) ?? []), data.pokemonSettings]);
  }
  const numberOf = new Map([...settings].flatMap(([dex, all]) => all.map((s) => [s.pokemonId, dex] as const)));
  const leagues: [League, Map<string, { rank: number; moves: string[] }>, number][] = ([["great", great], ["ultra", ultra], ["master", master]] as const)
    .map(([league, list]) => [league, new Map(list.map((r, i) => [r.speciesId, { rank: i + 1, moves: r.moveset }])), list.length]);

  const moves: Record<string, GoMove> = {};
  function learn(id: string) {
    const m = pvMoves.get(id);
    if (!m) return false;
    const raid = raidMoves.get(m.energyGain ? `${id.replace(/^(HIDDEN_POWER)_.*/, "$1")}_FAST` : id);
    moves[id] = {
      name: m.name, type: m.type,
      ...(raid?.durationMs && raid.energyDelta ? { raid: { power: raid.power ?? 0, energy: raid.energyDelta, ms: raid.durationMs } } : {}),
      pvp: { power: m.power, energy: m.energyGain || -m.energy, ...(m.energyGain ? { turns: m.turns ?? 1 } : {}) },
    };
    return true;
  }

  function howToEvolve(b: Branch): string | undefined {
    const task = b.questDisplay?.map((d) => quests.get(d.questRequirementTemplateId)).find(Boolean);
    const type = task && quest(task.questType, task.display?.title ?? "", task.goals[0]?.target ?? 0);
    const cost = b.evolutionItemRequirementCost;
    const item = b.evolutionItemRequirement && ITEMS[b.evolutionItemRequirement];
    return [
      item && `Use ${cost ? `${cost} ` : ""}${item}`,
      b.lureItemRequirement && ITEMS[b.lureItemRequirement] && `Near a ${ITEMS[b.lureItemRequirement]} Lure`,
      type ?? (b.kmBuddyDistanceRequirement && `Walk ${b.kmBuddyDistanceRequirement} km as your buddy`),
      b.onlyUpsideDown && "Hold your phone upside down",
      b.onlyFullMoon ? "under a full moon" : b.onlyDuskPeriod ? "at dusk" : b.onlyDaytime ? "by day" : b.onlyNighttime ? "at night" : null,
      b.genderRequirement === "FEMALE" ? "female only" : b.genderRequirement === "MALE" ? "male only" : null,
    ].filter(Boolean).join(", ").replace(/^./, (c) => c.toUpperCase()) || undefined;
  }

  const entries: Record<number, GoFile["entries"]> = {};
  for (const p of pokemon) {
    const theirForms = pv.pokemon.filter((x) => x.dex === p.id && !x.speciesId.endsWith("_shadow"));
    if (!theirForms.length) continue;
    const plain = theirForms.find((x) => x.speciesId === theirs(p.name)) ?? theirForms.find((x) => x.speciesId === p.name.split("-")[0] || x.speciesId === p.name.replaceAll("-", ""));
    if (!plain) { console.warn(`No match for ${p.name}: ${theirForms.map((x) => x.speciesId)}`); continue; }
    const file: GoFile["entries"] = {};
    for (const slug of ["", ...p.altForms.map((f) => f.slug)]) {
      const x = !slug || LOOKS.test(slug) ? plain : theirForms.find((f) => f.speciesId === theirs(slug));
      if (!x) continue;
      const all = settings.get(p.id) ?? [];
      const region = REGIONS.find(([ours]) => slug.includes(`-${ours}`));
      const mine = (region && all.find((s) => region.some((r) => s.form?.endsWith(`_${r.toUpperCase()}`)))) || all.find((s) => s.form?.endsWith("_NORMAL")) || all[0];
      const mega = /-(mega|primal)/.test(slug);
      const energy = mega && mine?.evolutionBranch?.find((b) => b.temporaryEvolution === `TEMP_EVOLUTION_${slug.match(/-(mega|primal)(-[xyz])?$/)?.[0].slice(1).replace("-", "_").toUpperCase()}`)?.temporaryEvolutionEnergyCost;
      const evolves = new Map<string, NonNullable<GoEntry["evolves"]>[number]>();
      if (!mega) for (const b of mine?.evolutionBranch ?? []) {
        const to = b.evolution && numberOf.get(b.evolution);
        if (!to || to === p.id) continue;
        const how = howToEvolve(b);
        evolves.set(`${to} ${how ?? ""}`, { to, ...(b.candyCost ? { candy: b.candyCost } : {}), ...(how ? { how } : {}) });
      }
      const ranks: GoEntry["ranks"] = {};
      for (const [league, list, of] of leagues) {
        const r = list.get(x.speciesId);
        if (r) ranks[league] = { rank: r.rank, of, moves: r.moves.filter(learn) };
      }
      const known = (list: string[]) => list.filter(learn);
      file[slug] = {
        atk: x.baseStats.atk, def: x.baseStats.def, hp: x.baseStats.hp, types: x.types.filter((t) => t !== "none"),
        ...(x.released || (!slug && (released[p.id] || pv.pokemon.some((s) => s.dex === p.id && s.released))) ? {} : { unreleased: true as const }),
        fast: known(x.fastMoves), charged: known(x.chargedMoves),
        ...(x.eliteMoves?.length ? { elite: x.eliteMoves } : {}),
        ...(x.buddyDistance ? { buddyKm: x.buddyDistance } : {}),
        ...(mine?.thirdMove?.stardustToUnlock ? { second: { dust: mine.thirdMove.stardustToUnlock, candy: mine.thirdMove.candyToUnlock ?? 0 } } : {}),
        ...(pv.pokemon.some((s) => s.speciesId === `${x.speciesId}_shadow` && s.released) ? { shadow: true as const } : {}),
        // Their list goes by number, so it says nothing about regional forms.
        ...(!region && x.released && shiny?.[p.id] ? { shiny: true as const } : {}),
        ...(energy ? { megaEnergy: energy } : {}),
        ...(evolves.size ? { evolves: [...evolves.values()] } : {}),
        ranks,
      };
    }
    entries[p.id] = file;
  }
  const count = (of: Record<number, GoFile["entries"]>) => Object.values(of).reduce((n, f) => n + Object.keys(f).length, 0);
  // A Pokémon never leaves the game, so fewer than before means a source was broken.
  const before = saved ? count(saved.entries) : 1000;
  if (count(entries) < before || Object.keys(moves).length < 250) throw new Error(`Only ${count(entries)} of ${before} entries, ${Object.keys(moves).length} moves; keeping the saved file.`);
  if (!shiny && saved) for (const [id, file] of Object.entries(entries)) for (const [slug, e] of Object.entries(file)) if (saved.entries[Number(id)]?.[slug]?.shiny) e.shiny = true;
  writeFileSync(OUT, JSON.stringify({ moves, entries }) + "\n");
  console.log(`${Object.keys(entries).length} Pokémon, ${count(entries)} with forms, ${Object.keys(moves).length} moves.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
