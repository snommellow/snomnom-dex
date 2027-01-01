// Builds lib/tcg-prices.json: what every printed card goes for, with a picture of each set's booster pack, from TCGplayer's
// lists as TCGCSV puts them out once a day. And how rare every card of the Pocket app is, which can't be bought.
// Nothing is written unless nearly all of it came.
// Run: npm run generate:tcg-prices
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { lookOf, type PackLook } from "../lib/packLook";
import { findDesigns } from "./packDesigns";
import { familiesOf } from "./packFamilies";
import { rareOf, packsWith, plainPrice, pricesOf, productPicture, type Group, type Shown, type Price, type Product, type TcgPrices } from "../lib/tcgPrices";
import { boxesOf } from "../lib/bundles";
import { guessPack } from "../lib/shopPrice";
import { ratesOf } from "./pocket-rates";
import { faceOfSet, packsOf, plusOf, showCard, type TcgSets } from "../lib/tcgSets";

const LISTS = "https://tcgcsv.com/tcgplayer/3", APP = "https://raw.githubusercontent.com/flibustier/pokemon-tcg-pocket-database/main/dist/cards.min.json", OUT = join(process.cwd(), "lib/tcg-prices.json");
async function get<T>(url: string): Promise<T> {
  for (let i = 0; ; i++) {
    const res = await fetch(url, { headers: { "User-Agent": "fan-site-data/1.0" }, signal: AbortSignal.timeout(40_000) }).catch(() => null);
    if (res?.ok) return res.json() as Promise<T>;
    if (i === 3) throw new Error(`${url}: ${res?.status ?? "no answer"}`);
    await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
  }
}

/** The five on show in the list had better have a picture: the usual place doesn't always have it. Where one is missing, the whole set is looked at. */
async function checkBest(sets: TcgSets["sets"], found: TcgPrices["sets"], shown: Shown) {
  const all = sets.filter((s) => found[s.id]).flatMap((s) => { const face = faceOfSet(s, found[s.id]); return face.best.map((r) => showCard(face, r)); });
  const looked = new Set<string>();
  let next = 0;
  await Promise.all(Array.from({ length: 10 }, async () => {
    while (next < all.length) {
      const c = all[next++], id = shown[c.set.id]?.[c.number];
      if (!id || c.thumb.includes("tcgplayer")) continue;
      const res = await fetch(c.thumb, { method: "HEAD", signal: AbortSignal.timeout(20_000) }).catch(() => null);
      if (res?.status === 404) { 
        (found[c.set.id].pictures ??= {})[c.number] = id;
        if (looked.has(c.set.id)) continue;
        looked.add(c.set.id);
        all.push(...sets.find((s) => s.id === c.set.id)!.cards.filter(([n]) => !c.set.best.some((r) => r[0] === n)).map(([number, name, picture]) => showCard(c.set, [number, name, picture ?? 0])));
      }
    }
  }));
}

/** A picture never changes, so each is looked at once. */
async function looksOf(pictures: string[], known: Record<string, PackLook>, boxes = new Map<string, boolean>()) {
  const looks: Record<string, PackLook> = {};
  let next = 0;
  await Promise.all(Array.from({ length: 16 }, async () => {
    while (next < pictures.length) {
      const url = pictures[next++];
      if (known[url]) { looks[url] = known[url]; continue; }
      const res = await fetch(url, { headers: { "User-Agent": "fan-site-data/1.0" }, signal: AbortSignal.timeout(20_000) }).catch(() => null);
      if (!res?.ok) { console.log(`No look at ${url}`); continue; }
      const { data, info } = await sharp(Buffer.from(await res.arrayBuffer())).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), look = lookOf(data, info.width, info.height, boxes.get(url) ? "lid" : boxes.has(url));
      if (look) looks[url] = look; else console.log(`No pack found in ${url}`);
    }
  }));
  return looks;
}

async function main() {
  const { sets } = JSON.parse(readFileSync(join(process.cwd(), "lib/tcg-sets.json"), "utf-8")) as TcgSets;
  const list = (await get<{ results: { groupId: number; name: string }[] }>(`${LISTS}/groups`)).results, groups: Group[] = [];
  if (list.length < 180) throw new Error(`Only ${list.length} lists`);
  let next = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (next < list.length) {
      const i = next++, { groupId, name } = list[i];
      const [products, prices] = await Promise.all([get<{ results: Product[] }>(`${LISTS}/${groupId}/products`), get<{ results: Price[] }>(`${LISTS}/${groupId}/prices`)]);
      groups[i] = { name, products: products.results, prices: prices.results };
    }
  }));
  const printed = sets.filter((s) => s.series !== "tcgp"), shown: Shown = {}, found = pricesOf(printed, groups, shown);
  for (const s of printed) { const none = s.cards.filter((c) => c[2] === "" && shown[s.id]?.[c[0]]); if (none.length) found[s.id].pictures = Object.fromEntries(none.map(([n]) => [n, shown[s.id][n]])); }
  // The old sets: a few are not on the list, or without how rare they are.
  for (const s of printed.filter((s) => /^(base|gym|neo|ecard|ex)$/.test(s.series) && s.cards.length > 60)) { const { rare } = found[s.id] ?? {}; if (rare) s.cards.forEach((c, i) => { const it = rare[c[0]] ? undefined : rareOf(c, rare[s.cards[i - 1]?.[0]], rare[s.cards[i + 1]?.[0]]); if (it) rare[c[0]] = it; }); }
  await checkBest(printed, found, shown);
  console.log(`${Object.values(found).reduce((n, s) => n + Object.keys(s.pictures ?? {}).length, 0)} pictures from the shop`);
  for (const c of await get<{ set: string; number: number; rarity: string; packs?: string[] }[]>(APP)) {
    const set = sets.find((s) => s.series === "tcgp" && s.id === c.set.replace("PROMO-", "P-")), number = set?.cards.find(([n]) => Number(n) === c.number)?.[0];
    if (number && c.rarity) (found[set!.id] ??= { cards: {}, rare: {} }).rare[number] = c.rarity;
    const own = number && set!.packs && set!.packs.length > 1 ? packsWith(c.packs ?? [], set!.packs) : [];
    if (own.length && number) (found[set!.id].from ??= {})[number] = own;
  }
  const count = (all: TcgPrices["sets"]) => Object.values(all).reduce((n, s) => n + Object.keys(s.cards).length, 0);
  const old = existsSync(OUT) ? (JSON.parse(readFileSync(OUT, "utf-8")) as TcgPrices) : undefined, before = old ? count(old.sets) : 0;
  // How often the app says each kind turns up. Without the new list the old one stays.
  const rates = ratesOf(await get<Parameters<typeof ratesOf>[0]>(APP.replace("cards.min", "pullRates")).catch(() => ({}))), RATES = join(process.cwd(), "lib/pocket-rates.json");
  if (Object.keys(rates).length >= (existsSync(RATES) ? Object.keys(JSON.parse(readFileSync(RATES, "utf-8"))).length : 1)) writeFileSync(RATES, `${JSON.stringify(rates)}\n`);
  // A pack that nobody sold lately: about what it goes for.
  const sort = (s: TcgSets["sets"][number]) => (/^pop/.test(s.id) ? "pop" : /^\d{4}/.test(s.id) ? "small" : "pack"), ten = (id: string) => Object.values(found[id]?.cards ?? {}).sort((a, b) => b - a).slice(0, 10).reduce((n, x) => n + x, 0);
  const rowsOf = (id?: number) => groups.flatMap((g) => g.prices.filter((x) => x.productId === id)), real = new Map(printed.flatMap((s) => { const rows = rowsOf(found[s.id]?.pack?.[0]); return s.series !== "tk" && rows.some((x) => x.marketPrice) ? [[s, found[s.id].pack![1]!] as const] : []; }));
  for (const s of printed) { const pack = found[s.id]?.pack; if (!pack || real.has(s) || s.series === "tk") continue; const price = guessPack(s.day, ten(sets.find((x) => plusOf(x, sets) === s.id)?.id ?? s.id), [...real].filter(([o]) => sort(o) === sort(s) && !sets.some((x) => plusOf(x, sets) === o.id)).map(([o, sum]) => ({ day: o.day, worth: ten(o.id), price: sum })), rowsOf(pack[0])[0]?.lowPrice); if (price) found[s.id].pack = [pack[0], price, 1]; }
  // What is sold with several of its packs is on the same list as the pack.
  const boxes = boxesOf(sets, new Map(printed.flatMap((s) => {
    const pack = found[s.id]?.pack?.[0], group = pack && !sets.some((o) => o !== s && (plusOf(o, sets) === s.id || (found[o.id]?.pack?.[0] === pack && plusOf(s, sets) !== o.id && o.cards.length > s.cards.length))) && groups.find((g) => g.products.some((p) => p.productId === pack));
    return group ? [[s.id, { products: group.products, prices: group.prices, pack: found[s.id]?.pack?.[1] ?? 0 }] as const] : [];
  }))), BOXES = join(process.cwd(), "lib/bundles.json"), many = Object.values(boxes).flat();
  const lone = Object.values(found).flatMap((s) => (s.box ? [productPicture(s.box, true)] : []));
  const looks = await looksOf([...new Set([...sets.flatMap((s) => packsOf(s, found[s.id])), ...many.map((b) => productPicture(b.id, true)), ...lone])], old?.looks ?? {}, new Map([...many.map((b) => [productPicture(b.id, true), b.kind === "display"] as const), ...lone.map((p) => [p, true] as const)])), families = await familiesOf(found, looks, old?.families ?? {});
  const designs = await findDesigns(sets, { sets: found, looks, families }, old?.designs).catch((e) => { console.log(`No new designs: ${e}`); return old?.designs ?? {}; });
  if (count(found) < Math.max(10_000, before * 0.95)) throw new Error(`Only ${count(found)} prices, there were ${before}`);
  writeFileSync(OUT, `${JSON.stringify({ day: new Date().toISOString().slice(0, 10), sets: found, looks, families, designs } satisfies TcgPrices)}\n`);
  if (many.length >= (existsSync(BOXES) ? Object.values(JSON.parse(readFileSync(BOXES, "utf-8"))).flat().length * .9 : 60)) writeFileSync(BOXES, `${JSON.stringify(boxes)}\n`);
  console.log(`${many.length} boxes, ${many.filter((b) => b.promo).length} with a card of their own`);
  const bare = printed.filter((s) => !found[s.id]?.pack), few = printed.filter((s) => Object.keys(found[s.id]?.cards ?? {}).length < s.cards.length * 0.8);
  console.log(`${count(found)} prices of ${printed.reduce((n, s) => n + s.cards.length, 0)} cards; no pack: ${bare.map((s) => s.name).join(", ")}; few prices: ${few.map((s) => `${s.name} ${Object.keys(found[s.id]?.cards ?? {}).length}/${s.cards.length}`).join(", ")}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
