// Every place each Pokémon lives in, game by game, from Poképédia's location tables (written there by players
// from the games), with the English names those places have. Only the places are kept, not how to catch anything.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { bitOf } from "../lib/games";
import { LAND_SLUGS } from "../lib/lands";
import series from "../lib/new-series.json";
import type { NewSeries } from "../lib/series";

const WIKI = "https://www.pokepedia.fr/api.php?format=json&formatversion=2&action=query&redirects=1&";
const NAMES = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon_species_names.csv";
const PAGES_OF: Record<string, string[]> = {
  RB: ["Pokémon Rouge et Bleu", "Pokémon Jaune"], GS: ["Pokémon Or et Argent", "Pokémon Cristal"], RS: ["Pokémon Rubis et Saphir", "Pokémon Émeraude"],
  FRLG: ["Pokémon Rouge Feu et Vert Feuille"], DP: ["Pokémon Diamant et Perle"], Pt: ["Pokémon Platine"], HGSS: ["Pokémon Or HeartGold et Argent SoulSilver"],
  BW: ["Pokémon Noir et Blanc"], B2W2: ["Pokémon Noir 2 et Blanc 2"], XY: ["Pokémon X et Y"], ORAS: ["Pokémon Rubis Oméga et Saphir Alpha"], SM: ["Pokémon Soleil et Lune"],
  USUM: ["Pokémon Ultra-Soleil et Ultra-Lune"], LGPE: ["Pokémon Let's Go, Pikachu et Let's Go, Évoli"], SwSh: ["Pokémon Épée et Bouclier"],
  BDSP: ["Pokémon Diamant Étincelant et Perle Scintillante"], PLA: ["Légendes Pokémon : Arceus"], SV: ["Pokémon Écarlate et Violet"], ZA: ["Légendes Pokémon : Z-A"],
};
// And those that have come out since.
const { regions: NEW_REGIONS, games: NEW_GAMES } = series as unknown as NewSeries;
for (const g of NEW_GAMES) PAGES_OF[g.code] ??= [g.french];
const GAME_PAGES = Object.entries(PAGES_OF).flatMap(([code, titles]) => titles.map((title) => ({ code, title: `Module:Localisations/Données/${title}` })));
const REGIONS: Record<string, string> = {
  Kanto: "Kanto", "Îles Sevii": "Kanto", Johto: "Johto", Hoenn: "Hoenn", Sinnoh: "Sinnoh", Unys: "Unova", "-": "Unova", Kalos: "Kalos", Illumis: "Kalos",
  Alola: "Alola", Galar: "Galar", Isolarmure: "Isle of Armor", Couronneige: "Crown Tundra", Hisui: "Hisui", Paldea: "Paldea",
  Septentria: "Kitakami", "Institut Myrtille": "Terarium",
};
for (const r of NEW_REGIONS) REGIONS[r.french] ??= r.name;
// Pages that don't say their region, and places inside a town or another place.
const PAGES: Record<string, [string, string]> = {
  "Grotte Métamo": ["Kanto", "Altering Cave"], "Plateau Indigo": ["Kanto", "Indigo Plateau"], "Île Lointaine": ["Hoenn", "Faraway Island"], "Jardin d'Ula-Ula": ["Alola", "Ula'ula Meadow"],
  "Arène d'Azuria": ["Kanto", "Cerulean City"], "Souterrain (Azuria ⇄ Carmin sur Mer)": ["Kanto", "Route 5"], "Arène d'Oliville": ["Johto", "Olivine City"],
  "Route 26 (Kanto)": ["Johto", "Route 26"], "Route 27 (Kanto)": ["Johto", "Route 27"], "Route 28 (Kanto)": ["Johto", "Route 28"], "Chutes Tohjo": ["Johto", "Tohjo Falls"],
  "Stade de Corrifey": ["Galar", "Hulbury"], "Stade de Greenbury": ["Galar", "Turffield"], "Stade de Motorby": ["Galar", "Motostoke"],
};
const INSIDE: Record<string, string> = {
  "Celadon Condominiums": "Celadon City", "Celadon Game Corner": "Celadon City", "Cinnabar Lab": "Cinnabar Island", "Fighting Dojo": "Saffron City", "Silph Co.": "Saffron City",
  "Pewter Museum of Science": "Pewter City", "Professor Oak's Laboratory": "Pallet Town", "Mt. Moon Square": "Mt. Moon", "Goldenrod Department Store": "Goldenrod City",
  "Goldenrod Game Corner": "Goldenrod City", "Zone Safari Gate": "Safari Zone Gate", "Devon Corporation": "Rustboro City", "Mossdeep Space Center": "Mossdeep City",
  "Oreburgh Mining Museum": "Oreburgh City", "Nacrene Museum": "Nacrene City", "Fossil Lab": "Ambrette Town", "Hau'oli Department Store": "Hau'oli City",
  "Thrifty Megamart (Abandoned Site)": "Thrifty Megamart", "Motostoke City": "Motostoke", "Tower summit": "Energy Plant", "Naranja Academy / Uva Academy": "Mesagoza",
  "The Great Crater Of Paldea": "The Great Crater of Paldea", "Battle Tower": "Battle Tower",
};
const FORMS: Record<string, string> = Object.fromEntries(LAND_SLUGS.map((l) => [l[0].toUpperCase() + l.slice(1), l]));

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function get(url: string): Promise<string> {
  for (let i = 0; ; i++) {
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } }).catch(() => null);
    if (res?.ok) return res.text();
    if (i === 4) throw new Error(`${url}: ${res?.status ?? "no answer"}`);
    await wait(800 * 2 ** i);
  }
}
interface Page { title: string; revisions?: { slots: { main: { content: string } } }[] }
async function pages(titles: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const groups = Array.from({ length: Math.ceil(titles.length / 40) }, (_, i) => titles.slice(i * 40, i * 40 + 40));
  for (let i = 0; i < groups.length; i += 4) {
    await Promise.all(groups.slice(i, i + 4).map(async (group) => {
      const { query } = JSON.parse(await get(`${WIKI}prop=revisions&rvprop=content&rvslots=main&titles=${encodeURIComponent(group.join("|"))}`));
      const text = new Map((query.pages as Page[]).map((p) => [p.title, p.revisions?.[0].slots.main.content ?? ""]));
      const to = new Map<string, string>([...(query.normalized ?? []), ...(query.redirects ?? [])].map((r: { from: string; to: string }) => [r.from, r.to]));
      for (const title of group) {
        let end = title;
        for (let n = 0; n < 3 && to.has(end); n++) end = to.get(end)!;
        out.set(title, text.get(end) ?? "");
      }
    }));
  }
  return out;
}

async function main() {
  // Species, by their French name.
  const dex = new Map((await get(NAMES)).split("\n").map((l) => l.split(",")).filter((c) => c[1] === "5").map((c) => [c[2].replace(/’/g, "'"), Number(c[0])]));

  // place page → the Pokémon living there, and in which games
  const living = new Map<string, Map<string, number>>();
  const modules = await pages(GAME_PAGES.map((g) => g.title));
  for (const { code, title } of GAME_PAGES) {
    const lua = modules.get(title)!;
    if (lua.length < 5000 && NEW_GAMES.some((g) => g.code === code)) { console.log(`Nobody has written down who lives where in ${title} yet`); continue; }
    if (lua.length < 5000) throw new Error(`${title} is empty`);
    let here: Map<string, number> | null = null;
    for (const line of lua.split("\n")) {
      const place = line.match(/^\t\["(.*)"\] = \{/);
      if (place) {
        const page = place[1].split("|")[0].split("@")[0];
        // Raids, dens, rifts and swarms aren't places.
        here = /^(Cristal de raid|Antre (\d|événementiel)|Distorsion|Expédition|Dimension|Pokémon nomade)/.test(page) ? null : (living.get(page) ?? living.set(page, new Map()).get(page)!);
      }
      const found = line.match(/^\t\t\["(.*?)"\] = /);
      if (found && here) here.set(found[1], (here.get(found[1]) ?? 0) | bitOf(code));
    }
  }

  const texts = await pages([...living.keys()]);
  const field = (text: string, key: string) => text.match(new RegExp(`\\|\\s*${key}\\s*=\\s*([^\\n|{}<]*)`))?.[1].trim();
  const out: Record<string, Record<string, Record<string, number>>> = {};
  const skipped = new Set<string>(), strangers = new Set<string>();
  for (const [page, pokemon] of living) {
    const text = texts.get(page) ?? "";
    // "Route 14 (Kanto)" says it by itself.
    const raw = field(text, "région") || (page.match(/ \(([^)]+)\)$/)?.[1] ?? "");
    const found = PAGES[page] ?? [REGIONS[raw] ?? REGIONS[raw[0]?.toUpperCase() + raw.slice(1)], field(text, "nomen")];
    const region = found[0];
    let name = found[1];
    const road = page.match(/^(?:Route|Chenal) (\d+)/);
    if (!name && road) name = `Route ${road[1]}`;
    if (!region || !name) { skipped.add(page); continue; }
    name = name.replace(/’/g, "'").replace(/^(Sinnoh|Johto|Kanto|Hoenn|Unova|Kalos|Alola|Galar) (?=Route|Sea|Victory)/, "").replace(/^(Sea|Water) Route/, "Route")
      .replace(/ \((town|city|Hoenn|Sinnoh|Unova|Kanto|Johto|Kalos|Galar)\)$/i, "").trim();
    name = INSIDE[name] ?? name;
    for (const [entry, games] of pokemon) {
      const [, species, form] = entry.match(/^(.*?)(?: (?:forme|sexe|nom)\((.*)\).*)?$/)!;
      const id = dex.get(species.replace(/’/g, "'").trim());
      if (!id) { strangers.add(species); continue; }
      const land = Object.keys(FORMS).find((f) => form?.startsWith(f));
      const list = ((out[land ? `${id}-${FORMS[land]}` : id] ??= {})[region] ??= {});
      list[name] = (list[name] ?? 0) | games;
    }
  }
  const count = Object.keys(out).length;
  if (count < 900) throw new Error(`Only ${count} Pokémon found`);
  const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => parseInt(a) - parseInt(b) || a.localeCompare(b)));
  writeFileSync(join(process.cwd(), "lib/habitats.json"), JSON.stringify(sorted, null, 0).replace(/\},"/g, '},\n"'));
  console.log(`${count} Pokémon and regional forms.`);
  console.log("No region or English name:", [...skipped].join("; "));
  console.log("Not a Pokémon:", [...strangers].join("; "));
}
main().catch((e) => { console.error(e); process.exit(1); });
