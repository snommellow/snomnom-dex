// What the buttons of a card shop sound like. How the tone is made comes from the games of its time: the square beeps of the Game Boy, the rounder ones
// of the Advance, the little bells of the DS, and what came after. What happens to it comes from what the set is about, as its binder does (lib/grain.ts):
// ghosts slide and shiver, water drips, lightning crackles. And every set has a key of its own. All of it is worked out here; nothing is taken from a game.
import type { Grain } from "./grain";

/** One button of many, the other side of the shelf, off to open something, something more to read, and back. */
export const PRESSES = ["tick", "less", "swap", "go", "info", "back"] as const;
export type Press = (typeof PRESSES)[number];
export type Mood = Grain | "ghost";
const GHOSTLY = /\b(phantom\w*|phantasm\w*|ghost\w*|haunt\w*|spirit\w*|spooky|specter|curse\w*|lost|shrouded|spiral|halloween|trick or trade|fable|gastly|gengar)\b/i;
export const moodOfSet = (name: string, grain?: Grain): Mood => (GHOSTLY.test(name) ? "ghost" : grain ?? "weave");

type Wave = (phase: number) => number;
const TAU = Math.PI * 2, square = (duty: number): Wave => (p) => (p % 1 < duty ? 1 - duty : -duty) * 1.1, sine: Wave = (p) => Math.sin(p * TAU), triangle: Wave = (p) => 1 - 4 * Math.abs(((p + .25) % 1) - .5);
/** Its wave, how fast a note dies away, how far apart two are, and the steps of each press, in half tones above the key. */
interface Voice { wave: Wave; fall: number; gap: number; volume: number; base: number; steps: Record<Press, number[]>; /** Another tone with it, so many times as high and so loud. */ over?: [times: number, much: number]; /** Heard in as few levels as the old chips had. */ levels?: number }
const VOICES: Record<string, Voice> = {
  gb: { wave: square(.5), fall: .045, gap: .045, volume: .26, base: 523, levels: 15, steps: { tick: [12], less: [7], swap: [7, 12], go: [0, 7, 12, 19], info: [12, 16], back: [12, 5] } },
  gbc: { wave: square(.25), fall: .06, gap: .05, volume: .2, base: 587, levels: 15, steps: { tick: [12, 16], less: [9, 7], swap: [4, 9, 12], go: [0, 4, 7, 16], info: [16, 12, 16], back: [12, 7, 4] } },
  gba: { wave: (p) => triangle(p) * .7 + square(.5)(p) * .25, fall: .075, gap: .045, volume: .19, base: 440, over: [2, .25], steps: { tick: [12], less: [8], swap: [5, 12], go: [0, 5, 9, 12], info: [9, 14], back: [9, 2] } },
  ds: { wave: sine, fall: .11, gap: .055, volume: .2, base: 494, over: [3, .3], steps: { tick: [14], less: [9], swap: [7, 14], go: [2, 9, 14, 21], info: [14, 18], back: [14, 9] } },
  XY: { wave: sine, fall: .16, gap: .06, volume: .17, base: 659, over: [4.01, .22], steps: { tick: [12], less: [7], swap: [4, 11], go: [0, 4, 11, 16], info: [11, 14], back: [11, 4] } },
  SM: { wave: sine, fall: .07, gap: .075, volume: .24, base: 392, over: [3.93, .35], steps: { tick: [12], less: [7], swap: [7, 9], go: [0, 4, 7, 12], info: [9, 12], back: [9, 4] } },
  SWSH: { wave: triangle, fall: .05, gap: .035, volume: .22, base: 330, over: [2.76, .2], steps: { tick: [12], less: [5], swap: [0, 12], go: [0, 12, 17], info: [12, 17], back: [12, 0] } },
  SV: { wave: sine, fall: .055, gap: .06, volume: .23, base: 415, over: [2, .4], steps: { tick: [12], less: [9], swap: [9, 14], go: [2, 9, 16], info: [14, 14], back: [14, 7] } },
  ZA: { wave: triangle, fall: .09, gap: .045, volume: .2, base: 554, over: [3.01, .3], steps: { tick: [7], less: [2], swap: [2, 7], go: [2, 7, 14, 19], info: [7, 11], back: [7, 2] } },
  TCGP: { wave: sine, fall: .12, gap: .05, volume: .18, base: 784, over: [2.01, .18], steps: { tick: [7], less: [4], swap: [4, 9], go: [0, 7, 9, 16], info: [7, 12], back: [7, 0] } },
};
const voiceOf = (look: string, era: string): Voice => VOICES[era === "now" ? look : era] ?? VOICES.ZA;

/** What a theme does to it. `bend` is how much higher or lower a note ends, `shiver` how fast and far it wavers, `air` noise that goes along, from one pitch to the other. */
interface Effect { bend?: number; shiver?: [hz: number, far: number]; fall?: number; low?: number; minor?: true; echo?: [after: number, much: number, turn?: number]; air?: [volume: number, long: number, from: number, to: number]; clang?: number; bubble?: true; crackle?: true }
const EFFECTS: Record<Mood, Effect> = {
  ghost: { bend: .8, shiver: [7, .035], fall: 2.6, minor: true, echo: [.13, .5, .94], air: [.05, .3, 900, 500] },
  water: { bubble: true, fall: 1.2, echo: [.1, .3, 1.5] },
  vein: { crackle: true, shiver: [55, .09], air: [.06, .07, 5200, 2600] },
  flame: { bend: 1.1, air: [.12, .2, 700, 2600], low: .84 },
  shard: { low: 1.5, fall: 1.7, clang: 5.4, echo: [.07, .35, 2] },
  stone: { low: .5, fall: .8, air: [.13, .05, 420, 200] },
  metal: { low: 1.2, clang: 2.76, fall: 1.9, echo: [.05, .4, 2.76] },
  cloud: { low: 1.06, fall: 1.9, air: [.07, .26, 1200, 3200], bend: 1.02 },
  leather: { low: .67, minor: true, bend: .97, fall: 1.2 },
  satin: { shiver: [5, .02], echo: [.09, .55, 1], fall: 1.7 },
  scale: { low: .6, bend: 1.06, clang: 1.5, fall: 1.5 },
  reed: { low: .89, fall: .6, clang: 2.4, air: [.09, .03, 2100, 1300] },
  ring: { low: 1.26, echo: [.055, .5, 1.5], clang: 2 },
  rib: { low: .7, fall: .6, bend: .8, air: [.14, .04, 900, 300] },
  dent: { low: 1.33, echo: [.08, .45, 1.335], fall: 1.4 },
  hex: { shiver: [32, .05], fall: 1.1, low: .8 },
  ripple: { low: 1.12, bend: .94, air: [.1, .16, 3400, 1500], fall: .8 },
  wood: { fall: .55, low: .75, clang: 2.9 },
  weave: {},
};
const MINOR: Record<number, number> = { 4: 3, 9: 8, 11: 10, 16: 15, 21: 20 };
/** The key of a set: never the same for two that stand next to each other. */
const keyOf = (id: string) => { let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 11) - 5; };

/** The sound of a press, a sample at a time. */
export function makePress(press: Press, { look, era, mood, id }: { look: string; era: string; mood: Mood; id: string }, rate: number): Float32Array {
  const v = voiceOf(look, era), fx = EFFECTS[mood], fall = v.fall * (fx.fall ?? 1), steps = v.steps[press].map((s) => (fx.minor ? MINOR[s] ?? s : s)), key = keyOf(id);
  // An old chip can't ring for long, whatever the theme.
  const last = Math.min(fall, era === "gb" || era === "gbc" ? .11 : .2), long = steps.length * v.gap + last * 5 + (fx.echo?.[0] ?? 0) + .02, out = new Float32Array(Math.ceil(long * rate));
  const tone = (at: number, pitch: number, volume: number) => {
    let p = 0, q = 0, r = 0;
    const start = Math.round(at * rate), n = Math.min(out.length - start, Math.ceil(last * 5 * rate));
    for (let i = 0; i < n; i++) {
      const t = i / rate, part = Math.min(1, t / (last * 2)), hz = pitch * (fx.bend ?? 1) ** part * (fx.bubble ? .62 + .5 * Math.min(1, t / .05) : 1) * (1 + (fx.shiver ? Math.sin(t * TAU * fx.shiver[0]) * fx.shiver[1] : 0));
      p += hz / rate; q += (hz * (v.over?.[0] ?? 1)) / rate; r += (hz * (fx.clang ?? 1)) / rate;
      const loud = Math.min(1, t / .003) * Math.exp(-t / last) * Math.min(1, (n - i) / (rate * .01));
      let s = v.wave(p) + (v.over ? sine(q) * v.over[1] * Math.exp(-t / (last * .4)) : 0) + (fx.clang ? sine(r) * .35 * Math.exp(-t / (last * .6)) : 0);
      if (fx.crackle && Math.sin(t * TAU * 47) > .55) s *= .25;
      if (v.levels) s = Math.round(s * v.levels) / v.levels;
      out[start + i] += s * loud * volume;
    }
  };
  steps.forEach((s, i) => {
    // Old speakers don't carry anything deep.
    const pitch = Math.max(150, v.base * (fx.low ?? 1) * 2 ** ((s + key) / 12)), at = i * v.gap, loud = v.volume * (press === "go" ? 1.1 : .9) * (pitch < 400 ? 1.25 : 1);
    tone(at, pitch, loud);
    if (fx.echo && i === steps.length - 1) tone(at + fx.echo[0], pitch * (fx.echo[2] ?? 1), loud * fx.echo[1]);
  });
  if (fx.air) {
    const [volume, dur, from, to] = fx.air, n = Math.min(out.length, Math.round(dur * rate));
    let low = 0, band = 0;
    for (let i = 0; i < n; i++) { const t = i / n, f = 2 * Math.sin((Math.PI * from * (to / from) ** t) / rate); low += f * band; band += f * (Math.random() * 2 - 1 - low - .8 * band); out[i] += band * volume * Math.sin(Math.PI * t ** .6); }
  }
  let peak = 0;
  for (const s of out) peak = Math.max(peak, Math.abs(s));
  if (peak > .4) for (let i = 0; i < out.length; i++) out[i] *= .4 / peak;
  return out;
}
