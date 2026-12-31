// Towns and roads of the games that were drawn in dots, for the shops of the sets of their time. They don't change any more: this is only
// to be run again when more is wanted. Run: npm run generate:game-maps
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import type { GameMap } from "../lib/shopGame";

const headers = { "User-Agent": "fan-site-data/1.0" }, bare = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\(.*?\)|[^a-z0-9]+/g, " ").trim();
const GAMES: Record<string, [region: string, ends: RegExp]> = { RB: ["de Kanto", / RBJ?$/], GS: ["de Johto", / OAC?$/], RS: ["de Hoenn", / (RSE|RS|E)$/], FRLG: ["de Kanto", / RFVF$/], DP: ["de Sinnoh", / DP$/], Pt: ["de Sinnoh", / Pt$/], HGSS: ["de Johto", / HGSS$/], BW: ["d'Unys", / NB$/], B2W2: ["d'Unys", / N2B2$/] };
/** What a Super Game Boy made of the towns that are named after a colour. */
const TINTS: Record<string, string> = { "Bourg Palette": "#b08ad8", Jadielle: "#5fbf4a", Argenta: "#9aa0a8", Azuria: "#4a8ee0", "Carmin sur Mer": "#ee8a30", Lavanville: "#a070d0", Céladopole: "#46b878", Parmanie: "#e87ab0", Safrania: "#e0b020", "Cramois'Île": "#e05040" };
/** With names written on them. */
const NOT = /^(Maillard|Ogoesse|Volucité|Méanville|Port Yoneuve|Parsemille|Papeloa|Flocombe|Pont Sagi\S*|Janusia) NB/;
type Page = { title: string; images?: { title: string }[]; imageinfo?: { url: string; width: number; height: number }[] };
type Answer = { query?: { pages: Page[] }; continue?: Record<string, string> };
async function ask(query: Record<string, string>, again = 4): Promise<Answer> {
  try { const res = await fetch(`https://www.pokepedia.fr/api.php?${new URLSearchParams({ action: "query", format: "json", formatversion: "2", ...query })}`, { headers, signal: AbortSignal.timeout(40_000) }); if (!res.ok) throw new Error(String(res.status)); return await res.json(); }
  catch (e) { if (!again) throw e; await new Promise((r) => setTimeout(r, 2500)); return ask(query, again - 1); }
}
/** Filled to its edges, instead of a shape on nothing. */
async function whole(url: string, grey: boolean): Promise<boolean> {
  const { data, info } = await sharp(Buffer.from(await (await fetch(url, { headers })).arrayBuffer())).ensureAlpha().resize(64, 64, { fit: "fill", kernel: "nearest" }).raw().toBuffer({ resolveWithObject: true });
  let empty = 0; const dots = info.width * info.height;
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] < 200 || Math.max(data[i], data[i + 1], data[i + 2]) < 9) empty++;
  // White along a whole edge is paper.
  let paper = 0; for (let i = 0; i < 64; i++) for (const at of [i, 63 * 64 + i, i * 64, i * 64 + 63]) if (Math.min(data[at * 4], data[at * 4 + 1], data[at * 4 + 2]) > 252) paper++;
  return empty / dots < (grey ? .4 : .01) && (grey || paper < 20);
}
async function main() {
  const found: Record<string, [file: string, page: string][]> = {}, seen = new Set<string>();
  await Promise.all([...new Set(Object.values(GAMES).map(([r]) => r))].map(async (region) => {
    let next: Record<string, string> | undefined = {};
    while (next) {
      const a: Answer = await ask({ generator: "categorymembers", gcmtitle: `Catégorie:Lieu ${region}`, gcmlimit: "50", prop: "images", imlimit: "500", ...next });
      for (const p of a.query?.pages ?? []) for (const { title } of p.images ?? []) for (const [code, [of, ends]] of Object.entries(GAMES)) {
        const file = title.replace(/^[^:]+:/, ""), name = file.replace(/\.\w+$/, "");
        if (of === region && ends.test(name) && !NOT.test(name) && bare(name.replace(ends, "")) === bare(p.title) && !seen.has(code + bare(p.title))) { seen.add(code + bare(p.title)); (found[code] ??= []).push([file, p.title]); }
      }
      next = a.continue;
    }
  }));
  const out: Record<string, GameMap[]> = {};
  for (const code of Object.keys(GAMES)) {
    const files = found[code] ?? [], maps: (GameMap | undefined)[] = [];
    for (let i = 0; i < files.length; i += 50) {
      const part = files.slice(i, i + 50), { query } = await ask({ prop: "imageinfo", iiprop: "url|size", titles: part.map(([f]) => `Fichier:${f}`).join("|") }), by = new Map(query?.pages.map((p) => [p.title.replace(/^[^:]+:/, ""), p.imageinfo?.[0]]));
      maps.push(...(await Promise.all(part.map(async ([file, page]): Promise<GameMap | undefined> => { const x = by.get(file.replace(/_/g, " ")); if (!x || x.width < 300 || x.height < 250 || x.width > 1100 || x.width / x.height < .8 || x.width / x.height > 2.4 || !(await whole(x.url, code === "RB").catch(() => false))) return; return { src: x.url.replace(/^.*\/images\//, ""), w: x.width, h: x.height, ...(code === "RB" ? { tint: TINTS[page] ?? "#5fbf4a" } : {}) }; }))));
    }
    out[code] = maps.filter((m) => !!m);
    console.log(code, out[code].length, out[code].map((m) => decodeURIComponent(m.src.split("/").pop()!)).join(" "));
  }
  writeFileSync(join(process.cwd(), "lib/game-maps.json"), `${JSON.stringify(out, null, 1)}\n`);
}
main().catch((e) => { console.error(e); process.exit(1); });
