import assert from "node:assert/strict";
import test from "node:test";
import { SKY_OF, type Sky } from "./weather";
import { RATE, farThunder, weatherBed } from "./weatherSounds";

const loud = (s: Float32Array) => Math.sqrt(s.reduce((a, v) => a + v * v, 0) / s.length), most = (s: Float32Array) => s.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
/** How much of it lies above a pitch. */
function above(s: Float32Array, hz: number) { const k = 1 - Math.exp(-2 * Math.PI * hz / RATE); let a = 0, b = 0; const high = s.map((v) => { a += k * (v - a); b += k * (a - b); return v - b; }); return (loud(high) / loud(s)) ** 2; }
const skies = [...new Set<Sky>([...Object.values(SKY_OF), "rain"])];

test("every weather is softer than any card (lib/cardSounds.test.ts), without hiss, and nothing in it jumps out", () => {
  for (const sky of skies) for (const ear of weatherBed(sky)) {
    assert.ok(loud(ear) < .0155, `${sky} ${loud(ear)}`);
    assert.ok(most(ear) < .062, `${sky} ${most(ear)}`);
    assert.ok(above(ear, 4000) < .12, `${sky} hisses ${above(ear, 4000)}`);
  }
});
test("it meets itself without a seam", () => {
  for (const sky of skies) for (const ear of weatherBed(sky)) {
    let step = 0;
    for (let i = 1; i < ear.length; i++) step = Math.max(step, Math.abs(ear[i] - ear[i - 1]));
    assert.ok(Math.abs(ear[0] - ear[ear.length - 1]) <= step, sky);
  }
});
test("thunder comes up slowly and ends in silence", () => {
  const roll = farThunder();
  assert.ok(most(roll) <= .0501);
  assert.ok(most(roll.subarray(0, RATE * .1)) < .005);
  assert.ok(most(roll.subarray(-50)) < .0005);
});
