// Landscapes of every region out of the anime, for the covers of the sets and their shops. Run: npm run generate:region-views
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DEX_REGIONS } from "../lib/dexRegions";
import { isView, isWide, pickViews } from "../lib/regionViews";

const OUT = join(process.cwd(), "lib/region-views.json"), headers = { "User-Agent": "fan-site-data/1.0" }, wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
/** Lands that are not a region of their own in the lists, with the one they are shown for. */
const LANDS: [french: string, of: string][] = [["Septentria", "Paldea"]];
type Page = { title: string; images?: { title: string }[]; imageinfo?: { url: string; width: number; height: number }[] };
type Answer = { query?: { pages: Page[] }; continue?: Record<string, string> };
async function ask(query: Record<string, string>, again = 4): Promise<Answer> {
  try {
    const res = await fetch(`https://www.pokepedia.fr/api.php?${new URLSearchParams({ action: "query", format: "json", formatversion: "2", ...query })}`, { headers, signal: AbortSignal.timeout(40_000) });
    if (!res.ok) throw new Error(`Poképédia: ${res.status}`);
    return await res.json();
  } catch (e) { if (!again) throw e; await wait(2500); return ask(query, again - 1); }
}
async function viewsIn(french: string): Promise<string[]> {
  const found = new Map<string, string>(), out: { page: string; path: string }[] = [];
  let next: Record<string, string> | undefined = {};
  while (next) {
    const answer: Answer = await ask({ generator: "categorymembers", gcmtitle: `Catégorie:Lieu ${/^[AEIOUYH]/.test(french) && french !== "Hisui" && french !== "Hoenn" ? "d'" : "de "}${french}`, gcmlimit: "50", prop: "images", imlimit: "500", ...next });
    for (const p of answer.query?.pages ?? []) for (const { title } of p.images ?? []) { const file = title.replace(/^[^:]+:/, ""); if (!found.has(file) && isView(file, p.title)) found.set(file, p.title); }
    next = answer.continue;
    await wait(120);
  }
  const files = [...found];
  for (let i = 0; i < files.length; i += 50) {
    const part = files.slice(i, i + 50), { query } = await ask({ prop: "imageinfo", iiprop: "url|size", titles: part.map(([f]) => `Fichier:${f}`).join("|") }), by = new Map(query?.pages.map((p) => [p.title.replace(/^[^:]+:/, ""), p.imageinfo?.[0]]));
    for (const [file, page] of part) { const x = by.get(file.replace(/_/g, " ")); if (x && isWide(x.width, x.height)) out.push({ page, path: x.url.replace(/^.*\/images\//, "") }); }
  }
  return pickViews(out);
}
async function main() {
  const old = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf-8")) as Record<string, string[]> : {};
  const csv = async (name: string) => (await (await fetch(`https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/${name}.csv`)).text()).trim().split("\n").slice(1).map((l) => l.split(","));
  const names = await csv("region_names"), english = new Map(names.filter((n) => n[1] === "9").map((n) => [n[0], n[2]])), french = new Map(names.filter((n) => n[1] === "5").map((n) => [english.get(n[0]), n[2]]));
  const all: [string, string][] = [...DEX_REGIONS.map((r): [string, string] => [french.get(r.name) ?? r.name, r.name]), ...LANDS], found: Record<string, string[]> = {};
  let i = 0;
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (i < all.length) { const [name, region] = all[i++]; const views = await viewsIn(name).catch((e) => { console.log(`${name}: ${e}`); return []; }); found[name] = views; console.log(`${name} (${region}): ${views.length}`); }
  }));
  // A page that can't be reached today takes nothing away.
  const out = Object.fromEntries(DEX_REGIONS.map((r) => { const views = all.filter(([, of]) => of === r.name).flatMap(([name]) => found[name]); return [r.name, views.length >= (old[r.name]?.length ?? 0) * 0.7 ? views : old[r.name]]; }));
  writeFileSync(OUT, `${JSON.stringify(out, null, 1)}\n`);
}
main().catch((e) => { console.error(e); process.exit(1); });
