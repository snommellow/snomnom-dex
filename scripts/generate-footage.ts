// Scenes out of the anime for the films of the best cards. Run: npm run generate:footage
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { cardActs } from "../lib/cardActs";
import { photosOf } from "../lib/sceneArt";
import { newness, sceneOf, shotOf, skipped, type Shot } from "../lib/footage";

const OUT = join(process.cwd(), "lib/footage.json"), headers = { "User-Agent": "fan-site-data/1.0" }, wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
let turn: Promise<unknown> = Promise.resolve();
async function ask(site: string, query: Record<string, string>, again = 3): Promise<Record<string, unknown> & { continue?: Record<string, string> }> {
  // One at a time, and with a pause: these are small wikis.
  await (turn = turn.then(() => wait(1500)));
  try { const res = await fetch(`${site}?${new URLSearchParams({ action: "query", format: "json", formatversion: "2", ...query })}`, { headers, signal: AbortSignal.timeout(30_000) }); if (!res.ok) throw new Error(String(res.status)); return await res.json(); }
  catch (e) { if (!again) throw e; await wait(/429/.test(String(e)) ? 25_000 : 1500); return ask(site, query, again - 1); }
}
interface File { name: string; width: number; height: number; url: string }
async function filesOf(french: string, english: string): Promise<File[]> {
  const out: File[] = [];
  let next: Record<string, string> | undefined = {};
  while (next) { const a = await ask("https://www.pokepedia.fr/api.php", { generator: "images", titles: french, gimlimit: "500", prop: "imageinfo", iiprop: "url|size", ...next }); for (const p of (a.query as { pages?: { title: string; imageinfo?: File[] }[] })?.pages ?? []) { const x = p.imageinfo?.[0]; if (x) out.push({ ...x, name: p.title.replace(/^[^:]+:/, "") }); } next = a.continue; }
  for (const start of [english, `Mega ${english}`, `Alolan ${english}`, `Galarian ${english}`, `Primal ${english}`]) {
    next = {};
    while (next) { const a = await ask("https://pokemon.fandom.com/api.php", { list: "allimages", aiprefix: start.replace(/ /g, "_"), ailimit: "500", aiprop: "url|size", ...next }); out.push(...((a.query as { allimages?: File[] })?.allimages ?? [])); next = a.continue; }
  }
  return [...new Map(out.map((f) => [f.url, f])).values()];
}
/** Under any name, out of all pages that speak of it: many are called after whose it is (Guzma_Golisopod). */
async function mentioned(english: string, dull: Set<string>, people: Set<string>): Promise<File[]> {
  const out: File[] = [], all = new Set([english]);
  let more: Record<string, string> | undefined = {};
  while (more && all.size < 3000) { const a = await ask("https://pokemon.fandom.com/api.php", { list: "backlinks", bltitle: english, blnamespace: "0", bllimit: "500", ...more }); for (const x of (a.query as { backlinks?: { title: string }[] })?.backlinks ?? []) all.add(x.title); more = a.continue; }
  // Those of people, not of other Pokémon, attacks and games.
  const titles = [...all].filter((t) => t === english || (!dull.has(t.toLowerCase()) && !/Trading|TCG|List of|Pok[eé]mon|Pok[eé]dex|\(move\)|\(TCG|[Rr]oute|Generation|^[A-Z]{2}\d+|Ability|City|Town|Tower|Cave|Island|Gym/.test(t))).sort((a, b) => Number(people.has(b)) - Number(people.has(a))).slice(0, 100);
  for (let i = 0; i < titles.length; i += 50) {
    let next: Record<string, string> | undefined = {};
    for (let n = 0; next && n < 5; n++) { const a = await ask("https://pokemon.fandom.com/api.php", { generator: "images", titles: titles.slice(i, i + 50).join("|"), gimlimit: "500", prop: "imageinfo", iiprop: "url|size", ...next }); for (const p of (a.query as { pages?: { title: string; imageinfo?: File[] }[] })?.pages ?? []) { const x = p.imageinfo?.[0], name = p.title.replace(/^[^:]+:/, ""); if (x && name.includes(english)) out.push({ ...x, name: name.replace(/ /g, "_") }); } next = a.continue; }
  }
  return out;
}
/** A few dots of it: enough to see whether there is something on it, and whether two are the same scene. */
async function look(url: string): Promise<number[] | undefined> {
  try {
    const small = /nocookie/.test(url) ? url.replace(/\/revision\/latest.*$/, "/revision/latest/scale-to-width-down/160") : url.replace(/\/images\/(.*\/([^/]+))$/, "/images/thumb/$1/160px-$2"), res = await fetch(small, { headers, signal: AbortSignal.timeout(20_000) }), from = res.ok ? res : await fetch(url, { headers });
    return [...await sharp(Buffer.from(await from.arrayBuffer())).flatten({ background: "#fff" }).resize(16, 9, { fit: "fill" }).removeAlpha().raw().toBuffer()];
  } catch { return undefined; }
}
const good = (dots: number[]) => {
  const l = Array.from({ length: 144 }, (_, i) => dots[i * 3] * .3 + dots[i * 3 + 1] * .59 + dots[i * 3 + 2] * .11), mean = l.reduce((a, b) => a + b, 0) / 144, spread = Math.sqrt(l.reduce((a, b) => a + (b - mean) ** 2, 0) / 144), rich = Array.from({ length: 144 }, (_, i) => Math.max(...dots.slice(i * 3, i * 3 + 3)) - Math.min(...dots.slice(i * 3, i * 3 + 3))).reduce((a, b) => a + b, 0) / 144;
  return mean > 52 && mean < 215 && spread > 22 && rich > 26;
};
const far = (a: number[], b: number[]) => a.reduce((n, x, i) => n + Math.abs(x - b[i]), 0) / a.length;
async function main() {
  const old = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf-8")) as Record<string, Shot[]> : {}, moves = Object.fromEntries(Object.entries(JSON.parse(readFileSync(join(process.cwd(), "lib/moves.json"), "utf-8")) as Record<string, [string]>).map(([n, [type]]) => [n.replace(/-/g, " "), type]));
  const csv = (await (await fetch("https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon_species_names.csv")).text()).split("\n").map((l) => l.split(",")), names = (lang: string) => new Map(csv.filter((c) => c[1] === lang).map((c) => [Number(c[0]), c[2]])), french = names("5"), english = names("9");
  // Those without any. What the others have was looked at and stays.
  const best = [...cardActs()].flatMap(([set, all]) => all.filter((c) => c.act === "film").map((c) => ({ ...c, set })));
  const of = (list: typeof best) => [...new Set(list.flatMap((c): (number | string)[] => (c.who.length ? c.who.map((w) => w.id) : c.person ? [c.person] : [])))];
  const every = of(best), ids = every.filter((id) => !old[id]?.length), out: Record<string, Shot[]> = Object.fromEntries(every.flatMap((id) => (old[id] ? [[id, old[id]]] : [])));
  const pages = JSON.parse(readFileSync(join(process.cwd(), "lib/trainer-pages.json"), "utf-8")) as Record<string, [string, string]>, pokemon = new Set([...english.values()].map((n) => n.toLowerCase()));
  const dull = new Set([...pokemon, ...Object.keys(moves)]);
  let at = 0;
  await Promise.all(Array.from({ length: 2 }, async () => {
    while (at < ids.length) {
      const id = ids[at++], person = typeof id === "string" ? pages[id] : undefined, en = typeof id === "string" ? id : english.get(id)!, fr = typeof id === "string" ? person![1] : french.get(id)!;
      try {
        const found = [...new Map([...await filesOf(fr, en), ...(person ? [] : await mentioned(en, dull, new Set(Object.values(pages).map(([p]) => p))))].map((f) => [f.url, f])).values()].filter((f) => f.width >= 960 && f.width / f.height > 1.6 && f.width / f.height < 1.92).flatMap((f) => { const shot = person ? sceneOf(f.name, en, fr.replace(/ \(.*$/, ""), pokemon, moves) : shotOf(f.name, en, moves) ?? shotOf(f.name, fr, moves); return shot ? [{ ...shot, url: f.url, name: f.name }] : []; }).sort((a, b) => newness(b.name) - newness(a.name));
        // Not what is among its own pictures already, and so many of each kind, of every form it has.
        const kept: { shot: Shot; dots: number[] }[] = [], count = new Map<string, number>(), known = (await Promise.all((typeof id === "string" ? [] : photosOf(id, "anime")).map((p) => look(p.url)))).filter((d) => !!d);
        for (const { name, ...shot } of found) {
          if (skipped(name)) continue;
          const kind = `${shot.form ?? ""} ${shot.move ? "move" : ""}`;
          if ((count.get(kind) ?? 0) >= 4) continue;
          const dots = await look(shot.url);
          if (!dots || !good(dots) || [...known, ...kept.map((k) => k.dots)].some((d) => far(d, dots) < 17)) continue;
          kept.push({ shot, dots }); count.set(kind, (count.get(kind) ?? 0) + 1);
        }
        const had = out[id] ?? [];
        out[id] = [...had, ...kept.map((k) => k.shot).filter((k) => !had.some((h) => h.url === k.url))];
      } catch (e) { console.log(`${en}: ${e}`); }
    }
  }));
  writeFileSync(OUT, `{\n${Object.entries(out).map(([id, s]) => `"${id}": ${JSON.stringify(s)}`).join(",\n")}\n}\n`);
  console.log(`${Object.keys(out).length} Pokémon, ${Object.values(out).flat().length} scenes; none of ${Object.entries(out).filter(([, s]) => !s.length).map(([id]) => english.get(Number(id)) ?? id).join(", ")}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
