import assert from "node:assert/strict";
import { test } from "node:test";
import { bought, copiesOf, NEW_WALLET, paid, rateFor, readWallet, sold, START, withoutDoubles, withStock, type Wallet, type Ware } from "./wallet";
import { floorOf, FULL, PASSIVE } from "./sellBack";

const D = 20_800, ware = (key: string, odds = 8, price = 1000, set = "sv01"): Ware => ({ key, set, price, odds });
const stocked = (keys: string[]) => withStock(NEW_WALLET, keys, false);
const sellAll = (w: Wallet, it: Ware, many: number, day = D) => { for (let i = 0; i < many; i++) w = sold(w, it, day); return w; };

test("any card is sold for half of its price, bought or pulled", () => {
  assert.equal(sold(stocked(["a"]), ware("a", 400, 22_000), D).money, START + 11_000);
  const w = bought(stocked(["a"]), "a", 20_000);
  assert.deepEqual([w.money, w.held.a, copiesOf({ a: 1 }, w)], [START - 20_000, [1, 20_000], { a: 2 }]);
  const one = sold(w, ware("a", 400, 20_000), D);
  assert.equal(one.money, START - 10_000);
  assert.deepEqual([one.held, copiesOf({ a: 1 }, one)], [{}, { a: 1 }]);
  assert.equal(bought(NEW_WALLET, "a", START + 1), NEW_WALLET);
  assert.equal(paid(NEW_WALLET, START + 1), undefined);
  assert.equal(withoutDoubles(w, { a: 2 }, () => ware("a"), D).many, 0);
});
test("only what was paid for can be sold", () => { const w = { ...NEW_WALLET }; assert.equal(sold(w, ware("a"), D), w); });
test("selling many of the same brings less, down to a floor that is higher the harder the card is to pull", () => {
  const rate = (odds: number, many: number) => rateFor(sellAll(stocked(Array(many).fill("a")), ware("a", odds), many), ware("a", odds), D);
  for (const [odds, floor] of [[1, .25], [2, .3], [3, .32], [30, .35], [40, .4], [1440, .4], [50_000, .4]] as const) {
    let last = FULL;
    for (let n = 1; n <= 60; n++) { const now = rate(odds, n); assert.ok(now <= last && now >= floorOf(odds)); last = now; }
    assert.ok(Math.abs(last - floor) < .01, `${odds} ${last}`);
  }
  // Back to back, a rare one goes down faster.
  assert.ok(rate(400, 1) < rate(2, 1));
  // Never blocked.
  assert.equal(sellAll(stocked(Array(200).fill("a")), ware("a"), 200).stock.a, undefined);
});
test("by itself it comes back half of the way every day, and never all of it", () => {
  const low = sellAll(stocked(Array(80).fill("a")), ware("a"), 60), at = (d: number) => rateFor(low, ware("a"), D + d), gain = [1, 2, 3, 4].map((d) => at(d) - at(d - 1));
  assert.ok(Math.abs(at(1) - (at(0) + (PASSIVE - at(0)) * .5)) < 1e-9);
  assert.ok(gain.every((g, i) => !i || Math.abs(g - gain[i - 1] / 2) < 1e-9));
  assert.ok(at(400) <= PASSIVE && at(400) > PASSIVE - .001);
  // What is above that waits there, and a clock that was set back changes nothing.
  const once = sold(stocked(["a", "a"]), ware("a"), D);
  assert.ok(rateFor(once, ware("a"), D) > PASSIVE && rateFor(once, ware("a"), D + 9) === rateFor(once, ware("a"), D));
  assert.equal(at(-9), at(0));
});
test("only selling something else brings back all of it, soonest from another set and another rarity", () => {
  const low = sellAll(stocked([...Array(40).fill("a"), ...Array(80).fill("b")]), ware("a"), 30, D), days = (other: Ware) => { let w = low, n = 0; while (rateFor(w, ware("a"), D) < FULL) { w = sold(w, other, D); assert.ok(++n < 60); } return n; };
  const both = days(ware("b", 400, 500, "sv02")), set = days(ware("b", 8, 500, "sv02")), rarity = days(ware("b", 400, 500));
  assert.ok(both < set && set === rarity && both > 5 && set < 40, `${both} ${set}`);
  assert.equal(rateFor(sold(low, ware("b", 8), D), ware("a"), D) < PASSIVE, true);
});
test("of doubles one stays, also where the other came for free", () => {
  const w = stocked(["a", "a", "a", "b", "c"]), all = copiesOf({ a: 3, b: 1, c: 2 }, w), { wallet, many, sum } = withoutDoubles(w, all, (k) => ware(k), D);
  assert.equal(many, 3);
  assert.equal(sum, wallet.money - w.money);
  assert.deepEqual(copiesOf({ a: 3, b: 1, c: 2 }, wallet), { a: 1, b: 1, c: 1 });
});
test("starting the pulls over leaves what was paid for", () => assert.deepEqual(copiesOf({}, stocked(["a", "a"])), { a: 2 }));
test("what was saved is read again, and nonsense is not", () => {
  const w = bought(sold(stocked(["a", "b"]), ware("a"), D), "c", 900);
  assert.deepEqual(readWallet(JSON.stringify(w)), w);
  assert.deepEqual(readWallet("{"), NEW_WALLET);
  assert.deepEqual(readWallet('{"money":"9"}'), NEW_WALLET);
  assert.deepEqual(readWallet('{"money":5,"stock":{"a":-3,"b":1.5,"c":2},"market":{"x":[1,2]}}'), { ...NEW_WALLET, money: 5, stock: { c: 2 } });
});
