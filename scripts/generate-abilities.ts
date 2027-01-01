// Every ability: where it is from, what the games say about it, and how it looks in them: lib/abilities.json. Run: npm run generate:abilities
// The words come from PokeAPI. The pictures are Poképédia's, called after the French name of the ability.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { AbilityBook } from "../lib/abilityDex";
import { GAMES } from "../lib/games";

const API = "https://www.pokepedia.fr/api.php", CSV = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv", OUT = join(process.cwd(), "lib/abilities.json"), headers = { "User-Agent": "fan-site-data/1.0" }, FILES = "https://www.pokepedia.fr/images/";
/** How their files say which game it is. The oldest ones only say that it is the screen of one. */
const ENDS: Record<string, string> = { RS: "RS", E: "RS", RFVF: "FRLG", DP: "DP", P: "Pt", HGSS: "HGSS", NB: "BW", N2B2: "B2W2", XY: "XY", ROSA: "ORAS", SL: "SM", USUL: "USUM", EB: "SwSh", DEPS: "BDSP", EV: "SV", Champions: "Champions" };
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/œ/g, "oe").replace(/[^a-z0-9]/g, "");

interface Answer { query?: { pages?: { title: string; imageinfo?: { url: string; width: number }[] }[]; normalized?: { from: string; to: string }[]; redirects?: { from: string; to: string }[] }; continue?: Record<string, string> }
// One at a time, and with a pause: it is a small wiki.
async function ask(query: Record<string, string>, again = 3): Promise<Answer> {
  await new Promise((done) => setTimeout(done, 1500));
  try { const res = await fetch(`${API}?${new URLSearchParams({ action: "query", format: "json", formatversion: "2", ...query })}`, { headers, signal: AbortSignal.timeout(30_000) }); if (!res.ok) throw new Error(String(res.status)); return await res.json(); }
  catch (e) { if (!again) throw e; await new Promise((done) => setTimeout(done, /429/.test(String(e)) ? 25_000 : 1500)); return ask(query, again - 1); }
}
async function table(name: string): Promise<Record<string, string>[]> {
  const res = await fetch(`${CSV}/${name}.csv`, { headers });
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  // Their words go over several lines.
  const rows: string[][] = [[]];
  for (const [, quoted, bare, end] of (await res.text()).replace(/\r/g, "").matchAll(/(?:"((?:[^"]|"")*)"|([^,\n]*))(,|\n|$)/g)) { rows[rows.length - 1].push(quoted?.replace(/""/g, '"') ?? bare); if (end !== ",") rows.push([]); }
  const [head, ...body] = rows;
  return body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((k, i) => [k, r[i]])));
}

async function main() {
  const [abilities, names, sayings, groups] = await Promise.all(["abilities", "ability_names", "ability_flavor_text", "version_groups"].map(table));
  const own = abilities.filter((a) => a.is_main_series === "1"), slug = new Map(own.map((a) => [a.id, a.identifier])), group = new Map(groups.map((g) => [g.id, g.identifier])), out: AbilityBook = {};
  for (const a of own) {
    const said = sayings.filter((s) => s.ability_id === a.id && s.language_id === "9").map((s) => ({ by: group.get(s.version_group_id)!, text: s.flavor_text.replace(/\u00ad\s*/g, "").replace(/\s+/g, " ").replace(/POKéMON/g, "Pokémon").trim() }));
    const says: [number, string][] = [];
    GAMES.forEach((g, i) => { const text = said.findLast((s) => g.groups.includes(s.by))?.text; if (text && says.at(-1)?.[1] !== text) says.push([i, text]); });
    // One that is only in Champions so far has its words.
    if (!says.length && said.length) says.push([GAMES.length, said[0].text]);
    const name = names.find((n) => n.ability_id === a.id && n.local_language_id === "9")?.name;
    if (name) out[a.identifier] = { name, gen: Number(a.generation_id), says, pics: [] };
  }

  const french = new Map(names.filter((n) => n.local_language_id === "5" && slug.has(n.ability_id)).map((n) => [plain(n.name), slug.get(n.ability_id)!]));
  const files: { title: string; path: string }[] = [], anime = new Set<string>();
  const cats = ["Image de talent", "Image de talent dans Pokémon Champions", "Image de talent dans Pokémon Ultra-Soleil et Ultra-Lune", "Image de talent dans Pokémon Épée et Bouclier", "Image de talent dans Pokémon Écarlate et Violet", "Image de dessin animé représentant un talent"];
  for (const cat of cats) {
    let next: Record<string, string> | undefined = {};
    while (next) {
      const a: Answer = await ask({ generator: "categorymembers", gcmtitle: `Catégorie:${cat}`, gcmtype: "file", gcmlimit: "500", prop: "imageinfo", iiprop: "url|size", ...next });
      for (const p of a.query?.pages ?? []) { const url = p.imageinfo?.[0]?.url, title = p.title.slice(8).replace(/\.\w+$/, ""); if (url?.startsWith(FILES)) { files.push({ title, path: url.slice(FILES.length) }); if (cat.includes("dessin animé")) anime.add(title); } }
      next = a.continue;
    }
  }
  /** "Intimidation EB", "Cap ecran Statik", "Groudon Sécheresse": the game, and the name of the ability. */
  const read = (title: string): { from: string; names: string[] } | undefined => {
    if (anime.has(title)) { const words = title.split(" "); return { from: "anime", names: words.slice(1).map((_, i) => words.slice(i + 1).join(" ")) }; }
    if (title.startsWith("Cap ecran ")) return { from: "old", names: [title.slice(10)] };
    const [, name, end] = /^(.+?) ([A-Z0-9]+|Champions)(?: .*)?$/.exec(title) ?? [];
    return name && ENDS[end] ? { from: ENDS[end], names: [name.replace(/ \(.+\)$/, "")] } : undefined;
  };
  const all = files.flatMap((f) => { const r = read(f.title); return r ? [{ ...f, ...r }] : []; });
  // Some are still called what the ability was called then: its page knows the new name.
  const old = [...new Set(all.filter((f) => f.from !== "anime" && !french.has(plain(f.names[0]))).map((f) => f.names[0]))];
  for (let i = 0; i < old.length; i += 50) {
    const { query } = await ask({ titles: old.slice(i, i + 50).join("|"), redirects: "1" }), to = new Map([...(query?.normalized ?? []), ...(query?.redirects ?? [])].map((r) => [r.from, r.to]));
    for (const name of old.slice(i, i + 50)) { let now = name; for (let n = 0; n < 3 && to.has(now); n++) now = to.get(now)!; const hit = french.get(plain(now.replace(/ \(.+\)$/, ""))); if (hit) french.set(plain(name), hit); }
  }
  const lost: string[] = [], order = [...GAMES.map((g) => g.code), "Champions"];
  for (const f of all) {
    const hit = f.names.map((n) => french.get(plain(n))).find(Boolean), to = hit && out[hit];
    if (!to) { lost.push(f.title); continue; }
    // One of each game, and a few of the anime.
    if (to.pics.filter(([from]) => from === f.from).length < (f.from === "anime" ? 3 : 1)) to.pics.push([f.from, f.path]);
  }
  const place = (from: string) => (from === "anime" ? 99 : from === "old" ? 98 : -order.indexOf(from));
  for (const a of Object.values(out)) a.pics.sort((a, b) => place(a[0]) - place(b[0]));

  const count = (all: AbilityBook) => Object.values(all).reduce((n, a) => n + a.pics.length + a.says.length, 0);
  let before: AbilityBook = {};
  try { before = JSON.parse(readFileSync(OUT, "utf-8")); } catch { /* the first time */ }
  if (count(out) < count(before) * .9) throw new Error(`Only ${count(out)} words and pictures, there were ${count(before)}`);
  writeFileSync(OUT, `{\n${Object.keys(out).sort().map((a) => `${JSON.stringify(a)}: ${JSON.stringify(out[a])}`).join(",\n")}\n}\n`);
  console.log(`${Object.keys(out).length} abilities, ${Object.values(out).filter((a) => a.pics.length).length} with pictures. Unread: ${files.filter((f) => !read(f.title)).map((f) => f.title).join(", ")}. Not known: ${lost.join(", ")}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
