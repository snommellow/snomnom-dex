// Builds lib/sleep.json: who is in Pokémon Sleep, how they sleep, where, and how they help.
// Helping numbers from nitoyon's pokesleep-tool (MIT, https://github.com/nitoyon/pokesleep-tool), sleep styles, islands and
// evolutions from Serebii, pictures from Poképédia. Run: npm run generate:sleep
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { rankNumber, type Island, type SleepData, type SleepEntry, type SleepStyle } from "../lib/sleep";
import type { PokemonSummary } from "../lib/pokeapi";

const TOOL = "https://raw.githubusercontent.com/nitoyon/pokesleep-tool/HEAD/src/";
const SEREBII = "https://www.serebii.net/pokemonsleep/";
const lib = (file: string) => join(process.cwd(), "lib", file);

// Pages already fetched can be kept in a folder while working on this: SLEEP_CACHE=… npm run generate:sleep
const CACHE = process.env.SLEEP_CACHE;
async function get(url: string): Promise<string> {
  const kept = CACHE && join(CACHE, createHash("md5").update(url).digest("hex"));
  if (kept && existsSync(kept)) return readFileSync(kept, "utf-8");
  const res = await fetch(url, { headers: { "User-Agent": "fan-site-data/1.0" }, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const text = await res.text();
  if (kept) { mkdirSync(CACHE!, { recursive: true }); writeFileSync(kept, text); }
  return text;
}
const json = async <T>(url: string) => JSON.parse(await get(url)) as T;

interface Helper {
  id: number; name: string; form?: string; sleepType: string; type: string; specialty: string; skill: string; fp: number; frequency: number;
  ingRate: number; skillRate: number; carryLimit: number;
  ing1: { name: string; c1: number; c2: number; c3: number }; ing2?: { name: string; c2: number; c3: number }; ing3?: { name: string; c3: number };
}

// Each island as Poképédia calls it, with the types its Snorlax likes, as its page there says.
const ISLANDS: [name: string, french: string, likes?: string[]][] = [
  ["Greengrass Isle", "Île Vertepousse"], ["Cyan Beach", "Plage Cyan", ["water", "fairy", "flying"]], ["Taupe Hollow", "Grotte Sépia", ["fire", "ground", "rock"]],
  ["Snowdrop Tundra", "Plaine Perce-neige", ["normal", "ice", "dark"]], ["Lapis Lakeside", "Rivage Lapis-lazuli", ["grass", "fighting", "psychic"]],
  ["Old Gold Power Plant", "Vieille Centrale Dorée", ["electric", "ghost", "steel"]], ["Amber Canyon", "Canyon Ambre", ["poison", "bug", "dragon"]],
  ["Greengrass Isle (Expert)", "Île Vertepousse (expert)"], ["Cyan Beach (Expert)", "Plage Cyan (expert)"],
];
// The tool's words for them, and their pictures on Poképédia.
const ITEMS: Record<string, [name: string, french: string]> = {
  leek: ["Large Leek", "Gros Poireau"], mushroom: ["Tasty Mushroom", "Champi Exquis"], egg: ["Fancy Egg", "Œuf Exquis"], potato: ["Soft Potato", "Pomme de Terre Fondante"], apple: ["Fancy Apple", "Pomme Juteuse"],
  herb: ["Fiery Herb", "Aromate Ardent"], sausage: ["Bean Sausage", "Viande Végétale"], milk: ["Moomoo Milk", "Lait Meumeu"], honey: ["Honey", "Miel"], oil: ["Pure Oil", "Huile Pure"],
  ginger: ["Warming Ginger", "Gingembre Chaleureux"], tomato: ["Snoozy Tomato", "Tomate Roupillon"], cacao: ["Soothing Cacao", "Cacao Relaxant"], tail: ["Slowpoke Tail", "Queue Ramoloss"],
  soy: ["Greengrass Soybeans", "Soja Vertepousse"], corn: ["Greengrass Corn", "Maïs Vertepousse"], coffee: ["Rousing Coffee", "Café Réveil"], pumpkin: ["Plump Pumpkin", "Citrouille Dodue"], avocado: ["Glossy Avocado", "Avocat Appétissant"], nuts: ["Snackable Nuts", "Noix à grignoter"],
};
const BERRIES: Record<string, [name: string, french: string, strength: number]> = {
  normal: ["Persim", "Kika", 28], fire: ["Leppa", "Mepo", 27], water: ["Oran", "Oran", 31], electric: ["Grepa", "Résin", 25], grass: ["Durin", "Durin", 30], ice: ["Rawst", "Fraive", 32],
  fighting: ["Cheri", "Ceriz", 27], poison: ["Chesto", "Maron", 32], ground: ["Figy", "Figuy", 29], flying: ["Pamtre", "Palma", 24], psychic: ["Mago", "Mago", 26], bug: ["Lum", "Prine", 24],
  rock: ["Sitrus", "Sitrus", 30], ghost: ["Bluk", "Remu", 26], dragon: ["Yache", "Nanone", 35], dark: ["Wiki", "Wiki", 31], steel: ["Belue", "Myrte", 33], fairy: ["Pecha", "Pêcha", 26],
};
// What each main skill does, in our words. {n} is its number at a skill level.
const SAYS: Record<string, string> = {
  "Ingredient Magnet S": "Finds {n} ingredients, picked at random.",
  "Ingredient Magnet S (Plus)": "Finds {n} ingredients at random, and more of its own if someone else on the team has Plus or Minus.",
  "Ingredient Magnet S (Present)": "Finds {n} ingredients at random, and sometimes Candy for someone on the team.",
  "Charge Energy S": "Gives itself {n} Energy.",
  "Charge Energy S (Moonlight)": "Gives itself {n} Energy, and sometimes some to a teammate too.",
  "Charge Strength S": "Snorlax gains {n} Strength.",
  "Charge Strength S (Random)": "Snorlax gains Strength, a different amount each time: {n} on average.",
  "Charge Strength S (Stockpile)": "Saves up Strength over several turns, then gives it all to Snorlax at once.",
  "Charge Strength M": "Snorlax gains {n} Strength.",
  "Charge Strength M (Bad Dreams)": "Snorlax gains {n} Strength, but teammates that aren't Dark types lose 12 Energy.",
  "Dream Shard Magnet S": "Finds {n} Dream Shards.",
  "Dream Shard Magnet S (Random)": "Finds Dream Shards, a different amount each time: {n} on average.",
  "Dream Shard Magnet S (Aura Sphere)": "Finds {n} Dream Shards, and Snorlax gains some Strength.",
  "Energizing Cheer S": "Gives {n} Energy to someone on the team, picked at random.",
  "Energizing Cheer S (Nuzzle)": "Gives {n} Energy to someone on the team, whose main skill may then come sooner.",
  "Energizing Cheer S (Heal Pulse)": "Gives {n} Energy to two teammates, who also help right away. Better with Latios on the team.",
  "Metronome": "Uses another main skill, picked at random.",
  "Energy for Everyone S": "Gives {n} Energy to everyone on the team.",
  "Energy for Everyone S (Lunar Blessing)": "Gives {n} Energy to everyone on the team, and collects Berries. More with different Psychic types along.",
  "Energy for Everyone S (Berry Juice)": "Gives {n} Energy to everyone on the team, and sometimes brings Berry Juice.",
  "Extra Helpful S": "Someone on the team helps {n} times at once.",
  "Cooking Power-Up S": "Makes room in the pot for {n} more ingredients in the next meal.",
  "Cooking Power-Up S (Minus)": "Makes room in the pot for {n} more ingredients, and gives a teammate Energy if someone else has Plus or Minus.",
  "Tasty Chance S": "Makes an Extra Tasty meal {n}% more likely.",
  "Helper Boost": "Everyone on the team helps right away, more often the more of them share its type.",
  "Berry Burst": "Collects {n} of its own Berries, and some of everyone else's.",
  "Berry Burst (Disguise)": "Collects {n} of its own Berries and some of everyone else's. Once a day it can bring three times as many.",
  "Berry Burst (Draco Meteor)": "Collects {n} of its own Berries, and some of everyone else's.",
  "Skill Copy": "Copies the main skill of a teammate, picked at random.",
  "Skill Copy (Transform)": "Copies the main skill of a teammate, picked at random.",
  "Skill Copy (Mimic)": "Copies the main skill of a teammate, picked at random.",
  "Ingredient Draw S": "Finds {n} of one ingredient, out of a few it knows.",
  "Ingredient Draw S (Super Luck)": "Finds {n} of one ingredient, out of a few it knows, or Dream Shards with some luck.",
  "Ingredient Draw S (Hyper Cutter)": "Finds {n} of one ingredient, out of a few it knows, and sometimes twice as many.",
  "Cooking Assist S": "Helps with the next meal.",
  "Cooking Assist S (Bulk Up)": "Finds {n} ingredients, and makes an Extra Tasty meal more likely.",
  "Versatile": "Works as another main skill, one that you choose.",
  "Berry Zone (Psystrike)": "Snorlax gains {n} Strength, and Mago Berries are worth more for a while.",
  "Cooking Advance S (Mystical Fire)": "Makes room in the pot for {n} more ingredients, and an Extra Tasty meal more likely.",
  "Skillful Help S": "Someone on the team helps {n} times at once, and its main skill may then come sooner.",
};
// The numbers, read out of the tool's own list without running it.
function skillLevels(source: string): Record<string, number[]> {
  const from = source.slice(source.indexOf("function getSkillValue("), source.indexOf("function getSkillSubValue(")), found: Record<string, number[]> = {};
  for (const [, test, numbers] of from.matchAll(/if \(([^{]*?)\) \{\s*return \[([\d.,\s]+)\]\[/g))
    for (const [, name] of test.matchAll(/skill === "([^"]+)"/g)) found[name] = numbers.split(",").map((n) => Math.round(Number(n)));
  return found;
}

// How the three sources name each form. Medium is Pumpkaboo as the site has it, and so is Amped Toxtricity.
const FORMS: Record<string, { page: (name: string) => string; pic: string; slug: (name: string) => string }> = {
  Alola: { page: (n) => `alolan${n}`, pic: " Alola", slug: (n) => `${n}-alola` },
  Hisui: { page: (n) => `hisuian${n}`, pic: " Hisui", slug: (n) => `${n}-hisui` },
  Paldea: { page: (n) => `paldean${n}`, pic: " Paldea", slug: (n) => `${n}-paldea` },
  Amped: { page: (n) => `${n}ampedform`, pic: " Aigüe", slug: () => "" },
  "Low Key": { page: (n) => `${n}lowkeyform`, pic: " Grave", slug: (n) => `${n}-low-key` },
  Small: { page: (n) => `${n}smallvariety`, pic: " Petite", slug: (n) => `${n}-small` },
  Medium: { page: (n) => n, pic: " Moyenne", slug: () => "" },
  Large: { page: (n) => `${n}largevariety`, pic: " Grande", slug: (n) => `${n}-large` },
  Jumbo: { page: (n) => `${n}jumbovariety`, pic: " Giga", slug: (n) => `${n}-super` },
};
const COSTUMES: Record<string, [name: string, pic: string]> = { Halloween: ["Halloween", " Halloween (orange)"], Halloween2: ["Halloween, in purple", " Halloween (violet)"], Holiday: ["Holiday", " Fêtes"], Captain: ["Captain", " Capitaine"] };

// Styles rarer than four stars.
const FIVE = ["Bothersome", "Mind-at-Ease", "Empathy"];
// Ditto sleeps as someone else on each island: their numbers at Poképédia, which has no number 8.
const DITTO: Record<string, number> = { Bulbasaur: 5, Charmander: 6, Squirtle: 7, Gengar: 9, Dragonite: 10, Larvitar: 11, Glaceon: 12, Mew: 13 };
// What Serebii leaves out, as Poképédia has it.
const HOW: Record<string, string> = { pawmot: "150 hours asleep together" };

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replaceAll("&eacute;", "é").replaceAll("&#39;", "'").replace(/\s+/g, " ").trim();
const ORDER = ["sleep", "drowse", "rare", "onsnorlax"];

/** Its sleep styles on its page at Serebii, two next to each other at a time. */
export function stylesOf(page: string): (Omit<SleepStyle, "img" | "stars"> & { at: number })[] {
  const start = page.indexOf("<h2>Sleep Styles</h2>");
  if (start < 0) return [];
  const rest = page.slice(start), table = rest.slice(0, rest.indexOf("<h2>", 30) + 1 || undefined);
  const cells = [...table.matchAll(/<td class="(fooevo|cen|fooinfo)"[^>]*>([\s\S]*?)<\/td>/g)].map((m) => [m[1], m[2]] as const);
  const names = cells.filter(([c]) => c === "fooevo").map(([, h]) => text(h)).filter(Boolean);
  const pics = cells.filter(([c, h]) => c === "cen" && h.includes("/pokemon/")).map(([, h]) => /\/pokemon\/(\w+)\//.exec(h)?.[1] ?? "");
  const where = cells.filter(([c, h]) => c === "fooinfo" && h.includes("<b>Locations")).map(([, h]) => h);
  const wins = cells.filter(([c, h]) => c === "fooinfo" && h.includes("<b>Rewards")).map(([, h]) => text(h));
  const number = (from: string, what: string) => Number(new RegExp(`([\\d,]+) ${what}`).exec(from)?.[1].replaceAll(",", "") ?? 0);
  return names.map((name, i) => ({
    name: name.replace(/ Slee?p$/, ""), at: ORDER.indexOf(pics[i]),
    from: Object.fromEntries([...(where[i] ?? "").matchAll(/<u>([^<]+)<\/u><\/a>\s*- From (\w+ \d+)/g)].flatMap(([, island, rank]) => {
      const nth = ISLANDS.findIndex(([n]) => n === island.trim()), at = rankNumber(rank);
      return nth >= 0 && at ? [[nth, at]] : [];
    })),
    exp: number(wins[i] ?? "", "EXP"), shards: number(wins[i] ?? "", "Dream Shards"), candy: number(wins[i] ?? "", "Candy"),
  }));
}

/** What it takes to become each Pokémon in the chain on that page, by the name of its page. */
export function waysOf(page: string): Record<string, { candy: number; how: string }> {
  const start = page.indexOf('class="evochain"');
  if (start < 0) return {};
  const chain = page.slice(start, page.indexOf("Helping Stats", start)).split("Alternate Forms")[0], ways: Record<string, { candy: number; how: string }> = {};
  const steps: string[] = [];
  for (const [, link, said] of chain.matchAll(/href="\/pokemonsleep\/pokemon\/([^"]+)\.shtml"|>([^<>]*[^<>\s][^<>]*)</g)) {
    if (!link) { steps.push(said.replace(/\s+/g, " ").trim()); continue; }
    if (!steps.length) continue;
    // Several at once: each ends with its Candy.
    const ends = steps.flatMap((s, i) => (/ Candy$/.test(s) ? [i + 1] : [])), own = ends.length > 1 ? steps.splice(0, ends[0]) : steps.splice(0);
    const hours = own.map((s) => /^Sleep for (\d+) hours$/.exec(s)?.[1]).find(Boolean), when = own.find((s) => s.startsWith("Evolve between"));
    const things = own.flatMap((s) => (s.startsWith("Use the ") ? [s.slice(8)] : []));
    ways[link] ??= {
      candy: Number(/^\d+/.exec(own.find((s) => / Candy$/.test(s)) ?? "")?.[0] ?? 0),
      how: [
        own.find((s) => /^Level \d+$/.test(s)), hours && `${hours} hours asleep together`, when && (when.includes("between 6am") ? "by day" : "by night"),
        things.length && things.join(" and "), own.includes("Male Only") && "only if male",
      ].filter(Boolean).join(", "),
    };
  }
  return ways;
}

/** Every picture in one of Poképédia's categories: its name, and where it is. */
async function pictures(category: string): Promise<[string, string][]> {
  const all: [string, string][] = [];
  let more: Record<string, string> | undefined = {};
  while (more) {
    const d: { query: { pages: Record<string, { title: string; imageinfo?: { url: string }[] }> }; continue?: Record<string, string> } = await json(`https://www.pokepedia.fr/api.php?${new URLSearchParams({ format: "json", action: "query", generator: "categorymembers", gcmtitle: `Catégorie:${category}`, gcmlimit: "500", prop: "imageinfo", iiprop: "url", ...more })}`);
    for (const p of Object.values(d.query.pages)) if (p.imageinfo) all.push([p.title.replace("Fichier:", "").replace(/ Sleep\.png$/, ""), p.imageinfo[0].url.split("/images/")[1]]);
    more = d.continue;
  }
  return all;
}

async function main() {
  const [helpers, fields, words, skillSource, { area: areas }, ...lists] = await Promise.all([
    json<Helper[]>(`${TOOL}data/pokemon.json`), json<{ ranks: number[] }[]>(`${TOOL}data/field.json`), json<{ skills: Record<string, { name: string }> }>(`${TOOL}i18n/en/skills.json`), get(`${TOOL}util/MainSkill.ts`), json<{ area: string[] }>(`${TOOL}i18n/en/common.json`),
    ...["Sprite Pokémon de style de dodo (Sleep)", "Sprite Pokémon (Sleep)", "Image de Pokémon Sleep", "Image d'objet de Pokémon Sleep"].map(pictures),
  ]);
  const pics = new Map(lists.flat()), pokemon = JSON.parse(readFileSync(lib("pokemon-data.json"), "utf-8")) as PokemonSummary[];
  const missing: string[] = [], pic = (...names: string[]) => names.map((n) => pics.get(n)).find(Boolean);
  const must = (name: string) => { const p = pic(name); if (!p) missing.push(name); return p ?? ""; };

  // An island that has opened since goes by the tool's name for it until it is added above.
  const islands = fields.map((_, i): (typeof ISLANDS)[number] => ISLANDS[i] ?? [areas[i] ?? `Island ${i + 1}`, ISLANDS[0][1]]);
  const entries: SleepData["entries"] = {}, queue = helpers.filter((h) => h.frequency > 0 && !COSTUMES[h.form ?? ""]);
  const pageOf = new Map<string, SleepEntry>(), ways: ReturnType<typeof waysOf> = {};
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let h = queue.shift(); h; h = queue.shift()) {
      const p = pokemon.find((x) => x.id === h!.id);
      // Someone or something this site doesn't know yet waits for a later run.
      if (!p || (h.form && !FORMS[h.form])) { missing.push(`${h.name}${p ? `, its form ${h.form}` : ""}`); continue; }
      const own = p.altForms.length || h.form !== "Paldea" ? FORMS[h.form ?? ""] : undefined;
      const base = p.name.replace(/-(average|amped)$/, ""), plain = h.name.replace(/ \(.*/, "").toLowerCase().replaceAll(" ", ""), name = own?.page(plain) ?? plain, slug = own?.slug(base) ?? "";
      if (slug && !p.altForms.some((f) => f.slug === slug)) { missing.push(`the form ${slug}`); continue; }
      const page = await get(`${SEREBII}pokemon/${encodeURIComponent(name)}.shtml`), no = `Sprite ${String(h.id).padStart(4, "0")}`, as = own?.pic ?? "";
      for (const [who, way] of Object.entries(waysOf(page))) ways[who] ??= way;
      const styles = stylesOf(page);
      if (!styles.length) missing.push(`sleep styles of ${h.name}`);
      const img = pic(`${no}${as}`, `${no}${as} ♂`, no, `${no} Déguisée`);
      if (!img) missing.push(`picture of ${h.name}`);
      const entry: SleepEntry = {
        img, type: h.type, sleep: (h.sleepType[0].toUpperCase() + h.sleepType.slice(1)) as SleepEntry["sleep"], good: h.specialty as SleepEntry["good"],
        every: h.frequency, carry: h.carryLimit, ingRate: h.ingRate, skillRate: h.skillRate, skill: h.skill, points: h.fp,
        finds: [[h.ing1.name, h.ing1.c1, h.ing1.c2, h.ing1.c3], ...(h.ing2?.c2 ? [[h.ing2.name, h.ing2.c2, h.ing2.c3]] : []), ...(h.ing3?.c3 ? [[h.ing3.name, h.ing3.c3]] : [])] as SleepEntry["finds"],
        styles: styles.filter((s, i) => styles.findIndex((x) => x.name === s.name) === i).map(({ at, ...s }, i) => {
          const as_ = h!.id === 132 ? DITTO[s.name] : undefined, nth = as_ ?? (FIVE.includes(s.name) ? i : at < 0 ? i : at) + 1;
          const own = pic(`${no}${as} Dodo ${nth}`, `${no} Dodo ${nth}`, ...(FIVE.includes(s.name) ? [`${no} Dodo 5`] : []));
          if (!own) missing.push(`${h!.name}, ${s.name}`);
          return { ...s, stars: as_ ? 4 : FIVE.includes(s.name) ? 5 : nth, img: own };
        }).sort((a, b) => a.stars - b.stars),
      };
      const dressed = helpers.filter((c) => c.id === h!.id && !h!.form && COSTUMES[c.form ?? ""]).map((c) => {
        const [name, look] = COSTUMES[c.form!];
        return { name, img: pic(`${no}${look} ♂`, `${no}${look}`) ?? "", styles: [1, 2].flatMap((n) => { const p = pic(`${no}${look} Dodo ${n}`); return p ? [{ img: p }] : []; }) };
      }).filter((c) => c.img);
      if (dressed.length) entry.costumes = dressed;
      (entries[h.id] ??= {})[slug] = entry;
      pageOf.set(name, entry);
    }
  }));
  for (const [name, way] of Object.entries(ways)) { const e = pageOf.get(name); if (e) e.way = { ...way, how: way.how || HOW[name] || "" }; }
  // Its sizes evolve alike.
  for (const [slug, e] of Object.entries(entries[711])) if (slug) e.way = entries[711][""].way;

  const levels = skillLevels(skillSource), used = [...new Set(Object.values(entries).flatMap((e) => Object.values(e).map((x) => x.skill)))].sort();
  const data: SleepData = {
    islands: islands.map(([name, french, likes], i): Island => ({
      name, ...(name.includes("Expert") ? { expert: true as const } : {}), ...(likes ? { likes } : {}), ...(name.includes("Expert") && islands.find(([n]) => name === `${n} (Expert)`)?.[2] ? { main: name.replace(" (Expert)", "") } : {}), ranks: fields[i].ranks,
      snorlax: must(`Ronflex (${french.replace(" (expert)", "")})`), ground: must(`Aperçu ${french}`), scene: pic(french) ?? must(`Carte ${french}`),
      // The scenes have Snorlax's camp in them; on a map it has to be put.
      ...(pic(french) ? {} : { empty: true as const }),
    })),
    items: Object.fromEntries(Object.entries(ITEMS).filter(([k]) => Object.values(entries).some((o) => Object.values(o).some((e) => e.finds.some(([f]) => f === k)))).map(([k, [name, french]]) => [k, { name, img: must(`Sprite ${french}`) }])),
    berries: Object.fromEntries(Object.entries(BERRIES).map(([type, [name, french, strength]]) => [type, { name: `${name} Berry`, img: must(`Sprite Baie ${french}`), strength }])),
    skills: Object.fromEntries(used.map((k) => {
      if (!SAYS[k]) missing.push(`words for ${k}`);
      if (SAYS[k]?.includes("{n}") && !levels[k]) missing.push(`numbers for ${k}`);
      return [k, { name: words.skills[k]?.name.replace(/ \(Random\)$/, "") ?? k, says: SAYS[k] ?? "", ...(SAYS[k]?.includes("{n}") ? { levels: levels[k] } : {}) }];
    })),
    entries,
  };
  console.log(`${Object.keys(entries).length} Pokémon, ${Object.values(entries).flatMap((e) => Object.values(e)).flatMap((e) => e.styles).length} sleep styles`);
  if (missing.length) console.log(`Missing (${missing.length}): ${missing.join("; ")}`);
  writeFileSync(lib("sleep.json"), `${JSON.stringify(data)}\n`);
}

if (process.argv[1]?.endsWith("generate-sleep.ts")) main().catch((e) => { console.error(e); process.exit(1); });
