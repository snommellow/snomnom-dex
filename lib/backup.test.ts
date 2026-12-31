import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { fileName, insideOf, makeBackup, putBack, readBackup } from "./backup";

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
  assert.equal(readBackup(JSON.stringify({ site: "Snomnom Dex", version: 2, data: FULL })), "newer");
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
test("everything the site keeps has a name that goes along", () => {
  const files = ["lib", "components"].flatMap((d) => readdirSync(d).filter((f) => /\.tsx?$/.test(f) && !f.includes(".test.")).map((f) => `${d}/${f}`)), bad: string[] = [];
  for (const f of files) for (const [, k] of readFileSync(f, "utf8").matchAll(/localStorage\.(?:get|set)Item\("([^"]+)"/g)) if (!k.includes("${") && !/^snomnom-[a-z0-9-]+$/.test(k)) bad.push(`${f}: ${k}`);
  assert.deepEqual(bad, []);
  assert.equal(fileName(new Date(2026, 0, 5)), "snomnom-save-2026-01-05.json");
});
