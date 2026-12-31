// Finds for every Pokémon and form the small pictures it walks with (lib/walkers.ts), and writes public/walkers.json.
// First the fans' collection of PMD sprites; whoever has no steps there yet comes from the followers of pokeemerald-expansion, cut free and put into the same order in public/walkers.
// Run: npm run generate:walkers
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import type { PokemonSummary } from "../lib/pokeapi";
import { poseIn, POSES, ROWS, type Walker, type Walkers } from "../lib/walkers";

const COLLAB = "https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/", SHEETS = "https://cdn.jsdelivr.net/gh/PMDCollab/SpriteCollab@master/sprite/", EMERALD = "https://raw.githubusercontent.com/rh-hideout/pokeemerald-expansion/master/graphics/pokemon/";
const HERE = { headers: { "User-Agent": "fan-site-data/1.0" } }, OUT = join(process.cwd(), "public", "walkers"), LIST = join(process.cwd(), "public", "walkers.json");
interface Node { name: string; sprite_files?: Record<string, boolean>; sprite_credit?: { primary: string; secondary: string[] }; subgroups: Record<string, Node> }

/** Nothing when it isn't there; anything else that goes wrong is tried again. */
async function get(url: string): Promise<Buffer | undefined> {
  for (let i = 0; ; i++) {
    const res = await fetch(url, HERE).catch(() => undefined);
    if (res?.ok) return Buffer.from(await res.arrayBuffer());
    if (res?.status === 404 || res?.status === 403) return;
    if (i > 3) throw new Error(`${url}: ${res?.status ?? "no answer"}`);
    await new Promise((r) => setTimeout(r, 1200 * (i + 1)));
  }
}
const simple = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const REGIONS = ["alola", "galar", "hisui", "paldea"], tailOf = (slug: string, name: string) => slug.replace(`${name.split("-")[0]}-`, "");
/** What a form is called in both collections. */
function calls(tail: string): string[] {
  const mega = tail.match(/mega(-[xyz])?$/)?.[0], region = REGIONS.find((r) => tail.includes(r));
  return mega ? [mega] : region && !/-/.test(tail.replace(region, "")) ? [region] : [tail, ...(region ? [`${region}-${tail.replace(region, "").replace(/^-|-$/g, "")}`, region] : []), tail.split("-")[0]];
}
const walks = (n?: Node) => !!n?.sprite_files && "Walk" in n.sprite_files;

/** Where the dots of one picture are. */
async function bodyOf(png: Buffer, part: { left: number; top: number; width: number; height: number }) {
  const { data } = await sharp(png).extract(part).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let l = part.width, r = -1, t = part.height, b = -1;
  for (let y = 0; y < part.height; y++) for (let x = 0; x < part.width; x++) if (data[(y * part.width + x) * 4 + 3] > 60) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  return r < 0 ? undefined : { w: r - l + 1, h: b - t + 1, foot: b + 1 - part.height / 2 };
}

async function make() {
  const pokemon = JSON.parse(readFileSync("lib/pokemon-data.json", "utf-8")) as PokemonSummary[], was: Walkers | undefined = existsSync(LIST) ? JSON.parse(readFileSync(LIST, "utf-8")) : undefined;
  const [tracker, people] = await Promise.all([get(`${COLLAB}tracker.json`), get(`${COLLAB}credit_names.txt`)]);
  if (!tracker || !people) throw new Error("The collection's lists didn't come.");
  const tree = JSON.parse(tracker.toString()) as Record<string, Node>, words = new Map(people.toString().split("\n").slice(1).map((l) => l.split("\t")).flatMap(([name, id]) => (name && id ? [[id.trim(), name.trim()] as const] : [])));
  const out: Walkers = { names: ["Rom Hacking Hideout", "princess-phoenix", "larryturbo", "kidkatt"], who: {}, as: {}, giants: [] }, nameOf = (name: string) => { const i = out.names.indexOf(name); return i < 0 ? out.names.push(name) - 1 : i; };
  mkdirSync(OUT, { recursive: true });

  async function fromCollab(at: string, n: Node): Promise<Walker | undefined> {
    const xml = (await get(`${SHEETS}${at}/AnimData.xml`))?.toString(), walk = xml && poseIn(xml, "Walk");
    if (!xml || !walk) return;
    const png = await get(`${SHEETS}${at}/${walk[0]}-Anim.png`), size = png && await sharp(png).metadata();
    if (!png || !size?.width || !size.height || size.height < walk[2] * 8) return;
    const body = await bodyOf(png, { left: 0, top: walk[2] * ROWS.right, width: walk[1], height: walk[2] });
    if (!body) return;
    const by = [n.sprite_credit?.primary, ...(n.sprite_credit?.secondary ?? [])].filter(Boolean).map((a) => (a === "CHUNSOFT" ? "Chunsoft" : words.get(a!) ?? "")).filter(Boolean);
    return { at, ...body, by: [...new Set(by)].map(nameOf), poses: Object.fromEntries(POSES.flatMap((p) => { const it = p in n.sprite_files! || p === "Walk" ? poseIn(xml, p) : undefined; return it ? [[p, it]] : []; })) };
  }
  /** Down, up and to the left, two steps each, on one colour. */
  async function fromEmerald(look: string, folders: string[], mega: boolean): Promise<Walker | undefined> {
    for (const folder of folders) {
      const png = await get(`${EMERALD}${folder}/overworld.png`);
      if (!png) continue;
      const { data, info: { width, height: s } } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      if (width % s || width / s < 6) continue;
      const ground = data.readUInt32BE(0);
      for (let i = 0; i < data.length; i += 4) if (data.readUInt32BE(i) === ground) data[i + 3] = 0;
      const raw = { raw: { width, height: s, channels: 4 as const } }, step = (n: number, turned: boolean) => { const p = sharp(data, raw).extract({ left: n * s, top: 0, width: s, height: s }); return (turned ? p.flop() : p).png().toBuffer(); };
      // A few aren't the same from both sides, and have two more steps for that.
      const [r, turn] = width / s >= 8 ? [6, false] : [4, true];
      const rows: [number, number, boolean][] = [[ROWS.down, 0, false], [ROWS.downRight, r, turn], [ROWS.right, r, turn], [3, r, turn], [ROWS.up, 2, false], [5, 4, false], [ROWS.left, 4, false], [ROWS.downLeft, 4, false]];
      const sheet = await sharp({ create: { width: s * 2, height: s * 8, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
        .composite((await Promise.all(rows.map(async ([row, from, turned]) => [{ input: await step(from, turned), left: 0, top: row * s }, { input: await step(from + 1, turned), left: s, top: row * s }]))).flat()).png({ palette: true }).toBuffer();
      const body = await bodyOf(sheet, { left: 0, top: s * ROWS.right, width: s, height: s });
      if (!body) continue;
      writeFileSync(join(OUT, `${look}.png`), sheet);
      return { at: look, own: 1, ...body, by: mega ? [0, 1, 2, 3] : [0], poses: { Walk: ["", s, s, [10, 10]], Idle: ["", s, s, [60]] } };
    }
  }

  interface Wanted { look: string; id: number; name: string; tail?: string }
  const all: Wanted[] = pokemon.flatMap((p) => [{ look: String(p.id), id: p.id, name: p.name }, ...p.altForms.map((f) => ({ look: f.slug, id: p.id, name: p.name, tail: tailOf(f.slug, p.name) }))]), seen = new Set<string>(), list = all.filter((w) => !seen.has(w.look) && seen.add(w.look));
  let next = 0, lost = 0;
  await Promise.all(Array.from({ length: 12 }, async () => {
    while (next < list.length) {
      const { look, id, name, tail } = list[next++], at = String(id).padStart(4, "0"), n = tree[at], file = name.split("-")[0], long = name.replaceAll("-", "_");
      try {
        let it: Walker | undefined;
        if (tail === undefined) {
          it = (walks(n) ? await fromCollab(at, n) : undefined) ?? await fromEmerald(look, [...new Set([long, name.replace(/-(male|female|[a-z]+-plumage)$/, "").replaceAll("-", "_"), file])], false);
          // In another shape than the usual one is better than not at all.
          const other = !it && Object.entries(n?.subgroups ?? {}).find(([, s]) => s.name && walks(s));
          if (other) it = await fromCollab(`${at}/${other[0]}`, other[1]);
        } else if (/gmax/.test(tail)) out.giants.push(look);
        else {
          // The name that fits best; only when that one has no steps anywhere, one that is close to it.
          const called = calls(tail), forms = Object.entries(n?.subgroups ?? {}).filter(([, s]) => s.name), like = (s: Node) => Math.max(0, ...called.map((c, i) => { const a = simple(c), b = simple(s.name); const fits = a === b ? 100 : b.length > 3 && a.startsWith(b) ? 20 + b.length : a.length > 3 && b.startsWith(a) ? 10 : 0; return fits && fits + (called.length - i) * 1000; }));
          const near = forms.filter(([, s]) => like(s)).sort((a, b) => like(b[1]) - like(a[1])), own = async (s?: [string, Node]) => (s && walks(s[1]) ? fromCollab(`${at}/${s[0]}`, s[1]) : undefined);
          it = await own(near[0]) ?? await fromEmerald(look, called.flatMap((c) => [...new Set([long, file])].map((b) => `${b}/${c.replaceAll("-", "_")}`)), /mega/.test(tail)) ?? await own(near.find(([, s]) => walks(s)));
        }
        if (it) out.who[look] = it;
      } catch (e) { lost++; if (was?.who[look]) out.who[look] = { ...was.who[look], by: was.who[look].by.map((i) => nameOf(was.names[i])) }; console.warn(`${look}: ${e}`); }
    }
  }));
  // A giant or a form without its own goes by the usual one of its kind.
  for (const { look, id, tail } of list) if (tail !== undefined && !out.who[look]) out.as[look] = String(id);
  out.who = Object.fromEntries(list.flatMap(({ look }) => (out.who[look] ? [[look, out.who[look]]] : [])));
  out.giants.sort();
  const none = pokemon.filter((p) => !out.who[p.id]);
  if (Object.keys(out.who).length < Object.keys(was?.who ?? {}).length * .97 || none.length > 60) throw new Error(`Only ${Object.keys(out.who).length}, and ${none.length} without steps. Were the collections moved?`);
  writeFileSync(LIST, `${JSON.stringify(out)}\n`);
  console.log(`${Object.keys(out.who).length} walk, ${Object.values(out.who).filter((w) => w.own).length} of them from here; ${Object.keys(out.as).length} go as their usual self, ${lost} didn't come; without steps: ${none.map((p) => p.name).join(", ") || "nobody"}`);
}
make().catch((e) => { console.error(e); process.exit(1); });
