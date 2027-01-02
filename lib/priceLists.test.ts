import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cardBooks } from "./cardBooks";
import { withGuesses } from "./guessPrices";
import { insideWorth } from "./inPrint";
import { openPack, ruleOf, tierOf } from "./openPack";
import { NEW_WALLET, paid, soldAll, withStock, type Wallet } from "./wallet";
import { asReal, faceAt, rowsAt } from "./priceMode";
import { byOdds, CHASE, coinList, DUD, INSIDE, SURE, newBox, newPack, packCoins, thenList, workedOut, type Listed } from "./priceLists";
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
test("in every set opening packs brings back more than it costs on average, and no set is far from the others", () => {
  const back: number[] = [];
  for (const s of sets) {
    if (!coins.packs[s.id] || s.series === "tk") continue;
    const other = sets.find((o) => o.id === plusOf(s, sets)), all = [...cardsOf(s), ...(other ? cardsOf(other) : [])], rule = ruleOf(all), asks = plain(coins.packs[s.id]);
    if (!rule) continue;
    const inside = insideWorth(all, rule) / asks;
    assert.ok(inside <= CHASE * INSIDE + DUD + .1, `${s.id} ${inside}`);
    if (!/^(P-|mc)/.test(`${s.series === "mc" ? "mc" : s.id}`)) assert.ok(inside > CHASE * (INSIDE - .15), `${s.id} ${inside}`);
    back.push(inside * FULL);
  }
  assert.ok(back.length > 160 && Math.abs(back.sort((a, b) => a - b)[back.length >> 1] - 6.66) < .2);
  // Even with a whole set sold down to its floor one gets more back than it costs.
  assert.ok((back[back.length >> 1] / FULL) * floorOf(1) > 1.2 && SURE * WORST < 1);
});
/** All sets whose packs can be opened in Pokédollars, with the cards that come along. Those of promos and of meals are too small to tell. */
const openable = sets.filter((s) => coins.packs[s.id] && !/^(tk|mc|pop)$/.test(s.series) && !/^(P-|SP)/.test(s.id)).flatMap((s) => { const other = sets.find((o) => o.id === plusOf(s, sets)), cards = [s, ...(other ? [other] : [])].flatMap(cardsOf), rule = ruleOf(cards); return rule ? [{ id: s.id, cards, rule, asks: plain(coins.packs[s.id]) }] : []; });
const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
type Pulled = (typeof openable)[number]["cards"][number];
const keyOf = (c: Pulled) => `${c.set.id}|${c.number}`, wareOf = (c: Pulled) => ({ key: keyOf(c), set: c.set.id, price: c.price, odds: coins.odds![c.set.id][c.number] });
test("a pack with nothing good in it, all of it sold, pays for two more in every set", () => {
  const luck = dice(3), means: number[] = [];
  for (const x of openable) {
    const back: number[] = [];
    for (let i = 0; i < 150; i++) { const got = openPack(x.cards, x.rule, 0, luck); if (got.length && got.every((c) => /^(Common|Uncommon|Rare)$/.test(c.rare ?? ""))) back.push(soldAll(withStock(NEW_WALLET, got.map(keyOf), false), got.map((c) => ({ it: wareOf(c), many: 1 })), 1).sum / x.asks); }
    if (back.length < 8) continue;
    const mean = back.reduce((a, b) => a + b, 0) / back.length;
    assert.ok(mean > 2.3, `${x.id} ${mean}`); means.push(mean);
  }
  const mid = means.sort((a, b) => a - b)[means.length >> 1];
  assert.ok(means.length > 100 && mid > 2.6 && mid < 3, `${mid}`);
  assert.ok(DUD * floorOf(1) > .5);
});
test("whoever keeps every new rare card and sells only the common ones and doubles can go on all month", () => {
  const luck = dice(11), any = () => openable[Math.floor(luck() * openable.length)], short: number[] = [], most = 4 * 30;
  for (let p = 0; p < 40; p++) {
    // Two gifts a day and four packs more, of one set or of three.
    const own = Array.from({ length: p % 2 ? 1 : 3 }, any), mine = new Map<string, number>();
    let w: Wallet = NEW_WALLET, many = 0;
    const open = (x: (typeof openable)[number], day: number) => {
      const got = openPack(x.cards, x.rule, 0, luck), pile: Parameters<typeof soldAll>[1] = [];
      w = withStock(w, got.map(keyOf), false);
      for (const c of got) { const k = keyOf(c), kept = tierOf(c.rare) > 0 || c.rare === "Holo Rare"; if (kept && !mine.has(k)) mine.set(k, 1); else pile.push({ it: wareOf(c), many: 1 }); }
      w = soldAll(w, pile, day).wallet;
    };
    for (let day = 1; day <= 30; day++) { open(own[0], day); open(any(), day); for (let i = 0; i < 4; i++) { const x = own[i % own.length], left = paid(w, x.asks); if (left) { w = left; many++; open(x, day); } } }
    short.push(most - many);
  }
  assert.ok(short.filter((n) => !n).length >= 36, `${short}`);
  assert.ok(Math.max(...short) < most / 3, `${short}`);
});
test("whoever keeps one of every card there is and sells only the doubles never comes to a halt", () => {
  const luck = dice(5), any = () => openable[Math.floor(luck() * openable.length)], waits: number[] = [], many: number[] = [];
  for (let p = 0; p < 40; p++) {
    // Two gifts a day and two packs more, of one set or of three.
    const own = Array.from({ length: p % 2 ? 1 : 3 }, any), mine = new Set<string>();
    let w: Wallet = NEW_WALLET, bought = 0, wait = 0, longest = 0;
    const open = (x: (typeof openable)[number], day: number) => {
      const got = openPack(x.cards, x.rule, 0, luck), pile: Parameters<typeof soldAll>[1] = [];
      w = withStock(w, got.map(keyOf), false);
      for (const c of got) { const k = keyOf(c); if (mine.has(k)) pile.push({ it: wareOf(c), many: 1 }); else mine.add(k); }
      w = soldAll(w, pile, day).wallet;
    };
    for (let day = 1; day <= 30; day++) { const before = bought; open(own[0], day); open(any(), day); for (let i = 0; i < 2; i++) { const x = own[(day + i) % own.length], left = paid(w, x.asks); if (left) { w = left; bought++; open(x, day); } } wait = bought > before ? 0 : wait + 1; longest = Math.max(longest, wait); }
    waits.push(longest); many.push(bought);
  }
  assert.ok(waits.filter((n) => n < 2).length >= 38 && Math.max(...waits) < 6, `${waits}`);
  assert.ok(many.sort((a, b) => a - b)[4] >= 56, `${many}`);
});
test("in one long sitting, without a gift, whoever sells only the doubles can play on", () => {
  const luck = dice(99), reached = (focus: number) => {
    let done = 0;
    for (let p = 0; p < 60; p++) {
      const own = Array.from({ length: focus }, () => openable[Math.floor(luck() * openable.length)]), mine = new Set<string>();
      let w: Wallet = NEW_WALLET, n = 0;
      for (; n < 60; n++) {
        // The next of those sets that can be paid for.
        const next = own.map((_, i) => own[(n + i) % focus]).map((x) => ({ x, left: paid(w, x.asks) })).find((o) => o.left);
        if (!next) break;
        const got = openPack(next.x.cards, next.x.rule, 0, luck), pile: Parameters<typeof soldAll>[1] = [];
        w = withStock(next.left!, got.map(keyOf), false);
        for (const c of got) { const k = keyOf(c); if (mine.has(k)) pile.push({ it: wareOf(c), many: 1 }); else mine.add(k); }
        w = soldAll(w, pile, 1).wallet;
      }
      if (n === 60) done++;
    }
    return done / 60;
  };
  const [one, two, three] = [1, 2, 3].map(reached);
  assert.ok(one > .9 && two > .8 && three > .5, `${one} ${two} ${three}`);
});
test("whoever opens one set for weeks and sells only the doubles never loses by it, but a big pile no longer makes one rich", () => {
  const luck = dice(3), late: [number, string][] = [], flat: number[] = [];
  for (const x of openable.filter((_, i) => i % 4 === 0 || /^(det1|dp3|swsh6)$/.test(openable[i].id))) {
    let w: Wallet = { ...NEW_WALLET, money: 200_000 }, back = 0, whole = 0, cost = 0;
    const mine = new Set<string>();
    for (let day = 1; day <= 30; day++) for (let i = 0; i < 15; i++) {
      const left = paid(w, x.asks); assert.ok(left, `${x.id} ran dry on day ${day}`);
      const got = openPack(x.cards, x.rule, 0, luck), pile: Parameters<typeof soldAll>[1] = [];
      w = withStock(left, got.map(keyOf), false);
      for (const c of got) { const k = keyOf(c); if (mine.has(k)) pile.push({ it: wareOf(c), many: 1 }); else mine.add(k); }
      const out = soldAll(w, pile, day); w = out.wallet;
      if (day > 20) { back += out.sum; cost += x.asks; whole += pile.reduce((n, p) => n + p.it.price, 0) * FULL; }
    }
    late.push([back / cost, x.id]); flat.push(back / whole);
  }
  late.sort((a, b) => a[0] - b[0]); flat.sort((a, b) => a - b);
  assert.ok(late[0][0] > 1.3, `${late.slice(0, 4)}`);
  assert.ok(flat[flat.length >> 1] < .85, `${flat[flat.length >> 1]}`);
});
test("the common, the uncommon and the rare ones stand to each other as before all of them were raised", () => {
  const of = (rare: string) => { const own = sets.find((s) => s.id === "sv02")!.cards.filter(([n]) => rareOf("sv02", n) === rare).map(([n]) => plain(coins.cards.sv02[n])).sort((a, b) => a - b); return own[own.length >> 1]; };
  assert.ok(of("Common") >= 840 && Math.abs(of("Uncommon") / of("Common") - 1.14) < .05 && Math.abs(of("Rare") / of("Common") - 1.29) < .05 && of("Double Rare") > 7 * of("Rare"), `${of("Common")} ${of("Uncommon")} ${of("Rare")}`);
});
test("chase cards stand well above the others", () => {
  const at = (n: string) => plain(coins.cards.sv02[n]);
  const of = (set: string, rare: string) => { const own = sets.find((s) => s.id === set)!.cards.filter(([n]) => rareOf(set, n) === rare).map(([n]) => plain(coins.cards[set][n])).sort((a, b) => a - b); return own[own.length >> 1]; };
  assert.ok(of("sv08.5", "Special Illustration Rare") > 20 * of("sv08.5", "Double Rare"));
  assert.ok(of("sv10.5b", "Black White Rare") > 4 * of("sv10.5b", "Illustration Rare") && of("sv10.5b", "Illustration Rare") > 12 * of("sv10.5b", "Double Rare"));
  // What the common ones go for at least changes nothing in how those above it stand to each other.
  assert.ok(Math.abs(of("sv10.5b", "Black White Rare") / of("sv10.5b", "Illustration Rare") - 6.6) < .2 && Math.abs(at("203") / of("sv02", "Illustration Rare") - 6.8) < .5);
  assert.ok(of("A1", "Crown Rare") > 4 * of("A1", "Super Rare"));
  // The one everybody wants stands far above the others of its rarity, in the app as in print.
  assert.ok(at("203") > 2 * at("226") && at("203") > 2 * at("222") && at("203") > 5 * of("sv02", "Illustration Rare"), `${at("203")} ${at("226")} ${of("sv02", "Illustration Rare")}`);
  // The dearest of a set are worth saving up for.
  assert.ok(plain(coins.cards["sv08.5"]["161"]) > 5_000_000 && at("203") > 380_000);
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
