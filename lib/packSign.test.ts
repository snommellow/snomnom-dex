import assert from "node:assert/strict";
import { test } from "node:test";
import { signOf, signsOf } from "./packSign";
import { NO_PULLS, readPulls, withPack } from "./pulls";

const always = () => 0, base = { random: always };
test("a pack only gives itself away when something good is in it after a long wait", () => {
  assert.equal(signOf({ ...base, best: 1, was: { owed: 9, owedTop: 9 } }), undefined, "nothing in it");
  assert.equal(signOf({ best: 3, was: { owed: .3, owedTop: .5 }, random: () => .5 }), undefined, "no bad luck, and not by chance");
  assert.equal(signOf({ ...base, best: 3, was: { owed: 1.5, owedTop: 1.5 } }), undefined, "not even one of the very best, without a dry spell");
  assert.equal(signOf({ ...base, best: 2, was: { owed: .3, owedTop: 5 } }), undefined, "it waits for the very best, and this isn't one");
  assert.deepEqual(signOf({ ...base, best: 2, was: { owed: 3, owedTop: 0 } }), { tier: 2, spark: true, sound: true });
  assert.equal(signOf({ ...base, best: 3, was: { owed: 0, owedTop: 3 } })?.tier, 3);
});
test("it is a spark, a sound or both, never neither, and never certain", () => {
  let n = 0, none = 0; const kinds = new Set<string>(), random = () => (n = (n * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < 2000; i++) { const s = signOf({ ...base, best: 3, was: { owed: 50, owedTop: 50 }, random }); if (s) { assert.ok(s.spark || s.sound); kinds.add(`${s.spark} ${s.sound}`); } else none++; }
  assert.equal(kinds.size, 3); assert.ok(none > 450 && none < 750);
});
test("the wait is counted by what was to be hoped for, and starts anew with a good card", () => {
  const card = (rare: string) => ({ url: `https://a.b/${rare}.png`, thumb: "", name: "x", rare, set: { name: "S" } }), pack = (rare: string) => ({ set: { id: "s", name: "S" }, cards: [card(rare)], hope: .2, hopeTop: .05, day: "2026-01-01" });
  let p = withPack(withPack(NO_PULLS, pack("Common")), pack("Double Rare"));
  assert.ok(Math.abs(p.owed - .4) < 1e-9 && Math.abs(p.owedTop - .1) < 1e-9);
  p = withPack(p, pack("Illustration Rare"));
  assert.ok(p.owed === 0 && Math.abs(p.owedTop - .15) < 1e-9);
  assert.equal(withPack(p, pack("Crown Rare")).owedTop, 0);
  // Saved before this was counted.
  const { owed, owedTop, ...old } = withPack(withPack(NO_PULLS, pack("Common")), pack("Common")); void owed; void owedTop;
  assert.ok(Math.abs(readPulls(JSON.stringify(old)).owed - .4) < 1e-9);
});
test("each pack has its own sign, and a good one ends the wait for those after it", () => {
  const tiers = signsOf({ bests: [0, 2, 2, 0, 3, 2], hope: .7, hopeTop: .1, was: { owed: 1, owedTop: 1.3 }, random: always }).map((s) => s?.tier);
  assert.deepEqual(tiers, [undefined, 2, undefined, undefined, 3, undefined]);
});
test("over many packs about one good one in ten gives itself away", () => {
  let n = 1; const random = () => { n = (n + 0x6d2b79f5) | 0; let x = Math.imul(n ^ (n >>> 15), 1 | n); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  for (const [good, top] of /* As most sets have them. Where good ones come all the time there is hardly ever a dry spell. */ [[.11, .01], [.16, .02], [.2, .04]]) {
    const bests = Array.from({ length: 40000 }, () => { const r = random(); return r < top ? 3 : r < good ? 2 : 0; }), signs = signsOf({ bests, hope: good, hopeTop: top, was: { owed: 0, owedTop: 0 }, random });
    const share = signs.filter(Boolean).length / bests.filter(Boolean).length;
    assert.ok(share > .06 && share < .14, String(share));
  }
});
