// What the weather in the pack shop sounds like: soft enough to forget. Made here out of smoothed noise and little drops, so there are no files to load. It has
// no hiss and nothing sudden, and it stays well below the cards. Each is a piece that runs on into itself without a seam.
import { soundSwitch, speakers } from "./bookSounds";
import type { Sky } from "./weather";

/** Enough for all that is soft; the speakers' own rate would only take longer. */
export const RATE = 24000;
const LONG = 16, OVER = 2, TAU = Math.PI * 2;
/** One layer of moving air: between which two pitches, how much of it, and how far it comes and goes. */
interface Air { from: number; to: number; much: number; gust: number }
/** Little sounds in between: so many a second, from one pitch to another, each so long. */
interface Drops { often: number; from: number; to: number; slide: number; long: number; much: number }
interface Bed { level: number; air: Air[]; drops?: Drops }
const BEDS: Record<Sky, Bed> = {
  rain: { level: .0111, air: [{ from: 250, to: 1500, much: 1, gust: .12 }, { from: 60, to: 260, much: .5, gust: .2 }], drops: { often: 9, from: 500, to: 1300, slide: .8, long: .03, much: .5 } },
  storm: { level: .013, air: [{ from: 200, to: 1250, much: 1, gust: .22 }, { from: 50, to: 220, much: .9, gust: .4 }], drops: { often: 7, from: 420, to: 1000, slide: .8, long: .035, much: .4 } },
  snow: { level: .0059, air: [{ from: 120, to: 420, much: 1, gust: .55 }] },
  leaves: { level: .0072, air: [{ from: 420, to: 1500, much: .7, gust: .75 }, { from: 100, to: 380, much: .8, gust: .5 }] },
  petals: { level: .0059, air: [{ from: 300, to: 1100, much: .8, gust: .65 }, { from: 100, to: 340, much: .8, gust: .5 }] },
  sun: { level: .0049, air: [{ from: 200, to: 800, much: 1, gust: .6 }] },
  sand: { level: .0091, air: [{ from: 160, to: 700, much: 1, gust: .6 }, { from: 500, to: 1500, much: .35, gust: .7 }] },
  embers: { level: .0091, air: [{ from: 60, to: 320, much: 1, gust: .3 }], drops: { often: 4, from: 350, to: 1100, slide: .55, long: .012, much: .9 } },
  mist: { level: .0065, air: [{ from: 80, to: 300, much: 1, gust: .6 }] },
  aurora: { level: .0052, air: [{ from: 140, to: 520, much: 1, gust: .5 }] },
  bubbles: { level: .0091, air: [{ from: 50, to: 260, much: 1, gust: .25 }], drops: { often: 1.6, from: 320, to: 760, slide: 1.5, long: .07, much: .6 } },
};

/** The same every time, so that what is tested is what is heard. */
function dice(seed: number) {
  let a = seed * 2654435761 >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Noise between two pitches, rolled off gently twice on top: that is what takes the hiss out. */
function air(n: number, { from, to, much, gust }: Air, roll: () => number): Float32Array {
  const out = new Float32Array(n), up = 1 - Math.exp(-TAU * to / RATE), down = 1 - Math.exp(-TAU * from / RATE), turn = [roll(), roll(), roll()];
  let a = 0, b = 0, c = 0, sum = 0;
  for (let i = 0; i < n; i++) { a += up * (roll() * 2 - 1 - a); b += up * (a - b); c += down * (b - c); out[i] = b - c; sum += out[i] ** 2; }
  const even = much / Math.sqrt(sum / n);
  // The wind comes and goes in whole rounds, so that it meets itself again at the end.
  for (let i = 0; i < n; i++) { const t = i / RATE / LONG; out[i] *= even * (1 + gust * (.5 * Math.sin(TAU * (t + turn[0])) + .3 * Math.sin(TAU * (2 * t + turn[1])) + .2 * Math.sin(TAU * (5 * t + turn[2])))); }
  return out;
}
/** Both ears of one weather, ready to go round and round. */
export function weatherBed(sky: Sky): [Float32Array, Float32Array] {
  const steps = bedSteps(sky);
  for (;;) { const { done, value } = steps.next(); if (done) return value; }
}
/** In small steps, so that making one ahead of time holds nothing up. */
function* bedSteps(sky: Sky): Generator<undefined, [Float32Array, Float32Array]> {
  const { level, air: layers, drops } = BEDS[sky], n = LONG * RATE, over = OVER * RATE, roll = dice(sky.length * 31 + sky.charCodeAt(1));
  const ears: Float32Array[] = [];
  for (let ear = 0; ear < 2; ear++) {
    const long = new Float32Array(n + over);
    for (const one of layers) { const got = air(n + over, one, roll); for (let i = 0; i < long.length; i++) long[i] += got[i]; yield; }
    const out = long.slice(0, n);
    for (let i = 0; i < over; i++) { const x = (i / over) * Math.PI / 2; out[i] = long[i] * Math.sin(x) + long[n + i] * Math.cos(x); }
    ears.push(out);
    yield;
  }
  if (drops) for (let k = Math.round(drops.often * LONG); k > 0; k--) {
    const at = Math.floor(roll() * n), pitch = drops.from * (drops.to / drops.from) ** roll(), side = .25 + roll() * .5, loud = drops.much * (.25 + .75 * roll() ** 2), m = Math.floor(drops.long * 6 * RATE), rise = drops.long * RATE * .3;
    let phase = 0;
    for (let i = 0; i < m; i++) { const s = i / RATE / drops.long; phase += pitch * (1 + (drops.slide - 1) * Math.min(1, s / 2)) / RATE; const v = Math.sin(TAU * phase) * Math.min(1, i / rise) * Math.exp(-s) * loud, j = (at + i) % n; ears[0][j] += v * (1 - side); ears[1][j] += v * side; }
  }
  yield;
  let sum = 0;
  for (const ear of ears) for (const v of ear) sum += v * v;
  const even = level / Math.sqrt(sum / n / 2);
  for (const ear of ears) for (let i = 0; i < n; i++) ear[i] = Math.tanh(ear[i] * even / (level * 4)) * level * 4;
  return ears as [Float32Array, Float32Array];
}
/** Thunder a long way off: it swells, rolls a little and is gone. Never a crack. */
export function farThunder(seed = 1): Float32Array {
  const n = 6 * RATE, roll = dice(seed + 77), out = air(n, { from: 28, to: 95, much: 1, gust: 0 }, roll), turn = roll();
  let most = 0;
  for (let i = 0; i < n; i++) { const t = i / RATE; out[i] *= Math.sin(Math.min(1, t / .9) * Math.PI / 2) ** 2 * Math.exp(-Math.max(0, t - .9) / 1.3) * (1 + .4 * Math.sin(TAU * (t * .9 + turn))) * Math.min(1, (6 - t) / 1.5); most = Math.max(most, Math.abs(out[i])); }
  for (let i = 0; i < n; i++) out[i] *= .05 / most;
  return out;
}

const beds = new Map<string, AudioBuffer>();
function bufferOf(clock: AudioContext, key: string, make: () => Float32Array[]): AudioBuffer {
  let it = beds.get(key);
  if (!it) { const ears = make(); it = clock.createBuffer(ears.length, ears[0].length, RATE); ears.forEach((ear, i) => it!.getChannelData(i).set(ear)); beds.set(key, it); }
  return it;
}
export interface WeatherSound { show(sky: Sky): void; /** Makes those that may come ready, while there is time. */ warm(skies: Sky[]): void; /** Time slows: it goes dull and far away. */ hush(on: boolean): void; thunder(): void; stop(): void }
/** Nothing is heard until something has been pressed, with sounds off, or while the page is out of sight. */
export function startWeatherSound(): WeatherSound {
  let sky: Sky | undefined, quiet = false, gone = false, all: { gain: GainNode; dull: BiquadFilterNode } | undefined, now: { sky: Sky; source: AudioBufferSourceNode; gain: GainNode } | undefined;
  let waiting: ReturnType<typeof setTimeout> | undefined, rolls = 0;
  const glide = (p: AudioParam, to: number, long: number) => { const t = speakers().currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(to, t, long / 3); };
  const drop = (long: number) => { if (!now) return; glide(now.gain.gain, 0, long); now.source.stop(speakers().currentTime + long * 2); now = undefined; };
  const heard = () => !gone && !!sky && soundSwitch.on() && document.visibilityState === "visible";
  const thunder = () => {
    if (!heard() || !all || sky !== "storm" || speakers().state !== "running") return;
    const clock = speakers(), source = clock.createBufferSource();
    rolls = (rolls + 1) % 3;
    source.buffer = bufferOf(clock, `thunder ${rolls}`, () => [farThunder(rolls)]); source.connect(all.gain);
    // Light comes first.
    source.start(clock.currentTime + .7);
  };
  const later = () => { clearTimeout(waiting); if (sky === "storm") waiting = setTimeout(() => { thunder(); later(); }, 22000 + Math.random() * 26000); };
  const go = () => {
    try {
      if (!heard()) { drop(.7); return; }
      const clock = speakers();
      if (clock.state !== "running") { if (navigator.userActivation?.isActive) clock.resume().then(() => { if (clock.state === "running") go(); }, () => {}); return; }
      if (!all) { const gain = clock.createGain(), dull = clock.createBiquadFilter(); dull.type = "lowpass"; dull.Q.value = .3; dull.frequency.value = quiet ? 380 : 5000; gain.connect(dull).connect(clock.destination); gain.gain.value = quiet ? .4 : 1; all = { gain, dull }; }
      if (now?.sky === sky) return;
      const source = clock.createBufferSource(), gain = clock.createGain(), buffer = bufferOf(clock, sky!, () => weatherBed(sky!));
      drop(2.4);
      source.buffer = buffer; source.loop = true; gain.gain.value = 0; source.connect(gain).connect(all.gain);
      source.start(0, Math.random() * buffer.duration); glide(gain.gain, 1, 3);
      now = { sky: sky!, source, gain };
    } catch { /* no sound output */ }
  };
  const off = soundSwitch.subscribe(go);
  document.addEventListener("visibilitychange", go);
  addEventListener("pointerup", go); addEventListener("keyup", go);
  // One at a time, when there is nothing else to do.
  const idle = (f: () => void) => { if (window.requestIdleCallback) window.requestIdleCallback(f); else setTimeout(f, 60); };
  const ahead = (list: Sky[]) => {
    const next = list.find((s) => !beds.has(s));
    if (!next || gone || !soundSwitch.on()) return;
    const steps = bedSteps(next), step = () => {
      if (gone) return;
      const { done, value } = steps.next();
      if (!done) return idle(step);
      try { bufferOf(speakers(), next, () => value); } catch { return; }
      ahead(list);
    };
    idle(step);
  };
  return {
    warm: ahead,
    show(next) { if (next !== sky) { sky = next; later(); go(); } },
    hush(on) { quiet = on; if (all) { glide(all.gain.gain, on ? .4 : 1, on ? .5 : 1.2); glide(all.dull.frequency, on ? 380 : 5000, on ? .5 : 1.2); } },
    thunder,
    stop() { gone = true; clearTimeout(waiting); off(); document.removeEventListener("visibilitychange", go); removeEventListener("pointerup", go); removeEventListener("keyup", go); if (all) { glide(all.gain.gain, 0, .8); const old = all.dull; setTimeout(() => old.disconnect(), 2500); } drop(.8); },
  };
}
