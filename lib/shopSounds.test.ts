import assert from "node:assert/strict";
import test from "node:test";
import { GRAINS } from "./grain";
import { makePress, moodOfSet, PRESSES, type Mood } from "./shopSounds";

const RATE = 32000, ERAS = [["RB", "gb"], ["GS", "gbc"], ["RS", "gba"], ["DP", "ds"], ["XY", "now"], ["SM", "now"], ["SWSH", "now"], ["SV", "now"], ["ZA", "now"], ["TCGP", "now"]], MOODS: Mood[] = [...GRAINS, "ghost"];
const far = (a: Float32Array, b: Float32Array) => { let d = 0, all = 0; for (let i = 0; i < Math.max(a.length, b.length); i++) { d += ((a[i] ?? 0) - (b[i] ?? 0)) ** 2; all += (a[i] ?? 0) ** 2 + (b[i] ?? 0) ** 2; } return d / all; };
test("every press can be heard in every shop, is short, and neither clips nor clicks", () => {
  for (const [look, era] of ERAS) for (const mood of MOODS) for (const press of PRESSES) {
    const s = makePress(press, { look, era, mood, id: "me01" }, RATE), peak = s.reduce((m, x) => Math.max(m, Math.abs(x)), 0), name = `${look} ${mood} ${press}`;
    assert.ok(peak > .05 && peak <= .401, `${name}: ${peak}`);
    assert.ok(s.length < RATE * 1.4, `${name}: ${s.length / RATE} s`);
    assert.ok(Math.abs(s[0]) < .03 && Math.abs(s.at(-1)!) < .01, name);
  }
});
test("each generation, each theme and each button sounds different", () => {
  const of = (look: string, era: string, mood: Mood, press = PRESSES[3] as (typeof PRESSES)[number]) => makePress(press, { look, era, mood, id: "a" }, RATE);
  for (const [i, a] of ERAS.entries()) for (const b of ERAS.slice(i + 1)) assert.ok(far(of(a[0], a[1], "weave"), of(b[0], b[1], "weave")) > .3, `${a} ${b}`);
  for (const [i, a] of MOODS.entries()) for (const b of MOODS.slice(i + 1)) assert.ok(far(of("SV", "now", a), of("SV", "now", b)) > .1, `${a} ${b}`);
  for (const [i, a] of PRESSES.entries()) for (const b of PRESSES.slice(i + 1)) assert.ok(far(of("RB", "gb", "weave", a), of("RB", "gb", "weave", b)) > .2, `${a} ${b}`);
});
test("a set about ghosts is one, whatever its binder is made of", () => {
  assert.deepEqual(["Phantom Forces", "Lost Origin", "Shrouded Fable"].map((n) => moodOfSet(n, "satin")), ["ghost", "ghost", "ghost"]);
  assert.equal(moodOfSet("Jungle", "reed"), "reed");
});
