import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { foilAt, foilsOf, type Foils } from "./foil";
import { frameTime, shapeName, timesOf, withFrames } from "./frames";

const read = <T>(f: string) => JSON.parse(readFileSync(f, "utf-8")) as T;
test("small sets have the frame of their time, and those to come that of the newest", () => {
  const known = ["base", "dp", "ex", "xy", "xy12", "sm", "me"], of = (id: string, series: string) => frameTime({ id, series }, known);
  assert.deepEqual([of("base2", "base"), of("xy12", "xy"), of("xy3", "xy"), of("pop3", "pop"), of("pop7", "pop"), of("tk-sm-l", "tk"), of("2014xy", "mc"), of("zz01", "zz"), of("cel25cc", "swsh")], ["base", "xy12", "xy", "ex", "dp", "sm", "xy", "me", undefined]);
});
test("a card has the shape of its stage, and no other than those two has one", () => {
  assert.deepEqual(["Basic", "Stage1", "Stage2", "VMAX", "BREAK"].map((s) => shapeName("sv", s)), ["sv basic", "sv evolved", "sv evolved", "sv evolved", undefined]);
  const card = { pattern: "mirage" as const, series: "sv", finish: "h" as const }, foils = withFrames(foilsOf([{ ...card, key: "sv1-1" }, { ...card, key: "sv1-2" }, { ...card, key: "sv1-3" }]), ["sv basic", "sv evolved"], [{ key: "sv1-1", shape: "sv basic" }, { key: "sv1-2", shape: "sv evolved" }, { key: "sv1-3" }]);
  assert.deepEqual(["sv1-1", "sv1-2", "sv1-3"].map((k) => foilAt(foils, k)?.frame), [0, 1, undefined]);
});
test("both shapes of every time are there, and nearly all cards with foil in or round the picture have one", () => {
  const shapes = read<string[]>("lib/frame-shapes.json"), foils = read<Foils>("public/foils.json");
  for (const t of timesOf(shapes)) for (const s of ["basic", "evolved"]) assert.ok(shapes.includes(`${t} ${s}`), `${t} ${s}`);
  // Noctowl, with Hoothoot in its badge, and a basic one of the same time.
  assert.equal(shapes[foilAt(foils, "sv8-1")?.frame ?? -1]?.split(" ")[0], "sv");
  const list = Object.values(foils).flatMap((f) => (f.frames ?? []).map(([, n]) => n));
  assert.ok(list.length > 200 && list.every((n) => n >= 0 && n < shapes.length));
});
