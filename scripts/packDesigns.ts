// Finds a picture of every design of a set's packs that there is no picture of yet. Each picture is looked at once: it never changes.
import sharp from "sharp";
import { designsOf, foldersIn, heart, hearts, likeness, missing, single, type PackDesign, type Pixels } from "../lib/packDesigns";
import type { PackFamily } from "../lib/packFamily";
import { lookOf, packPicture, type PackLook } from "../lib/packLook";
import { productPicture, type TcgPrices } from "../lib/tcgPrices";
import { packsOf, type TcgSet } from "../lib/tcgSets";

const REPO = "1niceroli/ptcg-assets", headers = { "User-Agent": "fan-site-data/1.0" };
/** Photos that shine too much to tell: the design each of these sets has already. */
const HAS: Record<string, RegExp> = { ecard1: /Blastoise/, col1: /Groudon/, dv1: /ray/i };
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
async function get(url: string, again = 3): Promise<Response> {
  try { const res = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) }); if (!res.ok) throw new Error(`${url}: ${res.status}`); return res; }
  catch (e) { if (!again) throw e; await wait(2000); return get(url, again - 1); }
}
/** All that is in the collection, as it is today: what is moved there later stays where it was for us. */
async function collection() {
  const { sha } = await (await get(`https://api.github.com/repos/${REPO}/commits/HEAD`)).json() as { sha: string }, at = `https://raw.githubusercontent.com/${REPO}/${sha}/`;
  const [tree, list] = await Promise.all([get(`https://api.github.com/repos/${REPO}/git/trees/${sha}?recursive=1`).then((r) => r.json() as Promise<{ tree: { path: string; sha: string }[]; truncated: boolean }>), get(`${at}README.md`).then((r) => r.text())]);
  if (tree.truncated) throw new Error("Only a part of the collection");
  return { at, marks: new Map(tree.tree.map((f) => [f.path, f.sha])), folders: foldersIn(list) };
}
async function pixels(url: string, again = 2): Promise<Pixels | undefined> {
  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
    if (!res.ok) return void console.log(`No look at ${url}: ${res.status}`);
    const { data, info } = await sharp(Buffer.from(await res.arrayBuffer())).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    return { data: new Uint8Array(data), width: info.width, height: info.height };
  } catch (e) {
    if (again) { await wait(1500); return pixels(url, again - 1); }
    console.log(`No look at ${url}: ${e}`);
  }
}

type Kept = NonNullable<TcgPrices["designs"]>;
export async function findDesigns(sets: TcgSet[], { sets: prices, looks = {}, families = {} }: Pick<TcgPrices, "sets" | "looks" | "families">, old: Kept = {}): Promise<Kept> {
  // One without a pack of its own was never sold in any.
  const { at, marks, folders } = await collection(), printed = sets.filter((s) => s.series !== "tcgp"), found = designsOf([...marks.keys()], folders, printed), sold = printed.filter((s) => prices[s.id]?.pack), out: Kept = {};
  let next = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (next < sold.length) {
      const set = sold[next++], all = found[set.id]?.filter((path) => !HAS[set.id]?.test(path)), photo = prices[set.id].family && productPicture(prices[set.id].family!, true), key = all?.map((path) => marks.get(path)).join(" ") + (photo || "") + packsOf(set, prices[set.id]);
      if (!all) { if (old[set.id]) out[set.id] = old[set.id]; continue; }
      // Nothing new since the last time.
      if (old[set.id]?.of === hash(key)) { out[set.id] = old[set.id]; continue; }
      const every = (await Promise.all(all.map(async (path) => { const src = at + path.split("/").map(encodeURIComponent).join("/"), p = await pixels(packPicture(src)), look = p && lookOf(p.data, p.width, p.height); return p && look && !look.wide ? { src, look, own: heart(p, look.box) } : undefined; }))).filter((x) => !!x), seen = single(every.map((s) => s.own)).map((i) => every[i]);
      const own = (await Promise.all(packsOf(set, prices[set.id]).filter((p) => looks[p]).map(async (p) => { const px = await pixels(p); return px && hearts(px, looks[p].box); }))).filter((x) => !!x), family = photo && families[photo], group = family && family.each.length ? await pixels(photo) : undefined;
      const has = HAS[set.id] ? [] : [...own, ...(group && family ? family.each.map((e) => hearts(group, e.box)) : [])], more = missing(has, seen.map((s) => s.own));
      out[set.id] = { of: hash(key), more: more.map((i): PackDesign => ({ src: seen[i].src, look: seen[i].look })) };
      console.log(`${set.id}: has ${has.length}, ${all.length} files, ${seen.length} designs, ${more.length} new; ${has.map((h) => seen.map((s) => likeness(h, s.own)).sort((a, b) => b - a).slice(0, 2).map((n) => n.toFixed(2)).join(">")).join(" ")}`);
    }
  }));
  return Object.fromEntries(sets.flatMap((s) => (out[s.id] ? [[s.id, out[s.id]]] : [])));
}
const hash = (s: string) => [...s].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 7).toString(36);
