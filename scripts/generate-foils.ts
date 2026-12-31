// Builds public/foils.json: which foil every card has in real life. How each is sold (plain, foil, reverse foil) is in TCGplayer's lists,
// as TCGCSV puts them out. Without them the old file stays. Run after generate:tcg-prices: npm run generate:foils
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { boxOf, everyBox, finishOf, foilAt, foilKey, isKnown, foilsOf, MIXED, patternOf, reverseOf, rows, trainerBoxOf, TYPES, type Box, type Finish, type Foils, within, withMoods } from "../lib/foil";
import sharp from "sharp";
import { edgesOf, FRAME, frameOf, frameScore, hasFrame } from "../lib/frame";
import { cardBooks } from "../lib/cardBooks";
import { moodOf } from "../lib/cardSheen";
import { plainName } from "../lib/mascot";
import { isStrong } from "../lib/pop";
import { cardKey } from "../lib/fullArtCards";
import { fullArt, scenes } from "../lib/sceneryKeys";
import type { Price, TcgPrices } from "../lib/tcgPrices";
import { pictureAt, rareName, withPicture, type TcgSets } from "../lib/tcgSets";

const LISTS = "https://tcgcsv.com/tcgplayer/3", OUT = "public/foils.json";
async function get<T>(url: string): Promise<T> {
  for (let i = 0; ; i++) {
    const res = await fetch(url, { headers: { "User-Agent": "fan-site-data/1.0" }, signal: AbortSignal.timeout(30_000) }).catch(() => null);
    if (res?.ok) return res.json() as Promise<T>;
    if (i === 3) throw new Error(`${url}: ${res?.status ?? "no answer"}`);
    await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
  }
}
/** How each shines (lib/cardSheen.ts), from what is here already: npm run generate:foils -- --moods only does this. */
function moodsInto(foils: Foils) {
  const { sets } = JSON.parse(readFileSync("lib/tcg-sets.json", "utf-8")) as TcgSets, prices = (JSON.parse(readFileSync("lib/tcg-prices.json", "utf-8")) as TcgPrices).sets, art = new Set([...fullArt(), ...scenes()]);
  return withMoods(foils, sets.flatMap((s) => s.cards.flatMap((c) => {
    const its = prices[s.id], url = pictureAt(s, withPicture(c, its, s.id), true), code = its?.rare[c[0]];
    if (!url) return [];
    const key = foilKey(cardKey(url), s.id);
    return [{ key, mood: moodOf({ rare: rareName(code) ?? code, name: c[1], series: s.series, finish: foilAt(foils, cardKey(url))?.finish, full: art.has(cardKey(url)) }) }];
  })));
}
async function main() {
  if (process.argv.includes("--moods")) { writeFileSync(OUT, `${JSON.stringify(moodsInto(JSON.parse(readFileSync(OUT, "utf-8")) as Foils))}\n`); return; }
  const { sets } = JSON.parse(readFileSync("lib/tcg-sets.json", "utf-8")) as TcgSets, prices = (JSON.parse(readFileSync("lib/tcg-prices.json", "utf-8")) as TcgPrices).sets;
  const groups = (await get<{ results: { groupId: number }[] }>(`${LISTS}/groups`)).results, sold = new Map<number, string[]>();
  let next = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (next < groups.length) for (const p of (await get<{ results: Price[] }>(`${LISTS}/${groups[next++].groupId}/prices`)).results) sold.set(p.productId, [...(sold.get(p.productId) ?? []), p.subTypeName]); }));
  // Which type each is, for the signs in the foil. Pocket has no reverse ones.
  const typeOf = new Map<string, number>();
  await Promise.all(TYPES.map(async (t, i) => { for (const c of await get<{ id: string }[]>(`https://api.tcgdex.net/v2/en/cards?types=eq:${t}`)) typeOf.set(c.id, i); }));
  if (typeOf.size < 12_000) throw new Error(`Too few types: ${typeOf.size}`);
  const trainers = new Set((await get<{ id: string }[]>("https://api.tcgdex.net/v2/en/cards?category=eq:Trainer")).map((c) => c.id));
  if (trainers.size < 2_500) throw new Error(`Too few trainers: ${trainers.size}`);
  const bookOf = cardBooks(), art = new Set([...fullArt(), ...scenes()]), count: Partial<Record<Finish, number>> = {};
  const cards = sets.flatMap((s) => s.cards.flatMap((c) => {
    const its = prices[s.id], url = pictureAt(s, withPicture(c, its, s.id), true), id = its?.ids?.[c[0]];
    if (!url) return [];
    const key = foilKey(cardKey(url), s.id);
    let finish = finishOf({ id: s.id, series: s.series, rare: its?.rare[c[0]], sold: id ? sold.get(id) : undefined, full: art.has(key), person: typeof bookOf(plainName(c[1]).split(" & ")[0]) !== "number" });
    // The strong ones have it all over, promos too.
    if (finish === "h" && /^(bw|xy|sm|swsh|sv|me)$/.test(s.series) && isStrong(c[1], s.series)) finish = "w";
    count[finish] = (count[finish] ?? 0) + 1;
    return [{ key, set: { id: s.id, series: s.series }, trainer: trainers.has(`${s.id}-${c[0]}`), promo: /promo|^$/i.test(its?.rare[c[0]] ?? "") || /^P-|promo|p$/.test(s.id), look: pictureAt(s, withPicture(c, its, s.id), false) || url, pattern: patternOf(s), series: s.series, reverse: reverseOf(s), type: typeOf.get(`${s.id}-${c[0]}`), finish }];
  }));
  const first = foilsOf(cards), prefixOf = (key: string) => key.slice(0, key.lastIndexOf("-"));
  // Where the picture is on the cards of each set: as on all of its time, or measured on some of those that have foil by the frame, spread over the set.
  const framed = new Map<string, string[]>();
  const before: typeof first = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf-8")) : {}, boxes = new Map(cards.flatMap((c): [string, Box][] => (first[prefixOf(c.key)] && isKnown(c.set) ? [[prefixOf(c.key), boxOf(c.set)]] : [])));
  for (const { key, finish, look, trainer } of cards) if (!trainer && /[hrix]/.test(finish) && first[prefixOf(key)] && !boxes.has(prefixOf(key))) framed.set(prefixOf(key), [...(framed.get(prefixOf(key)) ?? []), look]);
  const edges = async (url: string) => { try {
    const r = await fetch(url, { headers: { "User-Agent": "fan-site-data/1.0" }, signal: AbortSignal.timeout(20_000) });
    return r.ok ? edgesOf(await sharp(Buffer.from(await r.arrayBuffer())).resize(FRAME.w, FRAME.h, { fit: "fill" }).flatten().toColourspace("srgb").removeAlpha().raw().toBuffer()) : undefined;
  } catch { return; } };
  const each = async <T>(list: T[], many: number, go: (one: T) => Promise<void>) => { let at = 0; await Promise.all(Array.from({ length: many }, async () => { while (at < list.length) await go(list[at++]); })); };
  await each([...framed], 6, async ([p, all]) => {
    const box = before[p]?.box ?? frameOf((await Promise.all(all.filter((_, i) => i % Math.ceil(all.length / 21) === 0).map(edges))).filter((e) => e !== undefined), boxOf({ id: "", series: first[p].series }));
    if (box) boxes.set(p, box);
  });
  // A promo can be a full art too, and nothing says so but the card.
  let open = 0;
  const were = new Set(Object.keys(before));
  await each(cards.filter((c) => c.finish === "h" && c.promo && !c.trainer && !MIXED.test(c.set.id) && !(were.has(prefixOf(c.key)) && before[prefixOf(c.key)]?.is.w && within(before[prefixOf(c.key)].is.w!, c.key.slice(prefixOf(c.key).length + 1)))), 24, async (c) => {
    const box = boxes.get(prefixOf(c.key)), e = box && await edges(c.look);
    if (e && !hasFrame(e, box)) { c.finish = "w"; open++; }
  });
  // Each has the frame its first printing had: the one that fits it best, or none.
  const own = new Map<string, Box>();
  await each(cards.filter((c) => MIXED.test(c.set.id)), 12, async (c) => {
    const e = await edges(c.look), best = e && everyBox().map((box) => ({ box, score: frameScore(e, box) })).sort((a, b) => b.score - a.score)[0];
    if (!best) return;
    if (/[ht]/.test(c.finish)) c.finish = best.score > .8 ? "h" : "t";
    own.set(c.key, best.box);
  });
  for (const c of cards) if (c.finish === "h" && c.promo && !MIXED.test(c.set.id) && within(before[prefixOf(c.key)]?.is.w ?? "", c.key.slice(prefixOf(c.key).length + 1))) c.finish = "w";
  const foils = foilsOf(cards);
  for (const [p, box] of boxes) if (foils[p]) foils[p].box = box;
  // Until generate:frames has gone over them again.
  for (const [p, f] of Object.entries(before)) if (foils[p] && f.frames) foils[p].frames = f.frames;
  const others = new Map<string, Map<string, string[]>>();
  for (const c of cards) {
    const p = prefixOf(c.key), box = own.get(c.key) ?? (c.trainer && !MIXED.test(c.set.id) ? trainerBoxOf(c.set) : undefined);
    if (!box || !foils[p] || !/[hrixa]/.test(c.finish)) continue;
    const by = others.get(p) ?? new Map<string, string[]>(), k = JSON.stringify(box);
    others.set(p, by.set(k, [...(by.get(k) ?? []), c.key.slice(p.length + 1)]));
  }
  for (const [p, by] of others) foils[p].boxes = [...by].map(([box, list]) => [rows(list), JSON.parse(box) as Box]);
  console.log(`${boxes.size} frames, ${open} promos without one, ${[...framed.keys()].filter((p) => !boxes.has(p)).join(" ")} by their time`);
  const text = JSON.stringify(moodsInto(foils)), old = existsSync(OUT) ? readFileSync(OUT, "utf-8").length : 0;
  if (sold.size < 15_000 || text.length < old * .8) throw new Error(`Too few: ${sold.size} products`);
  writeFileSync(OUT, `${text}\n`);
  console.log(`${cards.length} cards, ${Math.round(text.length / 1024)} KB`, count);
}
main().catch((e) => { console.error(e); process.exit(1); });
