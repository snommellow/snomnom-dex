import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cardBooks } from "./cardBooks";
import { withGuesses } from "./guessPrices";
import { insideWorth } from "./inPrint";
import { ruleOf } from "./openPack";
import { asReal, faceAt, rowsAt } from "./priceMode";
import { byOdds, coinList, INSIDE, SURE, newBox, newPack, packCoins, thenList, workedOut, type Listed } from "./priceLists";
import type { TcgPrices } from "./tcgPrices";
import { HIGH, steady } from "./drift";
import { floorOf, FULL } from "./sellBack";
import { money, plusOf, rareName, shortly, showCard, type SetFace, type SetRow, type TcgSets } from "./tcgSets";

const read = (f: string) => JSON.parse(readFileSync(`lib/${f}.json`, "utf8"));
const { sets } = read("tcg-sets") as TcgSets, bookOf = cardBooks(), prices = withGuesses(sets, read("tcg-prices") as TcgPrices, bookOf).sets, boxes = read("bundles"), parts = { sets, prices, bookOf };
const then = thenList(parts, read("tcg-then"), read("tcg-history"), boxes), coins = coinList({ ...parts, prices: withGuesses(sets, { ...read("tcg-prices"), sets: steady(read("tcg-prices").sets, read("tcg-history")) } as TcgPrices, bookOf).sets }, boxes, then.cards), WORST = (FULL * HIGH) / 100;
const plain = (l: Listed) => (typeof l === "number" ? l : l[0]), app = sets.filter((s) => s.series === "tcgp"), printed = sets.filter((s) => s.series !== "tcgp");

test("every card has a price of back then and one in Pokédollars", () => {
  for (const s of sets) for (const [n] of s.cards) for (const list of [then, coins]) assert.ok(plain(list.cards[s.id][n]) > 0, `${s.id} ${n}`);
});
test("the first Charizard was $32 in June 2000, and a pack $3.29", () => {
  assert.equal(then.cards.base1["4"], 32);
  assert.equal(then.when!.base1[0].slice(0, 7), "2000-06");
  assert.equal(then.packs.base1, 3.29);
  assert.equal(newPack({ series: "sv", day: "2023-03-31" }), 4.49);
  assert.equal(newPack({ series: "pop", day: "2004-09-01" }), undefined);
  assert.equal(newBox({ kind: "display", packs: 36 }, "2024-01-01"), 161.64);
});
test("a worked out old price is near the real one, for most", () => {
  const known = new Map(printed.map((s) => [s.id, new Map(Object.entries(then.cards[s.id]).flatMap(([n, l]) => (typeof l === "number" ? [[n, { price: l }] as const] : [])))])), off: number[] = [];
  for (const s of printed) {
    const own = known.get(s.id)!;
    if (own.size < 26) continue;
    const price = workedOut(printed, prices, new Map([...known].filter(([id]) => id !== s.id)));
    for (const [n, was] of own) if (Math.max(was.price, price(s, n)) >= 1) off.push(Math.abs(Math.log(price(s, n) / was.price)));
  }
  assert.ok(Math.exp(off.sort((a, b) => a - b)[off.length >> 1]) < 2.3);
});
test("Pokédollars: how popular a set is counts, not how old", () => {
  const all = [...new Set(Object.values(coins.packs).map(plain))].sort((a, b) => a - b), mean = (is: (day: string) => boolean) => { const own = printed.filter((s) => is(s.day) && s.series !== "pop" && s.series !== "mc" && coins.packs[s.id]).map((s) => plain(coins.packs[s.id])); return own.reduce((a, b) => a + b, 0) / own.length; };
  assert.deepEqual(all, [1000, 2000, 2500, 3000, 3500, 4000, 4500, 5000]);
  assert.ok(plain(coins.packs["sv08.5"]) >= 1.4 * plain(coins.packs.base1));
  const old = mean((d) => d < "2010"), late = mean((d) => d >= "2018");
  assert.ok(old / late > .75 && old / late < 1.33, `${old} ${late}`);
  assert.deepEqual([packCoins(0), packCoins(1), packCoins(1, "tcgp")], [2000, 5000, 5000]);
  // No box is a better deal than another, or than its packs one by one.
  for (const s of printed) for (const b of boxes[s.id] ?? []) assert.ok(plain(coins.boxes[b.id]) >= b.packs * plain(coins.packs[s.id] ?? 2500), `${s.id} ${b.name}`);
  for (const own of Object.values(coins.cards)) for (const l of Object.values(own)) assert.equal(plain(l) % 10, 0);
});
const rareOf = (set: string, n: string) => { const r = prices[set]?.rare[n]; return rareName(r) ?? r; };
const cardsOf = (s: (typeof sets)[number]) => s.cards.map(([number, name, picture]) => ({ number, name, url: picture || "-", rare: rareOf(s.id, number), from: prices[s.id]?.from?.[number], price: plain(coins.cards[s.id][number]), set: { id: s.id, series: s.series, day: s.day, foil: prices[s.id]?.foil } }));
test("a card always costs less than pulling it, and the harder that is the more, by the odds alone", () => {
  for (const s of sets) {
    const asks = plain(coins.packs[s.id] ?? 2500), odds = coins.odds![s.id], cards = cardsOf(s).filter((c) => odds[c.number] > 1);
    // Most promos were given away, and are in no pack.
    if (!coins.packs[s.id] || s.series === "tk" || /^P-/.test(s.id) || !ruleOf(cardsOf(s))) continue;
    for (const c of cards) assert.ok(c.price <= Math.max(30, .82 * odds[c.number] * asks), `${s.id} ${c.name} ${c.price}`);
    const mid = [...Map.groupBy(cards, (c) => odds[c.number])].map(([x, own]) => ({ x, p: own.map((c) => c.price).sort((a, b) => a - b)[own.length >> 1] })).sort((a, b) => a.x - b.x);
    // Three times as hard is dearer, whoever is on them.
    for (const a of mid) for (const b of mid) if (b.x >= 3 * a.x) assert.ok(b.p >= a.p, `${s.id} 1 in ${a.x}: ${a.p}, 1 in ${b.x}: ${b.p}`);
  }
  assert.ok(byOdds(200) > 2 * byOdds(100) && byOdds(2000) > 6 * byOdds(400));
});
test("in every set opening packs brings back a little more than it costs on average, and no set is a gold mine", () => {
  const back: number[] = [];
  for (const s of sets) {
    if (!coins.packs[s.id] || s.series === "tk") continue;
    const other = sets.find((o) => o.id === plusOf(s, sets)), all = [...cardsOf(s), ...(other ? cardsOf(other) : [])], rule = ruleOf(all), asks = plain(coins.packs[s.id]);
    if (!rule) continue;
    const inside = insideWorth(all, rule) / asks;
    assert.ok(inside <= INSIDE + .02, `${s.id} ${inside}`);
    if (!/^(P-|mc)/.test(`${s.series === "mc" ? "mc" : s.id}`)) assert.ok(inside > INSIDE - .25, `${s.id} ${inside}`);
    back.push(inside * FULL);
  }
  assert.ok(back.length > 160 && Math.abs(back.sort((a, b) => a - b)[back.length >> 1] - 1.1) < .01);
  // Even with a whole set sold down to its floor one gets nearly all of it back.
  assert.ok(INSIDE * floorOf(1) > .85 && SURE * WORST < 1);
});
test("chase cards stand well above the others", () => {
  const of = (set: string, rare: string) => { const own = sets.find((s) => s.id === set)!.cards.filter(([n]) => rareOf(set, n) === rare).map(([n]) => plain(coins.cards[set][n])).sort((a, b) => a - b); return own[own.length >> 1]; };
  assert.ok(of("sv08.5", "Special Illustration Rare") > 20 * of("sv08.5", "Double Rare"));
  assert.ok(of("sv10.5b", "Black White Rare") > 4 * of("sv10.5b", "Illustration Rare") && of("sv10.5b", "Illustration Rare") > 50 * of("sv10.5b", "Double Rare"));
  assert.ok(of("A1", "Crown Rare") > 4 * of("A1", "Super Rare"));
  // The one everybody wants stands far above the others of its rarity, in the app as in print.
  const at = (n: string) => plain(coins.cards.sv02[n]);
  assert.ok(at("203") > 2 * at("226") && at("203") > 2 * at("222") && at("203") > 5 * of("sv02", "Illustration Rare"), `${at("203")} ${at("226")} ${of("sv02", "Illustration Rare")}`);
  // The dearest of a set are worth saving up for.
  assert.ok(plain(coins.cards["sv08.5"]["161"]) > 100_000);
});
test("what is in a pack of the app is worth less than the pack, for those never run out", () => {
  for (const s of app) {
    const p = prices[s.id], cards = s.cards.map(([number, name, picture]) => ({ number, name, url: picture || "-", rare: rareName(p.rare[number]), from: p.from?.[number], price: p.guess?.[number], set: { id: s.id, series: s.series, day: s.day } })), rule = ruleOf(cards);
    if (rule) assert.ok(insideWorth(cards, rule) < p.asked!, s.id);
  }
});
test("another price stands beside today's, which is what counts", () => {
  const set = { id: "base1", series: "base", best: [], packs: [], price: 871, boxes: [{ id: 1, price: 34000, guess: 1 }] } as unknown as SetFace, rows: SetRow[] = [["4", "Charizard", 0, 6, 1020]];
  const shown = { coins: false, cards: then, packs: { ...then, boxes: { 1: 118.44 } } }, card = showCard(set, rowsAt(rows, "base1", shown)[0]), face = faceAt(set, shown);
  assert.deepEqual([card.price, card.guess, card.real], [32, undefined, { price: 1020 }]);
  assert.equal(asReal(card).price, 1020);
  assert.deepEqual([face.price, asReal(face).price, face.boxes![0].price, face.boxes![0].guess, asReal(face.boxes![0]).price], [3.29, 871, 118.44, undefined, 34000]);
  assert.equal(faceAt(set, null), set);
  assert.equal(rowsAt(rows, "base1", null), rows);
});
test("a long price is said shortly on a small tag, only in Pokédollars", () => {
  assert.equal(shortly({ price: 34000 }), "$34,000");
  money.coins = true;
  try { assert.deepEqual([shortly({ price: 147000 }), shortly({ price: 64000 }), shortly({ price: 87500 }), shortly({ price: 2_910_000 })], ["₽147K", "₽64K", "₽87.5K", "₽2.9M"]); } finally { money.coins = false; }
});
test("packs running short in the shops changes nothing in Pokédollars, a card getting dearer does", () => {
  const short = { ...prices, sv08: { ...prices.sv08, pack: [prices.sv08.pack![0], prices.sv08.pack![1]! * 10] as [number, number] } }, dear = { ...prices, base1: { ...prices.base1, cards: { ...prices.base1.cards, "4": prices.base1.cards["4"]! * 1.5 } } };
  const list = (p: typeof prices) => coinList({ ...parts, prices: p }, boxes, then.cards);
  assert.deepEqual(list(short), list(prices));
  assert.ok(plain(list(dear).cards.base1["4"]) > plain(list(prices).cards.base1["4"]));
});
test("what lies in a box or deck for sure never sells for what it costs, also with all of it at its dearest, and no box is better than its packs", () => {
  const costs = (set: string, n: string) => plain(coins.cards[set][n]), bad: string[] = [];
  for (const s of sets) for (const b of boxes[s.id] ?? []) {
    const all = (b.promo ?? []).map(([set, n]: [string, string]) => costs(set, n)), promo = b.all ? all.reduce((x: number, y: number) => x + y, 0) : Math.max(0, ...all), plus = b.plus ? (b.plus[1] * Object.keys(coins.cards[b.plus[0]]).reduce((x, n) => x + costs(b.plus[0], n), 0)) / Object.keys(coins.cards[b.plus[0]]).length : 0, packs = b.packs * plain(coins.packs[s.id] ?? 2500), box = plain(coins.boxes[b.id]), back = (promo + plus) * WORST;
    if ((back && back >= box - packs) || (packs * INSIDE + promo + plus) * FULL > box * INSIDE * FULL + 1) bad.push(`${b.name} ${plain(coins.boxes[b.id])} ${Math.round(packs)} ${Math.round(back)}`);
  }
  assert.deepEqual(bad, []);
  for (const s of sets.filter((x) => x.series === "tk" && coins.packs[x.id])) { const other = sets.find((x) => x.id === plusOf(s, sets)), worth = [s, ...(other ? [other] : [])].reduce((n, x) => n + x.cards.reduce((m, [c]) => m + costs(x.id, c), 0), 0); assert.ok(worth * WORST < plain(coins.packs[s.id]), `${s.name} ${worth}`); }
});
