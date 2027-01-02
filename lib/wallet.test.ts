import assert from "node:assert/strict";
import { test } from "node:test";
import { bought, copiesOf, NEW_WALLET, paid, rateFor, readWallet, sold, soldAll, doublesOf, START, withStock, type Wallet, type Ware } from "./wallet";
import { floorOf, FULL } from "./sellBack";

const D = 20_800, ware = (key: string, odds = 8, price = 1000, set = "sv01"): Ware => ({ key, set, price, odds });
const stocked = (keys: string[]) => withStock(NEW_WALLET, keys, false);
const sellAll = (w: Wallet, it: Ware, many: number, day = D) => { for (let i = 0; i < many; i++) w = sold(w, it, day); return w; };

test("any card is sold for three quarters of its price, bought or pulled", () => {
  assert.equal(sold(stocked(["a"]), ware("a", 400, 22_000), D).money, START + 16_500);
  const w = bought(stocked(["a"]), "a", 20_000);
  assert.deepEqual([w.money, w.held.a, copiesOf({ a: 1 }, w)], [START - 20_000, [1, 20_000], { a: 2 }]);
  const one = sold(w, ware("a", 400, 20_000), D);
  assert.equal(one.money, START - 5_000);
  assert.deepEqual([one.held, copiesOf({ a: 1 }, one)], [{}, { a: 1 }]);
  assert.equal(bought(NEW_WALLET, "a", START + 1), NEW_WALLET);
  assert.equal(paid(NEW_WALLET, START + 1), undefined);
  assert.deepEqual(doublesOf(w, { a: 2 }), {});
});
test("only what was paid for can be sold", () => { const w = { ...NEW_WALLET }; assert.equal(sold(w, ware("a"), D), w); });
test("the first doubles of a card bring what they did, a big pile of it less and less, down to a floor", () => {
  const rate = (odds: number, many: number) => rateFor(sellAll(stocked(Array(many).fill("a")), ware("a", odds), many), ware("a", odds), D);
  for (const [odds, floor] of [[1, .15], [3, .15], [40, .3], [1440, .3], [50_000, .3]] as const) {
    let last = FULL;
    for (let n = 1; n <= 60; n++) { const now = rate(odds, n); assert.ok(now <= last && now >= floorOf(odds)); last = now; }
    assert.ok(Math.abs(last - floor) < .01, `${odds} ${last}`);
    assert.ok(rate(odds, 2) > .65 && rate(odds, 8) < .45, `${odds} ${rate(odds, 2)} ${rate(odds, 8)}`);
  }
  // Twenty of the same at once bring less than half of what they would one by one.
  assert.ok(soldAll(stocked(Array(20).fill("a")), [{ it: ware("a"), many: 20 }], D).sum < 20 * 1000 * FULL * .5);
  // Never blocked.
  assert.equal(sellAll(stocked(Array(200).fill("a")), ware("a"), 200).stock.a, undefined);
});
test("selling one card changes nothing for any other", () => {
  const low = sellAll(stocked(Array(30).fill("a")), ware("a"), 30);
  assert.equal(rateFor(low, ware("b"), D), FULL);
  assert.equal(rateFor(sold(withStock(low, ["b"], true), ware("b", 400, 500, "sv02"), D), ware("a"), D), rateFor(low, ware("a"), D));
});
test("by itself all of it comes back, a quarter of what is missing every day, and then it is forgotten", () => {
  const low = sellAll(stocked(Array(80).fill("a")), ware("a"), 60), at = (d: number) => rateFor(low, ware("a"), D + d);
  for (const d of [1, 2, 9]) assert.ok(Math.abs(FULL - at(d) - (FULL - at(d - 1)) * .75) < 1e-9);
  assert.ok(at(7) > .6 && at(40) > FULL - .001);
  // A clock that was set back changes nothing.
  assert.equal(at(-9), at(0));
  assert.deepEqual(Object.keys(sold(withStock(low, ["b"], false), ware("b"), D + 40).market), ["b"]);
});
test("whoever opens packs brings it back sooner than whoever waits", () => {
  const low = sellAll(stocked(Array(20).fill("a")), ware("a"), 20), after = (packs: number, days = 0) => rateFor(withStock(low, Array(packs * 10).fill("z"), false), ware("a"), D + days);
  assert.ok(after(5) > after(0, 3) && after(10) > .66 && after(20) > .73, `${after(5)} ${after(0, 3)} ${after(10)} ${after(20)}`);
  // Both together, in whatever order.
  assert.ok(Math.abs(FULL - after(5, 2) - (FULL - after(5)) * .75 ** 2) < 1e-9);
  // A card that is bought is no pack.
  assert.equal(rateFor(withStock(low, ["z"], true), ware("a"), D), after(0));
});
test("of doubles one stays, also where the other came for free", () => {
  const w = stocked(["a", "a", "a", "b", "c"]), all = copiesOf({ a: 3, b: 1, c: 2 }, w), over = doublesOf(w, all), { wallet, many, sum } = soldAll(w, Object.entries(over).map(([k, n]) => ({ it: ware(k), many: n })), D);
  assert.deepEqual(over, { a: 2, c: 1 });
  assert.equal(many, 3);
  assert.equal(sum, wallet.money - w.money);
  assert.deepEqual(copiesOf({ a: 3, b: 1, c: 2 }, wallet), { a: 1, b: 1, c: 1 });
});
test("a pile sells for what its cards bring one after the other, and never more of them than there are", () => {
  const w = stocked(["a", "a", "b"]), pile = [{ it: ware("b", 8, 200), many: 1 }, { it: ware("a", 8, 1000), many: 5 }], out = soldAll(w, pile, D), one = sold(sold(sold(w, pile[1].it, D), pile[1].it, D), pile[0].it, D);
  assert.deepEqual(out, { wallet: one, many: 3, sum: one.money - w.money });
  assert.equal(soldAll(w, [], D).wallet, w);
});
test("starting the pulls over leaves what was paid for", () => assert.deepEqual(copiesOf({}, stocked(["a", "a"])), { a: 2 }));
test("what was saved is read again, and nonsense is not", () => {
  const w = bought(sold(stocked(["a", "b"]), ware("a"), D), "c", 900);
  assert.deepEqual(readWallet(JSON.stringify(w)), w);
  // From when a card took others as hard to pull down with it: the card stays as it was, the group is gone.
  assert.deepEqual(readWallet(JSON.stringify({ ...w, market: { a: [.66, D, "sv01|2"], "sv01|2": [.7, D, "sv01|2"] } })).market, { a: [.66, D] });
  assert.deepEqual(readWallet(JSON.stringify({ ...w, market: { a: [.1, D] } })).market, {});
  assert.deepEqual(readWallet("{"), NEW_WALLET);
  assert.deepEqual(readWallet('{"money":"9"}'), NEW_WALLET);
  assert.deepEqual(readWallet('{"money":5,"stock":{"a":-3,"b":1.5,"c":2},"market":{"x":[1,2]}}'), { ...NEW_WALLET, money: 5, stock: { c: 2 } });
});
