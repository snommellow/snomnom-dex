// The sounds of handling a book: it slides off the shelf, opens, its pages turn, and it shuts. Then everything
// one presses. Made here from filtered noise and plain tones, so there are no sound files to load or borrow. The cards have
// their own, in lib/cardSounds.ts.

import { CLIPS_FILE, isCardSound, isHandled, makeCardSound, type CardSound } from "./cardSounds";

const KEY = "snomnom-sounds";
let on: boolean | undefined;
const listeners = new Set<() => void>();

export const soundSwitch = {
  subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
  on: () => {
    if (on === undefined) try { on = localStorage.getItem(KEY) !== "off"; } catch { on = true; }
    return on;
  },
  set: (next: boolean) => {
    on = next;
    try { localStorage.setItem(KEY, next ? "on" : "off"); } catch { /* private browsing: just this once */ }
    listeners.forEach((l) => l());
  },
};

/** One brush of paper or board: noise through a band that moves from one pitch to another. */
interface Brush { at: number; length: number; from: number; to: number; width: number; volume: number; swell: number }
/** A soft knock: a low tone that drops. */
interface Knock { at: number; length: number; from: number; to: number; volume: number }

/** A clear note that holds its pitch, or slides a little. */
const note = (at: number, pitch: number, volume: number, length = 0.16, to = pitch): Knock => ({ at, length, from: pitch, to, volume });

export type Sound = "slide" | "open" | "page" | "lift" | "land" | "shut" | "catch"
  | CardSound | "leaf"
  | "munch" | "boing" | "bump" | "flute" | "drop"
  | "tap" | "pick" | "on" | "off" | "menu" | "app" | "back" | "right" | "wrong" | "theme";
export const SOUNDS: Record<Exclude<Sound, CardSound>, { brushes: Brush[]; knocks: Knock[] }> = {
  slide: {
    brushes: [{ at: 0, length: 0.24, from: 700, to: 1500, width: 0.8, volume: 0.2, swell: 0.4 }],
    knocks: [],
  },
  // The cover's board first, then the pages falling open.
  open: {
    brushes: [
      { at: 0, length: 0.34, from: 900, to: 2300, width: 0.7, volume: 0.13, swell: 0.55 },
      { at: 0.26, length: 0.22, from: 3200, to: 1700, width: 0.9, volume: 0.09, swell: 0.2 },
    ],
    knocks: [{ at: 0.46, length: 0.12, from: 150, to: 80, volume: 0.13 }],
  },
  // The sheet lifts, then lands.
  page: {
    brushes: [
      { at: 0, length: 0.26, from: 1700, to: 4200, width: 0.7, volume: 0.21, swell: 0.6 },
      { at: 0.24, length: 0.13, from: 3000, to: 1200, width: 0.8, volume: 0.19, swell: 0.12 },
    ],
    knocks: [],
  },
  // The two halves of a page turned by hand, which lands when it is let go.
  lift: { brushes: [{ at: 0, length: 0.3, from: 1700, to: 3600, width: 0.7, volume: 0.16, swell: 0.5 }], knocks: [] },
  land: { brushes: [{ at: 0, length: 0.15, from: 3000, to: 1100, width: 0.8, volume: 0.2, swell: 0.15 }], knocks: [] },
  shut: {
    brushes: [
      { at: 0, length: 0.3, from: 2600, to: 900, width: 0.7, volume: 0.09, swell: 0.7 },
      { at: 0.3, length: 0.09, from: 900, to: 400, width: 0.6, volume: 0.2, swell: 0.05 },
    ],
    knocks: [{ at: 0.3, length: 0.16, from: 170, to: 65, volume: 0.32 }],
  },
  // A ball lands, rocks twice, and clicks.
  catch: {
    brushes: [],
    knocks: [
      { at: 0.2, length: 0.09, from: 420, to: 190, volume: 0.2 },
      { at: 0.33, length: 0.05, from: 300, to: 180, volume: 0.1 },
      { at: 0.46, length: 0.05, from: 300, to: 180, volume: 0.08 },
      { at: 0.62, length: 0.07, from: 1500, to: 1050, volume: 0.12 },
    ],
  },

  // A stiff page of pockets swings over on its rings.
  leaf: {
    brushes: [{ at: 0, length: 0.12, from: 4200, to: 5600, width: 2.6, volume: 0.13, swell: 0.4 }, { at: 0.1, length: 0.3, from: 1100, to: 3200, width: 0.8, volume: 0.15, swell: 0.6 }, { at: 0.47, length: 0.1, from: 2400, to: 700, width: 0.8, volume: 0.2, swell: 0.1 }],
    knocks: [{ at: 0.04, length: 0.04, from: 2300, to: 1900, volume: 0.05 }, { at: 0.5, length: 0.05, from: 2100, to: 1700, volume: 0.06 }],
  },

  // Out on the shelves: a bite of a berry, a toy that bounces, two who bump into each other, a tune on the flute, something put down.
  munch: { brushes: [{ at: 0, length: 0.07, from: 2600, to: 1200, width: 1.6, volume: 0.2, swell: 0.2 }], knocks: [{ at: 0.01, length: 0.05, from: 330, to: 190, volume: 0.12 }] },
  boing: { brushes: [], knocks: [{ at: 0, length: 0.16, from: 240, to: 620, volume: 0.12 }] },
  bump: { brushes: [{ at: 0, length: 0.07, from: 1500, to: 500, width: 0.8, volume: 0.16, swell: 0.1 }], knocks: [{ at: 0, length: 0.1, from: 230, to: 95, volume: 0.2 }] },
  flute: { brushes: [], knocks: [note(0, 784, 0.09, 0.24), note(0.2, 1047, 0.09, 0.2), note(0.36, 988, 0.08, 0.18), note(0.52, 1319, 0.09, 0.3), note(0.8, 1175, 0.08, 0.2), note(0.96, 1568, 0.09, 0.6)] },
  drop: { brushes: [], knocks: [note(0, 660, 0.09, 0.07, 440), note(0.07, 520, 0.05, 0.06, 380)] },

  // What one presses: anything, one of several, a switch, a menu, an app and the way back.
  tap: { brushes: [{ at: 0, length: 0.025, from: 3000, to: 1600, width: 1.2, volume: 0.09, swell: 0.1 }], knocks: [{ at: 0, length: 0.045, from: 620, to: 420, volume: 0.1 }] },
  pick: { brushes: [], knocks: [note(0, 740, 0.09, 0.06, 830), note(0.045, 988, 0.07, 0.09)] },
  on: { brushes: [{ at: 0, length: 0.02, from: 3200, to: 2000, width: 1.2, volume: 0.1, swell: 0.1 }], knocks: [note(0, 587, 0.1, 0.07), note(0.07, 880, 0.1, 0.14)] },
  off: { brushes: [{ at: 0, length: 0.02, from: 2400, to: 1500, width: 1.2, volume: 0.1, swell: 0.1 }], knocks: [note(0, 784, 0.1, 0.07), note(0.07, 523, 0.1, 0.14)] },
  menu: { brushes: [{ at: 0, length: 0.09, from: 900, to: 2600, width: 0.9, volume: 0.08, swell: 0.5 }], knocks: [note(0, 440, 0.12, 0.09, 700)] },
  app: { brushes: [], knocks: [note(0, 523, 0.1, 0.12), note(0.07, 784, 0.1, 0.14), note(0.14, 1047, 0.09, 0.26)] },
  back: { brushes: [], knocks: [note(0, 784, 0.1, 0.1), note(0.08, 523, 0.1, 0.2)] },
  // The guessing game.
  right: { brushes: [], knocks: [note(0, 784, 0.12, 0.1), note(0.09, 988, 0.12, 0.1), note(0.18, 1175, 0.12, 0.1), note(0.27, 1568, 0.13, 0.36)] },
  wrong: { brushes: [], knocks: [note(0, 294, 0.17, 0.16, 262), note(0.17, 220, 0.18, 0.28, 185)] },
  // A new look settles over everything.
  theme: { brushes: [{ at: 0, length: 0.42, from: 700, to: 5200, width: 1.2, volume: 0.09, swell: 0.6 }], knocks: [note(0.02, 659, 0.07, 0.2), note(0.12, 831, 0.07, 0.2), note(0.22, 988, 0.07, 0.22), note(0.32, 1319, 0.07, 0.36)] },
};

/** Milliseconds into "shut" that the cover lands. */
export const SHUTS_AT = SOUNDS.shut.knocks[0].at * 1000;

/** And into "open" that it lies flat. */
export const OPENS_AT = SOUNDS.open.knocks[0].at * 1000;

/** Draws a sound on any audio clock, starting at `start`. */
export function draw(audio: BaseAudioContext, name: keyof typeof SOUNDS, start: number) {
  // Never quite the same twice, as with a real page.
  play(audio, SOUNDS[name], start, 0.9 + Math.random() * 0.2);
}
function play(audio: BaseAudioContext, { brushes, knocks }: { brushes: Brush[]; knocks: Knock[] }, start: number, pitch: number) {
  for (const b of brushes) {
    const noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * b.length), audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = audio.createBufferSource(), band = audio.createBiquadFilter(), volume = audio.createGain();
    const at = start + b.at, end = at + b.length;
    source.buffer = noise;
    band.type = "bandpass";
    band.Q.value = b.width;
    band.frequency.setValueAtTime(b.from * pitch, at);
    band.frequency.exponentialRampToValueAtTime(b.to * pitch, end);
    volume.gain.setValueAtTime(0.0001, at);
    volume.gain.exponentialRampToValueAtTime(b.volume, at + b.length * b.swell);
    volume.gain.exponentialRampToValueAtTime(0.0001, end);
    source.connect(band).connect(volume).connect(audio.destination);
    source.start(at);
  }
  for (const k of knocks) {
    const tone = audio.createOscillator(), volume = audio.createGain();
    const at = start + k.at, end = at + k.length;
    tone.frequency.setValueAtTime(k.from * pitch, at);
    tone.frequency.exponentialRampToValueAtTime(k.to * pitch, end);
    volume.gain.setValueAtTime(0.0001, at);
    volume.gain.exponentialRampToValueAtTime(k.volume, at + 0.006);
    volume.gain.exponentialRampToValueAtTime(0.0001, end);
    tone.connect(volume).connect(audio.destination);
    tone.start(at);
    tone.stop(end);
  }
}

let audio: AudioContext | undefined;
/** The one way out to the speakers. */
export const speakers = () => (audio ??= new AudioContext());
const last: Partial<Record<Sound, number>> = {};
/** A few takes of every card sound, made as they are first wanted: no card falls the same way twice. */
const takes = new Map<CardSound, AudioBuffer[]>();
/** The recordings: fetched when the mouse first moves or a finger comes down, and unpacked for the first sound. */
let bytes: Promise<ArrayBuffer | null> | undefined, tape: Float32Array | undefined, unpacking: Promise<void> | undefined;
export function fetchCards() {
  if (typeof fetch === "undefined" || !soundSwitch.on()) return;
  bytes ??= fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${CLIPS_FILE}`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null).then((got) => { if (!got) bytes = undefined; return got; });
}
function unpack(clock: AudioContext): Promise<void> {
  fetchCards();
  return (unpacking ??= Promise.resolve(bytes).then(async (got) => { if (got) tape = (await clock.decodeAudioData(got.slice(0))).getChannelData(0); }).catch(() => {}).finally(() => { if (!tape) unpacking = undefined; }));
}
function drawCard(clock: AudioContext, name: CardSound, start: number) {
  if (isHandled(name) && !tape) {
    // Only the very first can be this early. Much too late it would belong to nothing.
    void unpack(clock).then(() => { if (tape && clock.currentTime < start + .16) drawCard(clock, name, Math.max(start, clock.currentTime)); });
    return;
  }
  const made = takes.get(name) ?? [];
  if (made.length < (isHandled(name) ? 6 : 2)) build(clock, name, made);
  const source = clock.createBufferSource(), glass = /^(reveal|star|priced|climb|flick)/.test(name);
  source.buffer = made[Math.floor(Math.random() * made.length)];
  source.playbackRate.value = glass ? 1 : 0.98 + Math.random() * 0.04;
  const volume = clock.createGain();
  source.connect(volume).connect(clock.destination);
  source.start(start);
  playing.set(name, { source, volume });
  if (start > clock.currentTime + .05) { later.add(source); source.onended = () => later.delete(source); }
}
function build(clock: AudioContext, name: CardSound, made: AudioBuffer[]) {
  const samples = makeCardSound(name, clock.sampleRate, tape ?? new Float32Array()), take = clock.createBuffer(1, samples.length, clock.sampleRate);
  take.getChannelData(0).set(samples);
  made.push(take);
  takes.set(name, made);
}
/** Works out one of the long ones while there is time for it. */
export function ready(name: CardSound) { if (soundSwitch.on() && audio?.state === "running" && !isHandled(name) && !takes.has(name)) build(audio, name, []); }
/** What was asked for ahead of time and may not have been heard yet. */
const later = new Set<AudioBufferSourceNode>();
/** What they belong to is gone: none of them comes any more. */
export function hushLater() { for (const s of later) s.stop(); later.clear(); }
const playing = new Map<CardSound, { source: AudioBufferSourceNode; volume: GainNode }>();
/** Lets one that is still to be heard fade at once. */
export function hush(name: CardSound) {
  const it = playing.get(name);
  if (!it) return;
  playing.delete(name);
  const now = it.source.context.currentTime;
  it.volume.gain.setTargetAtTime(0, now, .03);
  it.source.stop(now + .2);
}

/** When anything was last asked for, so that a press with a sound of its own gets no other. */
export let lastAsked = -1000;

/** Plays a sound, heard `wait` milliseconds from now however long the speakers take. Silent when sounds are off. */
export function playBook(name: Sound, wait = 0) {
  lastAsked = performance.now();
  if (!soundSwitch.on()) return;
  // One book, one sound, however often it is asked for.
  if (performance.now() - (last[name] ?? -1000) < (/^boxed|^tearNext/.test(name) ? 0 : /^(star|mark|flick)/.test(name) ? 28 : name === "rip" ? 55 : 90)) return;
  last[name] = performance.now();
  try {
    audio ??= new AudioContext();
    const clock = audio;
    const now = () => (isCardSound(name) ? drawCard : draw as (c: AudioContext, n: Sound, s: number) => void)(clock, name as never, clock.currentTime + Math.max(0, wait / 1000 - (clock.outputLatency || 0)));
    // Browsers keep sound off until the first press. A sound held back until then would come too late.
    if (clock.state === "running") now();
    else if (navigator.userActivation?.isActive ?? true) clock.resume().then(now, () => {});
  } catch { /* no sound output */ }
}

const made = new Map<string, AudioBuffer>();
/** Plays something that is worked out elsewhere (lib/shopSounds.ts), and kept under its name. */
export function playMade(key: string, make: (rate: number) => Float32Array) {
  lastAsked = performance.now();
  if (!soundSwitch.on()) return;
  try {
    audio ??= new AudioContext();
    const clock = audio, now = () => {
      let take = made.get(key);
      if (!take) { const samples = make(clock.sampleRate); take = clock.createBuffer(1, samples.length, clock.sampleRate); take.getChannelData(0).set(samples); if (made.size > 40) made.delete(made.keys().next().value!); made.set(key, take); }
      const source = clock.createBufferSource();
      source.buffer = take; source.connect(clock.destination); source.start();
    };
    if (clock.state === "running") now(); else if (navigator.userActivation?.isActive ?? true) clock.resume().then(now, () => {});
  } catch { /* no sound output */ }
}

/** Something that comes down: `size` from 0, a thin card, to 1, a big book, and `hard` from 0 to 1. */
export interface Blow { size: number; hard: number }
/** The low, round thump of a book that shuts, deeper and longer the bigger it is, with only a breath of paper. A soft thing has none. */
export function thump(what: "book" | "soft", { size, hard }: Blow): { brushes: Brush[]; knocks: Knock[] } {
  const loud = 0.05 + hard * 0.2, low = 215 - size * 65;
  return {
    brushes: what === "soft" ? [] : [{ at: 0, length: 0.05 + size * 0.05, from: 760 - size * 160, to: 300, width: 0.6, volume: loud * 0.42, swell: 0.08 }],
    knocks: [{ at: 0, length: 0.09 + size * 0.08, from: low, to: low * 0.42, volume: loud * (what === "soft" ? 0.8 : 1) }],
  };
}
let hits: number[] = [];
/** Lets a thump be heard. When a whole pile comes down only a few are, or it would be a rattle. */
export function playHit(what: "book" | "soft", blow: Blow) {
  if (!soundSwitch.on()) return;
  const now = performance.now();
  hits = hits.filter((t) => now - t < 420);
  if (hits.length >= 3 || (hits.length && (now - hits[hits.length - 1] < 85 || blow.hard < 0.3))) return;
  hits.push(now);
  try {
    audio ??= new AudioContext();
    if (audio.state === "running") play(audio, thump(what, { ...blow, hard: blow.hard / Math.sqrt(hits.length) }), audio.currentTime, 0.93 + Math.random() * 0.14);
    else void audio.resume();
  } catch { /* no sound output */ }
}
