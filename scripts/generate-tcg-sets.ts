// Builds lib/tcg-sets.json: every printed and Pocket set with its cards (TCGdex). Pictures it doesn't have come from
// pokemontcg.io's files on GitHub, or the newest and Pocket from Limitless. Nothing is written unless every set came.
// Run: npm run generate:tcg-sets
import { twins } from "../lib/tcgSets";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cardKey, type FullArtCard } from "../lib/fullArtCards";
import { ptcgSetId } from "../lib/tcgdexCards";
import type { RegularCards } from "../lib/regularCards";
import type { SetCard, TcgSet, TcgSets } from "../lib/tcgSets";

const API = "https://api.tcgdex.net/v2/en", PRINTED = "https://raw.githubusercontent.com/PokemonTCG/pokemon-tcg-data/master", LIMITLESS = "https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com", OUT = join(process.cwd(), "lib/tcg-sets.json");
const APP = "https://raw.githubusercontent.com/flibustier/pokemon-tcg-pocket-database/main/dist", APP_PICTURES = "https://cdn.jsdelivr.net/gh/flibustier/pokemon-tcg-pocket-database@main/dist/images";
// The packs of the app as big as it has them, made smaller on the way by an open picture service: they are two megabytes each.
const ART = "Vociferix/ptcgp-images", sharpArt = (path: string) => `https://wsrv.nl/?w=480&output=webp&q=82&url=raw.githubusercontent.com/${ART}/HEAD/${path}`;
const read = (f: string) => JSON.parse(readFileSync(join(process.cwd(), "lib", f), "utf-8"));
async function get<T>(url: string): Promise<T> {
  for (let i = 0; ; i++) {
    const res = await fetch(url, { headers: { "User-Agent": "fan-site-data/1.0" }, signal: AbortSignal.timeout(30_000) }).catch(() => null);
    if (res?.ok) return res.json() as Promise<T>;
    if (i === 3) throw new Error(`${url}: ${res?.status ?? "no answer"}`);
    await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
  }
}
async function each<A, B>(list: A[], run: (a: A) => Promise<B>, side = 8): Promise<B[]> {
  const out: B[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: side }, async () => { while (next < list.length) { const i = next++; out[i] = await run(list[i]); } }));
  return out;
}
const there = async (url: string) => (await fetch(url, { method: "HEAD", headers: { "User-Agent": "fan-site-data/1.0" }, signal: AbortSignal.timeout(20_000) }).catch(() => null))?.ok ?? false;
// "EX trainer Kit (Latias)" is "EX Trainer Kit Latias" there.
const plain = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

interface Source { id: string; name: string; releaseDate?: string; logo?: string; abbreviation?: { official?: string }; serie: { id: string; name: string }; cards: { localId: string; name: string; image?: string }[] }
interface AppSet { code: string; releaseDate: string; name: { en: string }; packs?: string[] }
interface AppCard { set: string; number: number; name: string }
interface Other { id: string; name: string; images: { logo: string } }

async function main() {
  const [list, others, appSets, appCards, files, art] = await Promise.all([
    get<{ id: string }[]>(`${API}/sets`), get<Other[]>(`${PRINTED}/sets/en.json`), get<Record<string, AppSet[]>>(`${APP}/sets.json`), get<AppCard[]>(`${APP}/cards.min.json`),
    // Which logos and packs there are pictures of. Without the list there are just none.
    get<{ tree: { path: string }[] }>("https://api.github.com/repos/flibustier/pokemon-tcg-pocket-database/git/trees/main?recursive=1").then((t) => t.tree.map((f) => f.path.replace("dist/images/", "")), () => [] as string[]),
    get<{ tree: { path: string; size?: number }[] }>(`https://api.github.com/repos/${ART}/git/trees/HEAD?recursive=1`).then((t) => t.tree.filter((f) => f.path.startsWith("packs/art/")), () => []),
  ]);
  if (list.length < 200) throw new Error(`Only ${list.length} sets came back`);
  const sources = (await each(list, ({ id }) => get<Source>(`${API}/sets/${encodeURIComponent(id)}`))).filter((s) => s.cards.length);
  // The app's sets are listed sooner by a database of the app alone, and its promos are more complete.
  const app = Object.values(appSets).flat().map((s) => ({ ...s, id: s.code.replace("PROMO-", "P-"), cards: appCards.filter((c) => c.set === s.code) })).filter((s) => s.cards.length);
  for (const s of app) {
    let own = sources.find((x) => x.serie.id === "tcgp" && x.id === s.id);
    if (!own) sources.push(own = { id: s.id, name: s.name.en, releaseDate: s.releaseDate, serie: { id: "tcgp", name: "Pokémon TCG Pocket" }, cards: [] });
    const have = new Set(own.cards.map((c) => Number(c.localId)));
    for (const c of s.cards) if (!have.has(c.number)) own.cards.push({ localId: String(c.number).padStart(3, "0"), name: c.name });
  }
  // "Extradimensional.webp" is the pack of Extradimensional Crisis.
  const packs = files.filter((f) => /^packs\/.+\.webp$/.test(f)).sort((a, b) => b.length - a.length);
  const packOf = (name: string) => packs.find((f) => `${plain(name)} `.startsWith(`${plain(f.slice(6, -5))} `)) ?? packs.find((f) => `${plain(f.slice(6, -5))} `.startsWith(`${plain(name)} `));
  /** The big one of the same pack. The few that are tiny there are better where they were. */
  const artOf = (id: string, name: string, only: boolean) => {
    const own = art.filter((f) => f.path.startsWith(`packs/art/${id}/`)), file = own.find((f) => ` ${plain(name)}`.endsWith(` ${plain(f.path.split("/").pop()!.slice(0, -4))}`)) ?? (only && own.length === 1 ? own[0] : undefined);
    return file && (file.size ?? 0) > 70_000 ? [sharpArt(file.path)] : undefined;
  };
  const appPicture = (file: string | undefined) => (file ? [`${APP_PICTURES}/${file.split("/").map(encodeURIComponent).join("/")}`] : []);
  const before = existsSync(OUT) ? (JSON.parse(readFileSync(OUT, "utf-8")) as TcgSets).sets : [], drawn = new Set(before.flatMap((s) => s.cards.flatMap((c) => c[2] || [])));
  const twin = (s: Source) => others.find((o) => o.id === ptcgSetId(s.id)) ?? others.find((o) => plain(o.name) === plain(s.name));
  const { top } = read("regular-cards.json") as RegularCards, full = Object.values(read("full-art-cards.json") as Record<string, FullArtCard[]>).flat();
  const sets = await each(sources, async (s): Promise<TcgSet> => {
    const pocket = s.serie.id === "tcgp", other = pocket ? undefined : twin(s), gaps = s.cards.some((c) => !c.image);
    const theirs = gaps && other ? await get<{ number: string; name: string; images: { small: string } }[]>(`${PRINTED}/cards/en/${other.id}.json`).catch(() => []) : [];
    const pictures = twins(s.cards.map((c) => ({ number: c.localId, name: c.name })), theirs);
    const short = s.abbreviation?.official;
    // Two sets can share their short name; the smaller one's numbers are other cards there.
    const mine = !sources.some((o) => o !== s && o.abbreviation?.official === short && o.cards.length > s.cards.length);
    const cards = await each(s.cards, async (c): Promise<SetCard> => {
      if (c.image) return [c.localId, c.name];
      const known = pictures[s.cards.indexOf(c)]?.images.small;
      if (known) return [c.localId, c.name, known];
      const url = pocket ? `${LIMITLESS}/pocket/${s.id}/${s.id}_${c.localId}_EN_SM.webp` : short && mine && `${LIMITLESS}/tpci/${short}/${short}_${c.localId}_R_EN_SM.png`;
      return [c.localId, c.name, url && (drawn.has(url) || await there(url)) ? url : ""];
    });
    const logo = s.logo ? `${s.logo}.webp` : pocket ? appPicture(files.find((f) => f === `sets/LOGO_expansion_${s.id}_en_US.webp`))[0] : other?.images.logo, day = s.releaseDate ?? "";
    const set: TcgSet = { id: s.id, name: s.name, series: s.serie.id, day, ...(logo ? { logo } : {}), cards: cards.sort((a, b) => a[0].localeCompare(b[0], "en", { numeric: true })) };
    // The app's best are its illustrations; the printed ones' are what people look for most.
    if (!pocket && top[s.id]?.length) set.top = top[s.id];
    if (pocket) {
      const key = `pocket-${s.id.toLowerCase()}-`, best = full.filter((c) => c.scene && cardKey(c.url).startsWith(key)).map((c) => Number(cardKey(c.url).slice(key.length)));
      const own = [...new Set(best)].map((n) => set.cards.find((c) => Number(c[0]) === n)).filter((c) => c && c[2] !== "").slice(0, 3).map((c) => c![0]);
      if (own.length === 3) set.top = own;
      const packed = [...new Set((app.find((x) => x.id === s.id)?.packs ?? []).flatMap((name, _, all) => artOf(s.id, name, all.length === 1) ?? appPicture(packOf(name))))];
      if (packed.length) set.packs = packed;
    }
    return set;
  });
  if (sets.length < before.length * 0.98) throw new Error(`${sets.length} sets, down from ${before.length}`);
  const series = [...new Map(sources.map((s) => [s.serie.id, { id: s.serie.id, name: s.serie.name }])).values()], all = sets.flatMap((s) => s.cards);
  writeFileSync(OUT, `${JSON.stringify({ series, sets } satisfies TcgSets)}\n`);
  console.log(`${sets.length} sets, ${all.length} cards, ${all.filter((c) => c[2] === "").length} without a picture, ${sets.filter((s) => !s.logo).length} without a logo (${sets.filter((s) => !s.logo).map((s) => s.name).join(", ")})`);
}

main().catch((e) => { console.error(e); process.exit(1); });
