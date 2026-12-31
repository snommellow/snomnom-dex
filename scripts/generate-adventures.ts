// Writes lib/adventures.json: the episodes and films each Pokémon stars in, its partners there, and the trainers who
// have it in the games. Titles and dates come from the Pokémon Wiki on Fandom (CC BY-SA), the stills are Poképédia's, the
// teams are those in lib/trainer-facts.json: run `npm run generate:trainer-facts` first. No text of theirs is kept: how much of an episode's story is about a Pokémon only decides whether it stars.
// Stops without touching the file when either of them can't be reached.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { AdventureData, Partner, Scene, Still } from "../lib/adventures";
import type { PokemonSummary } from "../lib/pokeapi";
import type { TrainerEntry } from "../lib/trainerapi";
import { ownersFrom, type TrainerFacts } from "../lib/trainerBooks";
import { ask, FANDOM, plain, POKEPEDIA, sources, type Query } from "../lib/wikis";
import { LANDS } from "../lib/lands";

const lib = (file: string) => join(process.cwd(), "lib", file);
const read = <T>(file: string) => JSON.parse(readFileSync(lib(file), "utf-8")) as T;
/** Everything whose name starts with this. */
async function listed<T>(site: string, list: "allpages" | "allimages", prefix: string, more: Record<string, string> = {}): Promise<T[]> {
  const all: T[] = [], short = list === "allpages" ? "ap" : "ai";
  for (let next: string | undefined = ""; next !== undefined;) {
    const body: Query = await ask(site, { list, [`${short}prefix`]: prefix, [`${short}limit`]: "500", ...more, ...(next ? { [`${short}continue`]: next } : {}) });
    all.push(...body.query[list] as T[]);
    next = body.continue?.[`${short}continue`];
  }
  return all;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const word = (name: string, not = "") => new RegExp(`${not}(?<![\\p{L}\\d-])${esc(plain(name))}(?![\\p{L}\\d-])`, "gu");

const REGIONAL = Object.entries(LANDS).map(([slug, [word, french]]) => [`-${slug}`, word, french] as const);
// A form goes by its slug, and only has episodes with a picture of it.
interface Kind { key: string; id: number; en: RegExp; fr: string; form?: true }

async function names(all: PokemonSummary[]): Promise<Kind[]> {
  const [csv, slugs, called] = await Promise.all(["pokemon_species_names", "pokemon_forms", "pokemon_form_names"].map(async (table) => (await fetch(`https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/${table}.csv`)).text()));
  const french = new Map(called.split("\n").map((l) => l.split(",")).filter((l) => l[1] === "5").map(([id, , , whole = ""]) => [id, plain(whole.trim())]));
  const whole = new Map(slugs.split("\n").map((l) => l.split(",")).map(([id, slug]) => [slug, french.get(id)]));
  const by: Record<string, Map<number, string>> = { 5: new Map(), 9: new Map() };
  for (const line of csv.split("\n").slice(1)) { const [id, language, name] = line.split(","); by[language]?.set(Number(id), name); }
  return all.flatMap(({ id, altForms }) => {
    const en = by[9].get(id), fr = by[5].get(id);
    if (!en || !fr) return [];
    const forms = REGIONAL.filter(([suffix]) => altForms.some((f) => f.displayCategory === "regional" && f.slug.includes(suffix)));
    return [
      { key: String(id), id, en: word(en, forms.length ? `(?<!(?:${forms.map(([, adjective]) => adjective).join("|")}) )` : ""), fr: plain(fr) },
      ...forms.map(([suffix, adjective, land]) => ({ key: `${id}${suffix}`, id, en: word(`${adjective} ${en}`), fr: `${plain(fr)} ${land}` })),
      ...altForms.flatMap((f): Kind[] => {
        const name = f.category === "gmax" ? `${plain(fr)} Gigamax` : f.category === "primal" ? `Primo-${plain(fr)}` : whole.get(f.slug);
        return f.displayCategory === "regional" || !name || name === plain(fr) ? [] : [{ key: f.slug, id, en: word(f.displayName), fr: name, form: true }];
      }),
    ];
  });
}

const MONTHS: Record<string, number> = Object.fromEntries([
  ...["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map((m, i) => [m, i + 1]),
  ...["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"].map((m, i) => [m, i + 1]),
]);
function dayOf(text = ""): string | undefined {
  const mdy = text.match(/\{\{MDY\|(\d+)\|(\d+)\|(\d{4})/i), en = text.match(/([A-Z][a-z]+) (\d{1,2}), (\d{4})/), fr = text.match(/(\d{1,2})(?:<sup>er<\/sup>|er)? ([a-zéû]+) (\d{4})/);
  const [y, m, d] = mdy ? [mdy[3], mdy[1], mdy[2]] : en && MONTHS[en[1]] ? [en[3], MONTHS[en[1]], en[2]] : fr && MONTHS[fr[2]] ? [fr[3], MONTHS[fr[2]], fr[1]] : [];
  return y && `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
const field = (text: string, name: string) => text.match(new RegExp(`\\|\\s*${name}\\s*=\\s*([^\\n]*)`))?.[1];

// The same series on both sites: their code, ours, and how many episodes to look for.
const RUNS: [theirs: string, ours: string[], count: number][] = [
  ["EP", ["TB", "GS"], 290], ["AG", ["RS"], 200], ["DP", ["DP"], 200], ["NB", ["BW"], 150], ["XY", ["XY"], 150], ["SL", ["SM"], 150], ["LV", ["PJ"], 155], ["LH", ["PH"], 260],
];

// Partners the anime is known for, as Poképédia has them. A name that means someone else in another series has its own.
const PEOPLE: Record<string, string> = {
  Sacha: "Ash", Ondine: "Misty", Pierre: "Brock", Jacky: "Tracey", Régis: "Gary", Jessie: "Jessie", James: "James", "la Team Rocket": "Team Rocket", Flora: "May", Drew: "Drew", Harley: "Harley",
  Aurore: "Dawn", Paul: "Paul", Kenny: "Kenny", Cynthia: "Cynthia", Nando: "Nando", Iris: "Iris", Rachid: "Cilan", Niko: "Trip", Virgile: "Virgil", Jules: "Stephan",
  Lem: "Clemont", Serena: "Serena", Alain: "Alain", Liam: "Sawyer", Cornélia: "Korrina", Dianthéa: "Diantha", Martine: "Mairin",
  Kiawe: "Kiawe", Néphie: "Lana", Barbara: "Mallow", Chrys: "Sophocles", Lilie: "Lillie", Gladio: "Gladion", "Professeur Euphorbe": "Professor Kukui", Tili: "Hau", Pectorius: "Hala", Guzma: "Guzma", Margie: "Acerola", Paulie: "Hapu",
  Goh: "Goh", Chloé: "Chloe", Tarak: "Leon", Faïza: "Bea", Giovanni: "Giovanni", Delia: "Delia", Peter: "Lance", Elsa: "Lusamine", "Elsa-Mina": "Lusamine",
  Liko: "Liko", Rhod: "Roy", Dot: "Dot", Friede: "Friede", Murdoch: "Murdock", Oria: "Orla", Amethio: "Amethio", Spinel: "Spinel", Ult: "Ult", Mollie: "Mollie", Landon: "Ludlow", Menzi: "Nemona", Mashynn: "Iono", Grusha: "Grusha",
};
const OF = "(?:de la |de l'|du |des |de |d')";

// Not the Pokémon itself: its Pokédex picture, a drawing, a costume, a dream…
const NOT_IT = /Pokédex|Eyecatch|Statue|Costume|Déguis|Ballon|[Pp]eluche|Robot|Carte|Affiche|Ecran|Œuf|Poké Ball|Logo|Dessin|Hologramme|Jouet|Masque|Livre|Photo|Fresque|Gâteau|Mécha/;
const LESSER = /Pensée|Flash|[Rr]êve|Ombre|Souvenir|Imagin|Fantôme|Méga-|Gigamax|Dynamax|Évolution|Fusion|Silhouette/;

// What may follow its name in a picture of nothing but itself: whose it is. Anything else is an attack or an event.
const ONLY = new RegExp(`^(?: sauvages?| ${OF}.*)?$`, "i");

interface Picture { text: string; still: Still }

async function stills() {
  const its = new Map<string, Picture[]>(), titles = new Map<string, Still>();
  type File = { name: string; url: string; width: number };
  const add = (code: string, text: string, file: File) => {
    const still: Still = [file.url.split("/images/")[1].split("?")[0], file.width];
    if (!text) titles.set(code, still);
    else its.set(code, [...(its.get(code) ?? []), { text: plain(text), still }]);
  };
  for (const prefix of [...RUNS.map(([theirs]) => theirs), "Film", "Épisode"]) {
    for (const file of await listed<File>(POKEPEDIA, "allimages", prefix, { aiprop: "url|size" })) {
      const name = file.name.replace(/_/g, " ").replace(/\.\w+$/, "");
      const [, episode, , text] = name.match(/^(?:Épisode )?([A-Z]{2}\d{3})( - (.+))?$/) ?? [], [, film, shown] = name.match(/^Film (\d{1,2}) - (.+)$/) ?? [];
      if (episode && (text || name.length < 14)) add(episode, text ?? "", file);
      else if (film) add(`MS${film.padStart(3, "0")}`, shown, file);
    }
  }
  // The posters of the films.
  const films = await sources(POKEPEDIA, Array.from({ length: 30 }, (_, i) => `Film ${i + 1}`)), posters = new Map<string, string>();
  for (const [title, page] of films) {
    const poster = field(page, "image")?.replace(/[\u200e\u200f]/g, "").replace(/\|.*|\{\{!\}\}.*/, "").trim();
    if (poster) posters.set(`Fichier:${poster}`, `MS${title.slice(5).padStart(3, "0")}`);
  }
  const { query } = await ask(POKEPEDIA, { titles: [...posters.keys()].join("|"), prop: "imageinfo", iiprop: "url|size" });
  const asked = new Map((query.normalized as { from: string; to: string }[] | undefined ?? []).map(({ from, to }) => [to, from]));
  for (const { title, imageinfo } of query.pages as { title: string; imageinfo?: File[] }[]) {
    const code = posters.get(title) ?? posters.get(asked.get(title) ?? "");
    if (code && imageinfo) titles.set(code, [imageinfo[0].url.split("/images/")[1].split("?")[0], imageinfo[0].width]);
  }
  return { its, titles };
}

/** Which picture shows it best, and in how many it is. */
function picturesOf(kind: Kind, regional: string[], pictures: Picture[] = []) {
  const there = word(kind.fr), shown = pictures.filter(({ text }) => text.match(there) && !NOT_IT.test(text) && !regional.some((r) => text.includes(r)));
  const cost = ({ text }: Picture) => (text.startsWith(kind.fr) ? 0 : 60) + (LESSER.test(text.replace(kind.fr, "")) ? 100 : 0) + (/ et |, /.test(text) ? 25 : 0) + (ONLY.test(text.slice(kind.fr.length)) ? 0 : 40) + text.length / 4;
  return { count: shown.length, best: shown.sort((a, b) => cost(a) - cost(b))[0]?.still };
}

async function main() {
  const pokemon = read<PokemonSummary[]>("pokemon-data.json"), kinds = await names(pokemon);
  const [stories, dates, { its, titles }] = await Promise.all([
    (async () => {
      const codes = [...new Set(RUNS.flatMap(([, ours]) => ours)), "MS"], pages: string[] = [];
      for (const code of codes) for (const { title } of await listed<{ title: string }>(FANDOM, "allpages", code, { apfilterredir: "nonredirects" })) {
        if (new RegExp(`^${code}\\d{3}: [^/]+$`).test(title) || new RegExp(`^${code}\\d{3}: .*/`).test(title) && !/\/(Gallery|Transcript|East|Inter)/.test(title)) pages.push(title);
      }
      return sources(FANDOM, pages);
    })(),
    (async () => {
      const found = new Map<string, string>();
      for (const [theirs, , count] of RUNS) for (const [code, page] of await sources(POKEPEDIA, Array.from({ length: count }, (_, i) => `${theirs}${String(i + 1).padStart(3, "0")}`))) {
        const day = dayOf(field(page, "sortieJapon"));
        if (day) found.set(code, day);
      }
      return found;
    })(),
    stills(),
  ]);

  // The same teams as in the trainers' own books.
  const owners = ownersFrom(read<Record<string, TrainerFacts>>("trainer-facts.json"), read<TrainerEntry[]>("trainer-data.json").map((t) => t.name));

  // Told apart by the day they were first shown; two on one evening by their order.
  const twins = new Map<string, string>(), byDay = new Map<string, string[]>();
  for (const [code, day] of [...dates].sort()) byDay.set(day, [...(byDay.get(day) ?? []), code]);
  const episodes = [...stories].map(([title, page]) => ({ code: title.split(": ")[0], title: title.slice(title.indexOf(": ") + 2), page, day: dayOf(field(page, "ja_air")) })).sort((a, b) => a.code.localeCompare(b.code));
  const taken = new Map<string, number>();
  for (const { code, day } of episodes) {
    if (code.startsWith("MS")) { twins.set(code, code); continue; }
    const same = byDay.get(day ?? "") ?? [], n = taken.get(day ?? "") ?? 0, ours = RUNS.find(([, o]) => o.includes(code.slice(0, 2)))![0];
    if (same[n]?.startsWith(ours)) { twins.set(code, same[n]); taken.set(day!, n + 1); }
  }
  console.log(`${episodes.length} episodes and films, ${twins.size} with pictures; ${[...its.values()].flat().length} stills`);

  const data: AdventureData = { episodes: {}, pokemon: {} };
  const scenes = new Map<string, (Scene & { score: number })[]>(), partners = new Map<string, Map<string, { n: number; cost: number; still: Still }>>();
  for (const { code, title, page, day } of episodes) {
    const twin = twins.get(code);
    if (!twin || !day) continue;
    const story = plain(page.match(/\n==\s*(?:Episode [Pp]lot|Plot|Summary|Blurb)\s*==([\s\S]*?)(?=\n==[^=]|$)/)?.[1] ?? "").replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1");
    const share = 1000 / Math.max(story.split(/\s+/).length, 500), pictures = its.get(twin);
    for (const kind of kinds) {
      const named = kind.en.test(plain(title)); kind.en.lastIndex = 0;
      const told = (story.match(kind.en) ?? []).length;
      const regional = REGIONAL.map(([, , land]) => land).filter((land) => !kind.fr.endsWith(` ${land}`));
      const { count, best } = picturesOf(kind, regional, pictures);
      const still = best ?? (!kind.form && (named || told >= (code.startsWith("MS") ? 6 : 12)) ? titles.get(twin) : undefined);
      if (!still || (!named && told < 4 && !count)) continue;
      const list = scenes.get(kind.key) ?? scenes.set(kind.key, []).get(kind.key)!;
      list.push({ ep: code, still, score: told * share + count * 3 + (named ? 30 : 0) - (best ? 0 : 8), ...(named || told * share >= 9 || count >= 5 ? { star: 1 } : {}) });
    }
    for (const { text, still } of pictures ?? []) {
      const [, fr, land, who, rest] = text.match(new RegExp(`^(.+?)(${REGIONAL.map(([, , land]) => ` ${land}`).join("|")})? ${OF}(.+?)( \\(.*\\)| .*)?$`)) ?? [];
      const kind = fr && kinds.find((k) => k.fr === fr + (land ?? "")), owner = kind && (PEOPLE[who] ?? Object.entries(PEOPLE).find(([name]) => text.slice(fr.length + (land?.length ?? 0) + 1).match(new RegExp(`^${OF}${esc(name)}(?: \\(.*\\))?$`)))?.[1]);
      if (!kind || !owner || NOT_IT.test(text) || / et |, /.test(text)) continue;
      const theirs = partners.get(kind.key) ?? partners.set(kind.key, new Map()).get(kind.key)!, had = theirs.get(owner), cost = (LESSER.test(text.replace(kind.fr, "")) ? 100 : 0) + (rest ? 20 : 0) + (code.startsWith("MS") ? 60 : 0) - Math.min(still[1], 640) / 20;
      theirs.set(owner, { n: (had?.n ?? 0) + 1, ...(had && had.cost <= cost ? { cost: had.cost, still: had.still } : { cost, still }) });
    }
    data.episodes[code] = [title.replace(/ \((?:Part|TV).*$/, (part) => (part.startsWith(" (TV") ? "" : part)), Number(day.slice(0, 4))];
  }
  for (const { key } of kinds) {
    // The best four of every series, so each region's Pokédex has something of its own.
    const seen = new Map<string, number>(), kept = (scenes.get(key) ?? []).sort((a, b) => b.score - a.score || a.ep.localeCompare(b.ep)).filter(({ ep }) => {
      const n = (seen.get(ep.slice(0, 2)) ?? 0) + 1;
      seen.set(ep.slice(0, 2), n);
      return n <= 4;
    }).slice(0, 24).map(({ ep, star, still }) => ({ ep, ...(star ? { star } : {}), still }));
    const with_: Partner[] = [...(partners.get(key) ?? [])].sort((a, b) => b[1].n - a[1].n).slice(0, 8).map(([name, { still }]) => ({ name, still }));
    const theirs = owners.get(key) ?? [];
    if (kept.length || with_.length || theirs.length) data.pokemon[key] = { ...(kept.length ? { scenes: kept } : {}), ...(with_.length ? { partners: with_ } : {}), ...(theirs.length ? { trainers: theirs } : {}) };
  }
  const used = new Set(Object.values(data.pokemon).flatMap((p) => p.scenes?.map((s) => s.ep) ?? []));
  data.episodes = Object.fromEntries(Object.entries(data.episodes).filter(([code]) => used.has(code)));
  const sum = (key: "scenes" | "partners" | "trainers") => Object.values(data.pokemon).filter((p) => p[key]?.length).length;
  if (sum("scenes") < 900 || sum("trainers") < 500) throw new Error(`Too little came back (${sum("scenes")} with episodes, ${sum("trainers")} with trainers); nothing written`);
  writeFileSync(lib("adventures.json"), `{"episodes":${JSON.stringify(data.episodes)},\n"pokemon":{\n${Object.entries(data.pokemon).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(",\n")}\n}}\n`);
  console.log(`${sum("scenes")} with episodes, ${sum("partners")} with partners, ${sum("trainers")} with trainers`);
}

main().catch((e) => { console.error(e); process.exit(1); });
