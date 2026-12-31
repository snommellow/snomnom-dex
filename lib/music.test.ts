import assert from "node:assert/strict";
import { test } from "node:test";
import { APPS } from "./apps";
import photos from "./place-photos.json";
import { EVERY, music, NONE, readKept, TUNES, tuneFor } from "./music";

test("every place has a tune, always the same one, and the busy ones have their own", () => {
  const places = ["/", ...APPS.filter((a) => a.ready).map((a) => a.href)], own = places.map((p) => tuneFor(p)!.name);
  assert.equal(new Set(own).size, Math.min(places.length, TUNES.length));
  for (const { href } of APPS) assert.ok(TUNES.includes(tuneFor(href)!));
  assert.equal(tuneFor("/tcg/"), tuneFor("/tcg"));
  assert.equal(tuneFor("/something-new"), tuneFor("/something-new"));
});
test("it is off until somebody turns it on", () => assert.equal(music.on(), false));
test("an app plays what was chosen for it, or nothing", () => {
  const chosen = { [EVERY]: "Bazaar", pokedex: "Sand Castles", tcg: NONE };
  assert.deepEqual(["/pokedex", "/tcg", "/", "/something-new"].map((p) => tuneFor(p, chosen)?.name), ["Sand Castles", undefined, "Bazaar", "Bazaar"]);
  assert.equal(tuneFor("/constructor", {})?.name, tuneFor("/constructor")?.name);
});
test("what was saved for the Jukebox is read back, and nonsense is not", () => {
  for (const bad of [null, "", "{", "3", "[]", JSON.stringify({ loud: 7, chosen: { tcg: "Nothing like it" } })]) assert.deepEqual(readKept(bad), { chosen: {}, loud: 0.4, again: false });
  const own = { chosen: { tcg: NONE, "": "Bazaar" }, loud: 0.8, again: true };
  assert.deepEqual(readKept(JSON.stringify(own)), own);
});
test("every tune has a cover of its own", () => {
  for (const t of TUNES) assert.ok((photos.places as Record<string, unknown>)[t.place], t.place);
  assert.equal(new Set(TUNES.map((t) => (photos.places as Record<string, { file: string }>)[t.place].file)).size, TUNES.length);
});
test("every tune has a file, a name and a band of its own", () => {
  for (const key of ["name", "file", "place"] as const) assert.equal(new Set(TUNES.map((t) => t[key])).size, TUNES.length, key);
  const at = (name: string) => TUNES.find((t) => t.name === name)!.file;
  assert.equal(at("Home Town"), "JuhaniJunkala-JRPGpack2Town/Town1 - Home Town");
  assert.equal(at("Tha'el Mines"), "JuhaniJunkala-JRPGpack1-Exploration/Exploration3 - Tha'el Mines");
  assert.equal(at("Stage 2"), "JuhaniJunkala-ChiptuneAdventures/Juhani Junkala [Chiptune Adventures] 2. Stage2");
  for (const t of TUNES) assert.ok(t.band.length === 3 && new Set(t.band).size === 3, t.name);
});
