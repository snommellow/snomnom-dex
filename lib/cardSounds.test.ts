import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import places from "./card-clips.json";
import { CARD_SOUNDS, dearOf, RUNS, CLIPS_FILE, makeCardSound, type CardSound } from "./cardSounds";

const RATE = 32000, file = readFileSync(`public${CLIPS_FILE}`), tape = Float32Array.from({ length: (file.length - 44) / 2 }, (_, i) => file.readInt16LE(44 + i * 2) / 32768);
/** Its loudest fiftieth of a second, and how high it sounds: how often it crosses the middle. */
const measure = (s: Float32Array) => {
  let peak = 0, loud = 0, crossings = 0;
  const step = RATE / 50;
  for (let i = 0; i < s.length; i++) { peak = Math.max(peak, Math.abs(s[i])); if (i && s[i] * s[i - 1] < 0) crossings++; }
  for (let i = 0; i + step <= s.length; i += step) loud = Math.max(loud, Math.sqrt(s.subarray(i, i + step).reduce((n, x) => n + x * x, 0) / step));
  return { peak, loud, pitch: (crossings / 2 / s.length) * RATE, start: Math.abs(s[0]), end: Math.abs(s[s.length - 1]) };
};
test("every card sound can be heard, never clips and never clicks", () => {
  for (const name of CARD_SOUNDS) for (let i = 0; i < 12; i++) {
    const m = measure(makeCardSound(name, RATE, tape));
    assert.ok(Number.isFinite(m.peak) && m.peak < .63, `${name} ${m.peak}`);
    assert.ok(m.loud > .02, `${name} is too soft: ${m.loud.toFixed(3)}`);
    assert.ok(m.start < .06 && m.end < .01, `${name} starts at ${m.start}, ends at ${m.end}`);
    if (process.env.SHOW && !i) console.log(name.padEnd(10), "peak", m.peak.toFixed(2), "loud", m.loud.toFixed(3), "pitch", Math.round(m.pitch));
  }
});
test("a card laid down is lower than one picked up, and the best is the loudest", () => {
  // Each is a little different every time: what counts is how they are on the whole.
  const of = (n: (typeof CARD_SOUNDS)[number]) => { const all = Array.from({ length: 12 }, () => measure(makeCardSound(n, RATE, tape))), mean = (k: "pitch" | "loud") => all.reduce((s, m) => s + m[k], 0) / all.length; return { pitch: mean("pitch"), loud: mean("loud") }; };
  assert.ok(of("cardLand").pitch < of("cardUp").pitch);
  assert.ok(of("reveal3").loud > of("reveal2").loud && of("reveal2").loud > of("reveal1").loud);
});
test("every recording is in the file, and the file is small", () => {
  assert.equal(file.readUInt32LE(24), RATE);
  for (const [name, [start, length, peak]] of Object.entries(places)) {
    assert.ok(start + length <= tape.length / RATE && peak < length, name);
    assert.ok(tape.subarray(start * RATE, (start + length) * RATE).some((x) => Math.abs(x) > .2), `${name} is silent`);
  }
  assert.ok(file.length < 400_000, String(file.length));
});
test("the dearer the card, the more there is to hear", () => {
  assert.deepEqual([.1, 4.99, 5, 25, 100, 499, 500, 9000].map(dearOf), [0, 0, 1, 2, 3, 3, 4, 4]);
  const loud = (["priced1", "priced2", "priced3", "priced4"] as const).map((n) => measure(makeCardSound(n, RATE, tape)).loud);
  assert.deepEqual(loud, loud.toSorted((a, b) => a - b));
  // The climb is over when the figure is there.
  for (const [n, ms] of [["climb2", RUNS[2]], ["climb4", RUNS[4]]] as const) assert.ok(makeCardSound(n, RATE, tape).length / RATE < ms / 1000 + .5, n);
});

test("many cards together are softer than one that is laid down", () => {
  // Each is a little different every time: with only a few of them a riffle is now and then too loud by chance.
  const all = (name: CardSound) => Array.from({ length: 40 }, () => makeCardSound(name, RATE, tape).reduce((n, x) => n + x * x, 0)).reduce((a, b) => a + b) / 40, one = all("cardLand");
  for (const name of ["deal", "riffle", "pile"] as const) assert.ok(all(name) < one * .7, `${name} is too loud: ${(all(name) / one).toFixed(2)}`);
});

test("a card is one soft sound: no hiss after it, and well below the wrapper being torn", () => {
  const energy = (s: Float32Array, from: number, to: number) => s.subarray(from, to).reduce((n, x) => n + x * x, 0);
  const mean = (name: CardSound, of: (s: Float32Array) => number) => Array.from({ length: 12 }, () => of(makeCardSound(name, RATE, tape))).reduce((a, b) => a + b) / 12;
  // What is left from a tenth of a second after its loudest moment on.
  const after = (s: Float32Array) => { const step = RATE / 100; let most = 0, at = 0; for (let i = 0; i + step <= s.length; i += step) { const e = energy(s, i, i + step); if (e > most) { most = e; at = i; } } return energy(s, at + RATE / 10, s.length) / energy(s, 0, s.length); };
  for (const name of ["cardUp", "cardTurn", "cardLand", "cardToss", "unpocket"] as const) {
    assert.ok(mean(name, after) < .02, `${name} goes on for too long: ${mean(name, after).toFixed(3)}`);
    assert.ok(mean(name, (s) => energy(s, 0, s.length)) < mean("tear", (s) => energy(s, 0, s.length)) / 4, `${name} is too loud beside the wrapper`);
  }
});
