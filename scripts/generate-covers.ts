// Fills in lib/scenes-game.json and lib/scenes-anime.json: the picture on the first page of every Pokémon's book, and of its
// forms (by slug), from
// Poképédia. Who has a photo gets a still as well, for who would rather see the anime. Only looks for Pokémon that have none yet, by the rules in lib/covers.ts, so a new Pokémon gets one by itself
// and those picked by eye stay as they are. One without a good picture keeps showing where it lives.
// Stops without touching the files when the site can't be reached.
// Run: npm run generate:covers
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Found, formPhotosIn, formStill, GO_ART, goArt, ownWords, photoIn, soloStill, stillsOf } from "../lib/covers";
import { LANDS, landOf } from "../lib/lands";
import type { PokemonSummary } from "../lib/pokeapi";
import { ask, POKEPEDIA } from "../lib/wikis";

const lib = (file: string) => join(process.cwd(), "lib", file);
const read = <T>(file: string) => JSON.parse(readFileSync(lib(file), "utf-8")) as T;
const write = (file: string, data: Record<string, unknown>) => writeFileSync(lib(file), `{\n${Object.entries(data).map(([id, v]) => `${JSON.stringify(id)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`);

interface Page { title: string; categories?: { title: string }[]; imageinfo?: { url: string; width: number; height: number }[] }
interface Answer { query?: { pages?: Page[] | Record<string, Page>; allcategories?: { category?: string; "*"?: string }[]; allimages?: { name: string; url: string; width: number; height: number }[] }; continue?: Record<string, string> }
const path = (url: string) => url.split("/images/")[1];

async function all(params: Record<string, string>): Promise<Answer[]> {
  const answers: Answer[] = [];
  for (let more: Record<string, string> | undefined = {}; more;) {
    const a = await ask(POKEPEDIA, { ...params, ...more }) as unknown as Answer;
    answers.push(a);
    more = a.continue;
  }
  return answers;
}

const stills = (french: string) => filesIn(stillsOf(french));
async function filesIn(category: string): Promise<Found[]> {
  const files = new Map<string, Found>();
  for (const a of await all({ generator: "categorymembers", gcmtitle: category, gcmtype: "file", gcmlimit: "100", prop: "imageinfo|categories", iiprop: "url|size", cllimit: "500" })) {
    for (const p of Object.values(a.query?.pages ?? {})) {
      const f = files.get(p.title) ?? { file: p.title.replace(/^Fichier:/, ""), url: "", width: 0, height: 0, about: [] };
      const [img] = p.imageinfo ?? [];
      if (img) Object.assign(f, { url: path(img.url), width: img.width, height: img.height });
      f.about.push(...(p.categories ?? []).map((c) => c.title.replace(/^Catégorie:/, "")));
      files.set(p.title, f);
    }
  }
  return [...files.values()].filter((f) => f.url);
}

async function main() {
  const pokemon = read<PokemonSummary[]>("pokemon-data.json"), game = read<Record<string, string>>("scenes-game.json"), anime = read<Record<string, [string, number, number?, number?]>>("scenes-anime.json");
  // Looked at and turned down.
  const skip = read<string[]>("scenes-skip.json");
  const pictures = (await all({ list: "allimages", aiprefix: "Pokédex_", ailimit: "500", aiprop: "url|size" })).flatMap((a) => a.query?.allimages ?? []).map((f) => ({ file: f.name, url: path(f.url), width: f.width, height: f.height, about: [] }));
  const photos = photoIn(pictures);
  if (Object.keys(photos).length < 500) throw new Error(`Only ${Object.keys(photos).length} photos. Were they renamed?`);
  let added = 0;
  for (const { id } of pokemon) if (!game[id] && photos[id]) { game[id] = photos[id]; added++; }

  const [species, forms, formNames] = await Promise.all(["pokemon_species_names", "pokemon_forms", "pokemon_form_names"].map(async (table) => {
    const res = await fetch(`https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/${table}.csv`);
    if (!res.ok) throw new Error(`${table}: ${res.status}`);
    return (await res.text()).trim().split("\n").map((l) => l.split(","));
  }));
  const french = new Map(species.filter(([, language]) => language === "5").map(([id, , name]) => [Number(id), name]));
  const events = await filesIn(GO_ART), used = () => [...skip, ...Object.values(anime).map(([url]) => url)];
  const queue = pokemon.filter((p) => !anime[p.id]), none: string[] = [], found: string[] = [];
  await Promise.all(Array.from({ length: 3 }, async () => {
    for (let p = queue.shift(); p; p = queue.shift()) {
      const name = french.get(p.id), still = name && (soloStill(await stills(name), name, used()) ?? (game[p.id] ? null : goArt(events, name, used())));
      if (still) { anime[p.id] = [still, 50]; found.push(p.name); } else if (!game[p.id]) none.push(p.name);
    }
  }));

  // The forms. Some have stills listed under their own name, the others are among those of their Pokémon.
  const plain = (s = "") => s.replaceAll("’", "'");
  const named = new Map(formNames.filter(([, language]) => language === "5").map(([id, , form, whole]) => [id, [plain(form), plain(whole)]]));
  const calls = new Map(forms.map(([id, slug]) => [slug, named.get(id) ?? ["", ""]]));
  const listed = new Set((await all({ list: "allcategories", acprefix: "Image de dessin animé représentant ", aclimit: "500" })).flatMap((a) => a.query?.allcategories ?? []).map((c) => (c.category ?? c["*"] ?? "").replace("Image de dessin animé représentant ", "")));
  const formPhotos = formPhotosIn(pictures), bare: string[] = [], given: string[] = [], shared = new Map<string, Promise<Found[]>>();
  const line = pokemon.flatMap((p) => p.altForms.map((f) => ({ p, f }))).filter(({ f }) => !anime[f.slug]);
  await Promise.all(Array.from({ length: 3 }, async () => {
    for (let next = line.shift(); next; next = line.shift()) {
      const { p, f } = next, base = french.get(p.id);
      if (!base) continue;
      const [form, whole] = calls.get(f.slug) ?? ["", ""], land = landOf(f.slug), words = ownWords(`${form} ${whole}`, base);
      const photo = !game[f.slug] && formPhotos.find((x) => x.id === p.id && !Object.values(game).includes(x.url) && (land ? LANDS[land][1].endsWith(x.called) : ownWords(x.called, base).every((w) => words.includes(w))));
      if (photo) { game[f.slug] = photo.url; given.push(f.slug); }
      const tag = [whole, f.category === "mega" && `Méga-${base}`, f.category === "gmax" && `${base} Gigamax`, f.category === "primal" && `Primo-${base}`].find((n) => n && listed.has(n)) || null;
      const from = tag ?? base;
      if (!shared.has(from)) shared.set(from, stills(from));
      const still = formStill(await shared.get(from)!, from, tag ? null : ownWords(form || whole, base), skip)
        ?? (game[f.slug] ? null : goArt(events, [whole, f.category === "mega" && `Méga-${base}`, f.category === "gmax" && `${base} Gigamax`].find((n) => n && n !== base) || " ", used()));
      if (still && !Object.values(anime).some(([url]) => url === still)) { anime[f.slug] = [still, 50]; given.push(f.slug); } else if (!game[f.slug]) bare.push(f.slug);
    }
  }));
  write("scenes-game.json", game);
  write("scenes-anime.json", anime);
  console.log(`${added} new photos, ${found.length} new stills${found.length ? ` (${found.join(", ")})` : ""}, ${none.length} show where they live (${none.join(", ")})`);
  console.log(`Forms: ${given.length} new, ${bare.length} show where they live (${bare.join(", ")})`);
}

if (process.argv[1]?.endsWith("generate-covers.ts")) main().catch((e) => { console.error(e); process.exit(1); });
