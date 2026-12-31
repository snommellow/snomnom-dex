// What stands about in the card shops: things out of the bag of each generation, and the common little Pokémon one meets there.
// What there was when is in the games' own lists, so that nothing stands in a shop that is older than it.
// Run: npm run generate:shop-decor
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import type { Entry } from "../lib/portraits";
import { sorted, type Decor } from "../lib/shopDecor";
import { oldDecor } from "./oldDecor";

const lib = join(process.cwd(), "lib"), DATA = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/", TREE = "https://api.github.com/repos/PokeAPI/sprites/git/trees/master:sprites/items?recursive=1";
const ICONS = "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/items/", COLLAB = "https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/", SHEETS = "https://cdn.jsdelivr.net/gh/PMDCollab/SpriteCollab@master/sprite/";
/** What somebody would put down in a shop: no keys, letters, machines or data cards. */
const KINDS = new Set(["standard-balls", "special-balls", "apricorn-balls", "healing", "status-cures", "revival", "pp-recovery", "vitamins", "stat-boosts", "spelunking", "evolution", "collectibles", "loot", "medicine", "species-candies", "nature-mints", "tera-shard", "mega-stones", "z-crystals", "effort-drop", "in-a-pinch", "picky-healing", "type-protection", "baking-only", "curry-ingredients", "picnic", "sandwich-ingredients", "held-items", "scarves", "memories", "jewels", "plates"]);
const HERE = { headers: { "User-Agent": "fan-site-data/1.0" } };
async function get(url: string): Promise<Response> {
  for (let i = 0; ; i++) { const res = await fetch(url, HERE).catch(() => undefined); if (res?.ok) return res; if (i > 2 || res?.status === 404) throw new Error(`${url}: ${res?.status ?? "no answer"}`); await new Promise((r) => setTimeout(r, 1500 * (i + 1))); }
}
const rows = async (name: string) => { const [head, ...all] = (await (await get(`${DATA}${name}.csv`)).text()).trim().split("\n").map((l) => l.split(",")); return all.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), r[i]?.trim() ?? ""]))); };
async function pool<A, B>(all: A[], work: (a: A) => Promise<B>): Promise<B[]> { const out: B[] = []; let at = 0; await Promise.all(Array.from({ length: 14 }, async () => { while (at < all.length) { const i = at++; out[i] = await work(all[i]); } })); return out; }

/** How much there is nothing in below it, of a part of a picture. */
async function below(png: Buffer, part?: { left: number; top: number; width: number; height: number }): Promise<number> {
  const { data, info } = await (part ? sharp(png).extract(part) : sharp(png)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let y = info.height - 1; y >= 0; y--) for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] > 60) return info.height - 1 - y;
  return 0;
}
async function make() {
  const [items, kinds, indices, species, pokemon, tree, tracker, people] = await Promise.all([rows("items"), rows("item_categories"), rows("item_game_indices"), rows("pokemon_species"), rows("pokemon"), get(TREE).then((r) => r.json() as Promise<{ tree: { path: string }[] }>), get(`${COLLAB}tracker.json`).then((r) => r.json() as Promise<Record<string, Entry & { sprite_files?: Record<string, boolean>; sprite_credit?: { primary: string; secondary: string[] } }>>), get(`${COLLAB}credit_names.txt`).then((r) => r.text())]);
  const files = new Set(tree.tree.map((f) => f.path)), kind = new Map(kinds.map((k) => [k.id, k.identifier])), since = new Map<string, number[]>();
  for (const i of indices) since.set(i.item_id, [...(since.get(i.item_id) ?? []), Number(i.generation_id)]);
  // Of each its picture in dots, and the large one it has.
  const wanted = items.filter((i) => since.has(i.id) && KINDS.has(kind.get(i.category_id) ?? "")).map((i) => ({ name: i.identifier, kind: kind.get(i.category_id)!, gens: [...new Set(since.get(i.id)!)].sort((a, b) => a - b) }));
  const seen = await pool(wanted, async (it) => {
    const small = [`gen5/${it.name}.png`, `${it.name}.png`].find((f) => files.has(f)), large = [`gen9/${it.name}.png`, `dream-world/${it.name}.png`, `${it.name}.png`].find((f) => files.has(f));
    const look = async (f?: string) => { if (!f) return; const png = Buffer.from(await (await get(ICONS + f)).arrayBuffer()), is = await sharp(png).metadata().catch(() => undefined); return is?.width && is.height ? { w: is.width, file: f, under: Math.round((await below(png) / is.height) * 100) } : undefined; }, [s, l] = [await look(small), await look(large)];
    return { ...it, small: s && s.w <= 32 ? s : undefined, large: l && l.w >= 48 ? l : undefined };
  });
  const words = new Map(people.split("\n").slice(1).map((l) => l.split("\t")).flatMap(([name, id]) => (name && id ? [[id.trim(), name.trim()] as const] : [])));
  // Small, and to be met everywhere: easily caught, and not grown yet.
  const tall = new Map(pokemon.filter((p) => p.is_default === "1").map((p) => [p.species_id, Number(p.height)]));
  const common = species.filter((s) => Number(s.capture_rate) >= 190 && !s.evolves_from_species_id && s.is_legendary !== "1" && s.is_mythical !== "1" && (tall.get(s.id) ?? 99) <= 6);
  const walkers = (await pool(common, async (s) => {
    const key = s.id.padStart(4, "0"), who = tracker[key];
    if (!who?.sprite_files || !("Walk" in who.sprite_files)) return;
    const xml = await get(`${SHEETS}${key}/AnimData.xml`).then((r) => r.text(), () => undefined), walk = xml?.split("<Anim>").find((a) => /<Name>Walk<\/Name>/.test(a)), n = (tag: string) => Number(walk?.match(new RegExp(`<${tag}>(\\d+)<`))?.[1]);
    const png = await get(`${SHEETS}${key}/Walk-Anim.png`).then(async (r) => Buffer.from(await r.arrayBuffer()), () => undefined), size = png && await sharp(png).metadata();
    // Eight ways to go, one below the other.
    if (!walk || !png || !size?.width || !n("FrameWidth") || size.height !== n("FrameHeight") * 8) return;
    const time = [...walk.matchAll(/<Duration>(\d+)</g)].reduce((t, m) => t + Number(m[1]), 0);
    const by = [who.sprite_credit?.primary, ...(who.sprite_credit?.secondary ?? [])].filter(Boolean).map((a) => (a === "CHUNSOFT" ? "Chunsoft" : words.get(a!) ?? "")).filter(Boolean);
    return { id: Number(s.id), gen: Number(s.generation_id), w: n("FrameWidth"), h: n("FrameHeight"), frames: Math.round(size.width / n("FrameWidth")), foot: await below(png, { left: 0, top: n("FrameHeight") * 2, width: size.width, height: n("FrameHeight") }), time, by };
  })).filter((x) => x !== undefined);
  const decor: Decor = sorted(seen, walkers), old = await oldDecor(join(process.cwd(), "public", "decor"), async (url) => Buffer.from(await (await get(url)).arrayBuffer()));
  Object.assign(decor.items, old.items);
  decor.walkers.unshift(...old.walkers);
  if (Object.keys(decor.items).length < 9 || walkers.length < 60) throw new Error("Hardly anything. Were the lists changed?");
  writeFileSync(join(lib, "shop-decor.json"), `${JSON.stringify(decor)}\n`);
  console.log(`${Object.entries(decor.items).map(([g, l]) => `${g}: ${l.length}`).join(", ")}; ${walkers.length} that walk about, of ${common.length}`);
}
make().catch((e) => { console.error(e); process.exit(1); });
