import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { EACH, fileName, insideOf, insidePart, makeBackup, makePart, partOf, putBack, readBackup, saveIn, slotOf, startOver } from "./backup";

/** `room`: so many letters fit in. */
function store(all: Record<string, string>, room = Infinity) {
  const m = new Map(Object.entries(all));
  return { get length() { return m.size; }, key: (i: number) => [...m.keys()][i] ?? null, getItem: (k: string) => m.get(k) ?? null, removeItem: (k: string) => { m.delete(k); }, all: () => Object.fromEntries(m),
    setItem: (k: string, v: string) => { if ([...m].reduce((n, [a, b]) => n + (a === k ? 0 : b.length), v.length) > room) throw new Error("full"); m.set(k, v); } };
}
const FULL = { "snomnom-caught": JSON.stringify({ "": [1, 4], SV: [4, 25] }), "snomnom-favorites": JSON.stringify(["25"]), "snomnom-theme": "snom", "snomnom-journey": JSON.stringify({ name: "Snom", journeys: [] }) };

test("what was saved comes back on another device, and what was there goes", () => {
  const file = JSON.stringify(makeBackup(store({ ...FULL, "snomnom-names-id": "secret", "another-site": "x" }))), read = readBackup(file);
  assert.ok(typeof read !== "string");
  assert.ok(!file.includes("secret") && !file.includes("another-site"));
  const there = store({ "snomnom-binder": "[]", "snomnom-names-id": "own", "another-site": "y" });
  assert.equal(putBack(there, read), true);
  assert.deepEqual(there.all(), { ...FULL, "snomnom-names-id": "own", "another-site": "y" });
});
test("one that doesn't fit changes nothing", () => {
  const before = { "snomnom-theme": "rotom", "snomnom-binder": "[1,2,3]" }, small = store(before, 20);
  assert.equal(putBack(small, { data: { "snomnom-pulls": "x".repeat(50), "snomnom-theme": "snom" } }), false);
  assert.deepEqual(small.all(), before);
});
test("another file is told apart, and nothing foreign gets in", () => {
  for (const bad of ["", "{", "null", "[]", "3", JSON.stringify({ data: FULL }), JSON.stringify({ site: "Snomnom Dex", version: 1 })]) assert.equal(readBackup(bad), "other", bad);
  assert.equal(readBackup(JSON.stringify({ site: "Snomnom Dex", version: 3, data: FULL })), "newer");
  assert.equal(readBackup(JSON.stringify({ site: "Snomnom Dex", version: 2, data: FULL })), "other");
  assert.equal(readBackup(JSON.stringify({ site: "Snomnom Dex", version: 1, data: { evil: "x" } })), "empty");
  const read = readBackup(JSON.stringify({ site: "Snomnom Dex", version: 1, saved: "soon", data: { ...FULL, evil: "x", "snomnom-binder": 7, "snomnom-names-id": "theirs" } }));
  assert.ok(typeof read !== "string");
  assert.deepEqual([read.data, read.saved], [FULL, ""]);
});
test("it says what is inside, also when that is broken", () => {
  const { trainer, counts } = insideOf(FULL);
  assert.equal(trainer.name, "Snom");
  assert.deepEqual(counts.filter(([, n]) => n), [["Pokémon caught", 3], ["Favorites", 1]]);
  assert.ok(insideOf({ "snomnom-caught": "{", "snomnom-pulls": "7" }).counts.every(([, n]) => n === 0));
});
const BOTH = { ...FULL, "snomnom-wallet": JSON.stringify({ money: 77, stock: { "sv02|1": 2, "sv02|2": 1 } }), "snomnom-bag-adventure": JSON.stringify({ "sv02|0": 3 }), "snomnom-pulls-adventure": "{}", "snomnom-pulls": "{}", "snomnom-binder": "{}", "snomnom-bag-style": "x", "snomnom-binders-adventure": "[]" };
test("Adventure and Creative begin anew one by one, and nothing else is touched", () => {
  const a = store(BOTH), c = store(BOTH);
  startOver(a, "adventure"); startOver(c, "creative");
  assert.deepEqual(a.all(), { ...FULL, "snomnom-pulls": "{}", "snomnom-binder": "{}", "snomnom-bag-style": "x" });
  const { "snomnom-pulls": _p, "snomnom-binder": _b, ...rest } = BOTH;
  assert.deepEqual(c.all(), rest);
  assert.ok(_p && _b);
});
test("the save of one of both goes only in its own place, and brings back what was reset", () => {
  const here = store(BOTH), part = makePart(here, "adventure"), read = readBackup(JSON.stringify(part));
  assert.ok(typeof read !== "string" && read.only === "adventure" && !("snomnom-caught" in read.data) && !("snomnom-pulls" in read.data));
  startOver(here, "adventure");
  assert.equal(putBack(here, read), true);
  assert.deepEqual(here.all(), BOTH);
  const other = store({ "snomnom-theme": "rotom", "snomnom-pulls": "1", "snomnom-cart-adventure": "{}" });
  putBack(other, read);
  assert.deepEqual(other.all(), { "snomnom-theme": "rotom", "snomnom-pulls": "1", ...read.data });
  // Nothing that isn't its own gets in along with it.
  const more = readBackup(JSON.stringify({ ...part, data: { ...part.data, "snomnom-theme": "snom", "snomnom-pulls": "2" } }));
  assert.ok(typeof more !== "string" && Object.keys(more.data).length === Object.keys(part.data).length);
  const small = store({ "snomnom-pulls-adventure": "12", "snomnom-theme": "snom" }, 10);
  assert.equal(putBack(small, { only: "adventure", data: { "snomnom-pulls-adventure": "x".repeat(40) } }), false);
  assert.deepEqual(small.all(), { "snomnom-pulls-adventure": "12", "snomnom-theme": "snom" });
  assert.equal(fileName(new Date(2026, 0, 5), "creative"), "snomnom-creative-2026-01-05.json");
});
test("several saves are kept of each, and none is lost when one begins anew or loads another", () => {
  const here = store(BOTH);
  assert.ok(saveIn(here, "adventure", 1) && saveIn(here, "creative", 1));
  startOver(here, "adventure");
  here.setItem("snomnom-wallet", JSON.stringify({ money: 5 }));
  assert.ok(saveIn(here, "adventure", 3));
  const [one, two, three] = ([1, 2, 3] as const).map((n) => slotOf(here.all(), "adventure", n));
  assert.ok(one && three && two === null);
  assert.deepEqual([insidePart(one.data, "adventure")[0][1], insidePart(three.data, "adventure")[0][1]], [77, 5]);
  assert.ok(putBack(here, one) && slotOf(here.all(), "adventure", 3) && slotOf(here.all(), "creative", 1));
  assert.equal(insidePart(partOf(here.all(), "adventure"), "adventure")[0][1], 77);
  // No save lies in another, and a file of everything has them all.
  assert.ok(!Object.keys(one.data).some((k) => k.includes("slot")) && Object.keys(makeBackup(here).data).filter((k) => k.includes("slot")).length === 3);
  const small = store({ "snomnom-pulls": "123", "snomnom-slot-creative-1": "old" }, 12);
  assert.equal(saveIn(small, "creative", 1), false);
  assert.equal(small.all()["snomnom-slot-creative-1"], "old");
  assert.equal(slotOf(small.all(), "creative", 1), null);
});
test("it says what one of both has", () => {
  assert.deepEqual(insidePart(partOf(BOTH, "adventure"), "adventure").slice(0, 4), [["Pokédollars", 77], ["Cards", 2], ["Packs opened", 0], ["Packs in the bag", 3]]);
  assert.ok(insidePart({}, "creative").every(([, n]) => !n));
});
test("everything either of both keeps for itself is known", () => {
  const names = readdirSync("lib").filter((f) => f.endsWith(".ts") && !f.includes(".test.")).flatMap((f) => [...readFileSync(`lib/${f}`, "utf8").matchAll(/= saved(?:<[^(]+>)?\("([^"]+)"/g)].map((m) => m[1])).sort();
  assert.deepEqual(names, EACH);
});
test("everything the site keeps has a name that goes along", () => {
  const files = ["lib", "components"].flatMap((d) => readdirSync(d).filter((f) => /\.tsx?$/.test(f) && !f.includes(".test.")).map((f) => `${d}/${f}`)), bad: string[] = [];
  for (const f of files) for (const [, k] of readFileSync(f, "utf8").matchAll(/localStorage\.(?:get|set)Item\("([^"]+)"/g)) if (!k.includes("${") && !/^snomnom-[a-z0-9-]+$/.test(k)) bad.push(`${f}: ${k}`);
  assert.deepEqual(bad, []);
  assert.equal(fileName(new Date(2026, 0, 5)), "snomnom-save-2026-01-05.json");
});
