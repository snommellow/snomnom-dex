// The sounds of cards. What hands do with them are recordings: Kenney's "Casino Audio" (kenney.nl, CC0), cut up by
// scripts/generate-card-sounds.ts and put together here, never twice the same. What a good card gets is soft bells, worked out
// sample by sample.
import places from "./card-clips.json";

export type CardSound = "pile" | "riffle" | Flick | Boxed | "boxedLast" | "ballFall" | "ballLand" | "ballRock" | "ballShut" | "cardUp" | "cardTurn" | "cardLand" | "cardToss" | "pocket" | "unpocket" | "deal" | "rip" | "tear" | "tearOff" | "tearNext" | "packUp" | "packDown" | "stockPacks" | "stockBoxes" | "reveal1" | "reveal2" | "reveal3" | "shine1" | "shine2" | "crown" | "stamp" | "etch" | "pour" | "sign2" | "sign3" | "star1" | "star2" | "star3" | "tick" | "priced1" | "priced2" | "priced3" | "priced4" | "climb2" | "climb3" | "climb4" | "mark1" | "mark2" | "mark3" | "mark4" | "dot" | "spark";

/** Along the ribbon, from left to right, and into the box, the fuller the higher. */
export type Flick = `flick${1 | 2 | 3 | 4 | 5}`;
export type Boxed = `boxed${1 | 2 | 3 | 4}`;

/** What one is made with: each adds itself to the samples, `at` seconds from the start. */
class Bench {
  out: Float32Array;
  constructor(readonly rate: number, seconds: number, readonly random: () => number) { this.out = new Float32Array(Math.ceil(rate * seconds)); }
  /** Air or friction: noise through a band that moves. `shape` is its loudness from 0 to 1 of its length. */
  air(at: number, length: number, from: number, to: number, volume: number, { width = 1, shape = (t: number) => Math.sin(Math.PI * t) ** 1.5 } = {}) {
    const n = Math.floor(length * this.rate), start = Math.floor(at * this.rate);
    let low = 0, band = 0;
    for (let i = 0; i < n && start + i < this.out.length; i++) {
      const t = i / n, f = 2 * Math.sin(Math.min(0.24, (from * (to / from) ** t) / this.rate) * Math.PI), damp = Math.min(1.2, 1 / width);
      low += f * band;
      band += f * (this.random() * 2 - 1 - low - damp * band);
      this.out[start + i] += band * volume * shape(t);
    }
  }
  /** Something struck: each of its tones dies away by itself. */
  strike(at: number, tones: [pitch: number, volume: number, seconds: number][], volume = 1, bend = 1) {
    const start = Math.floor(at * this.rate);
    for (const [pitch, loud, seconds] of tones) {
      const p = pitch * (0.985 + this.random() * 0.03);
      let phase = this.random() * 0.6;
      for (let i = 0; i < seconds * 6 * this.rate && start + i < this.out.length; i++) {
        const t = i / this.rate;
        phase += (2 * Math.PI * p * (1 + (bend - 1) * Math.exp(-t / 0.012))) / this.rate;
        this.out[start + i] += Math.sin(phase) * loud * volume * Math.exp(-t / seconds) * Math.min(1, i / 12);
      }
    }
  }
  /** A soft bell, struck with felt: warm at the bottom, only a glint on top. */
  bell(at: number, pitch: number, volume: number, seconds = .5) {
    const start = Math.floor(at * this.rate), soft = .006 * this.rate;
    for (const [times, loud, long] of [[1, .62, 1], [1.003, .3, .9], [2, .16, .5], [3.01, .05, .25], [.5, .16, .8]]) {
      let phase = 0;
      for (let i = 0; i < seconds * 5 * this.rate && start + i < this.out.length; i++) { phase += (2 * Math.PI * pitch * times) / this.rate; this.out[start + i] += Math.sin(phase) * loud * volume * Math.exp(-i / this.rate / (seconds * long)) * Math.min(1, i / soft); }
    }
  }
  /** Takes the sting out of a recording, and nothing else: a little less above `high`, and no rumble below 90. */
  soften(high: number) {
    const a = 1 - Math.exp((-2 * Math.PI * high) / this.rate), h = Math.exp((-2 * Math.PI * 90) / this.rate);
    let one = 0, was = 0, deep = 0;
    for (let i = 0; i < this.out.length; i++) { one += a * (this.out[i] - one); deep = h * (deep + one - was); was = one; this.out[i] = deep; }
  }
  /** A little room round it, so that it doesn't stop dead. */
  room(amount: number) {
    for (const [ms, back] of [[23, .42], [37, .36], [53, .3], [71, .24]]) {
      const d = Math.floor((ms / 1000) * this.rate), line = new Float32Array(this.out.length);
      for (let i = d; i < line.length; i++) line[i] = this.out[i - d] * amount * .25 + line[i - d] * back;
      for (let i = 0; i < line.length; i++) this.out[i] += line[i];
    }
  }
}

// One scale for everything, so that whatever sounds together sounds good: C, D, E, G, A.
const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5, 1568];
/** The five of them, from the bottom. */
const SCALE = NOTES.slice(0, 5);
/** How long the figure runs up to what a card goes for, by how much that is: in milliseconds. */
export const RUNS = { 0: 220, 1: 620, 2: 1150, 3: 1700, 4: 2300 } as const;
export type Dear = keyof typeof RUNS;
/** From 5, 20, 100 and 500 dollars on. */
export const dearOf = (price: number): Dear => (price >= 500 ? 4 : price >= 100 ? 3 : price >= 20 ? 2 : price >= 5 ? 1 : 0);
const fall = (n: number) => (t: number) => (1 - t) ** n;
const MADE: Partial<Record<CardSound, [seconds: number, make: (b: Bench) => void]>> = {
  // The better the card, the more bells. The very best is felt before it is heard.
  reveal1: [1.3, (b) => { b.air(0, .3, 700, 2600, .06, { width: .5, shape: (t) => t ** 2 }); b.bell(.02, NOTES[3], .3, .24); b.bell(.12, NOTES[5], .32, .34); b.room(.7); }],
  reveal2: [2, (b) => { b.strike(0, [[82, .9, .11]], .6, 1.4); b.air(0, .6, 600, 2900, .1, { width: .5, shape: fall(1.6) }); [0, 2, 3, 5, 7].forEach((n, i) => b.bell(.03 + i * .085, NOTES[n], .17 + i * .012, .34 + i * .07)); b.room(.9); }],
  reveal3: [3.2, (b) => { b.strike(0, [[49, 1, .3], [98, .5, .16]], .85, 1.6); b.air(0, 1.1, 400, 3000, .16, { width: .5, shape: fall(2) }); [261.63, 329.63, 392, 493.88].forEach((p) => b.bell(.04, p, .11, .9)); [0, 2, 3, 5, 7, 8].forEach((n, i) => b.bell(.1 + i * .09, NOTES[n], .15, .55 + i * .08)); b.bell(.78, NOTES[5] * 2, .1, .8); b.room(1); }],
  // A shiny one: a quick glitter upwards that ends on two clear notes. With two stars it comes from both sides and opens into a chord.
  shine1: [1.7, (b) => { [2, 4, 5, 7].forEach((n, i) => b.bell(i * .055, NOTES[n], .13 + i * .02, .16)); b.bell(.26, NOTES[8], .3, .3); b.bell(.4, NOTES[6], .2, .4); b.room(.8); }],
  shine2: [2.8, (b) => { b.air(0, .8, 900, 3400, .08, { width: .5, shape: fall(2) }); [0, 1, 2, 3, 4, 5, 6, 7, 8].forEach((n, i) => b.bell(i * .045, NOTES[n], .09 + i * .012, .2)); [523.25, 659.25, 783.99, 1046.5].forEach((p) => b.bell(.46, p, .17, .7)); b.bell(.72, NOTES[8], .2, .5); b.room(.9); }],
  // The crown comes down: a deep gong with a slow, broad chord over it.
  crown: [4, (b) => { b.strike(0, [[65.4, 1, .7], [98, .6, .5], [130.8, .4, .4], [196.5, .18, .3]], .9, 1.3); b.air(0, 1.3, 300, 2200, .12, { width: .5, shape: fall(2) }); [261.63, 392, 523.25].forEach((p, i) => b.bell(.05 + i * .05, p, .2, 1)); [329.63, 493.88, 659.25, 783.99].forEach((p, i) => b.bell(.42 + i * .04, p, .15, .9)); b.bell(.86, 1046.5, .22, .9); b.room(1); }],
  // A secret one: something fine is drawn into metal, and then all of it rings.
  etch: [1.9, (b) => { b.air(0, 1.7, 2400, 4200, .05, { width: .4, shape: (t) => Math.sin(Math.PI * t) ** .6 * (.6 + .4 * Math.sin(t * 90)) }); [2, 4, 3, 6, 5, 7, 8].forEach((n, i) => b.bell(.1 + i * .23, NOTES[n], .07 + i * .008, .16)); b.room(.8); }],
  pour: [3.2, (b) => { b.strike(0, [[73.4, 1, .5], [146.8, .5, .4], [220, .3, .3]], .8, 1.3); b.air(0, 1, 500, 2600, .1, { width: .5, shape: fall(1.8) }); [293.66, 440, 587.33, 739.99, 880].forEach((p, i) => b.bell(.03 + i * .06, p, .17, .8)); b.bell(.5, 1174.7, .2, .7); b.room(1); }],
  stamp: [1.1, (b) => { b.strike(0, [[110, 1, .07], [220, .4, .05]], .8, 1.5); b.bell(.01, NOTES[5], .24, .3); b.bell(.06, NOTES[8], .14, .3); b.room(.6); }],
  // A pack that gives itself away: two small glints, and for one of the very best a third that hangs in the air.
  sign2: [1.1, (b) => { b.bell(0, NOTES[6], .24, .2); b.bell(.09, NOTES[8], .2, .3); b.room(.8); }],
  sign3: [1.7, (b) => { b.bell(0, NOTES[5], .22, .22); b.bell(.09, NOTES[7], .22, .3); b.bell(.2, NOTES[9] ?? NOTES[8], .24, .55); b.room(.9); }],
  star1: [.9, (b) => { b.bell(0, NOTES[3], .36, .24); b.room(.7); }],
  star2: [.9, (b) => { b.bell(0, NOTES[4], .36, .26); b.room(.7); }],
  star3: [1.1, (b) => { b.bell(0, NOTES[5], .38, .36); b.room(.8); }],
  // The marks of everyday cards, like small bars of wood: a round one is low and full, diamonds climb, and a star has a glint on top.
  dot: [.5, (b) => { b.strike(0, [[392, 1, .06], [784, .3, .03], [1568, .1, .012]], .8, 1.12); b.room(.35); }],
  ...Object.fromEntries([3, 4, 5, 7].map((n, i) => [`mark${i + 1}`, [.5, (b: Bench) => { b.strike(0, [[NOTES[n], 1, .055], [NOTES[n] * 2, .22, .03], [NOTES[n] * 4, .14, .012]], .8, 1.05); b.room(.4); }]])),
  spark: [.8, (b) => { b.strike(0, [[NOTES[4], .9, .06], [NOTES[4] * 4, .14, .012]], .7, 1.05); b.bell(.07, NOTES[7], .22, .16); b.room(.5); }],
  // What it goes for. Up to a few dollars there is nothing to hear; the dearer, the longer it climbs and the more there is at the end.
  ...Object.fromEntries(Object.entries(RUNS).slice(2).map(([level, ms], n) => [`climb${level}`, [ms / 1000 + .3, (b: Bench) => {
    // Notes that go up and come faster and faster, as the figure does.
    const many = 9 + n * 6;
    for (let i = 0; i < many; i++) { const t = (i + 1) / (many + 1), step = Math.floor(t * (6 + n * 3)), up = 2 ** Math.floor(step / 5); b.strike((ms / 1000) * (1 - (1 - t) ** 1.7), [[SCALE[step % 5] * up, .5 + t * .5, .03], [SCALE[step % 5] * up * 2, .12, .015]], .4 + t * .5, 1.03); }
    if (n) b.air(0, ms / 1000, 300, 2600, .02 + n * .02, { width: .6, shape: (t) => t ** 2.4 });
    b.room(.35);
  }]])),
  priced1: [.7, (b) => { b.bell(0, NOTES[5], .15, .1); b.bell(.08, NOTES[7], .18, .18); b.room(.5); }],
  priced2: [1.3, (b) => { [3, 5, 7].forEach((n, i) => b.bell(i * .06, NOTES[n], .16, .26)); b.bell(.2, NOTES[8], .22, .34); b.room(.7); }],
  priced3: [2.4, (b) => { b.strike(0, [[87, 1, .14], [174, .4, .09]], .6, 1.5); [261.63, 392, 523.25, 659.25].forEach((p) => b.bell(.02, p, .15, .6)); [3, 5, 7, 8].forEach((n, i) => b.bell(.1 + i * .075, NOTES[n], .16, .4)); b.bell(.44, NOTES[5] * 2, .16, .5); b.room(.9); }],
  // The jackpot: a deep blow, the whole chord, and a shower of small bright ones that takes its time to end.
  priced4: [4.2, (b) => {
    b.strike(0, [[49, 1, .38], [98, .6, .2], [147, .25, .12]], 1, 1.7); b.air(0, 1.4, 500, 3800, .14, { width: .5, shape: fall(2) });
    [130.81, 261.63, 329.63, 392, 523.25, 783.99].forEach((p) => b.bell(.03, p, .17, 1.1));
    [0, 2, 3, 5, 7, 8].forEach((n, i) => b.bell(.12 + i * .07, NOTES[n], .16, .6));
    for (let i = 0; i < 26; i++) b.bell(.55 + i * .06 + b.random() * .03, SCALE[Math.floor(b.random() * 5)] * (b.random() < .5 ? 4 : 2), .1 * (1 - i / 30), .14);
    [523.25, 659.25, 783.99, 1046.5].forEach((p) => b.bell(.6, p, .13, 1)); b.room(1);
  }],
};
type Clip = keyof typeof places;
/** Where the recordings are. */
export const CLIPS_FILE = "/sounds/cards.wav";
/** Any one of `of`, with its loudest moment `at` seconds from the start. `part` is only so much of it, from somewhere inside. */
interface Laid { of: Clip[]; at: number; volume?: number; speed?: number; part?: number; dies?: Dies }
/** How a recording is quietened round its loudest moment, in seconds: how long it takes to come, how long to go, and from
 *  which pitch to which it gets duller while it goes. What is left is one soft sound, without the crackle and the hiss after it. */
type Dies = [comes: number, goes: number, bright: number, dull: number];
const CARD: Dies = [.012, .075, 9000, 800], SWISH: Dies = [.028, .06, 9500, 900], WRAP: Dies = [.09, .085, 6200, 1500];
const PLACE: Clip[] = ["place1", "place2", "place3", "place4"], FLICK: Clip[] = ["slide1", "slide2", "slide3", "slide6", "slide8"], SLIP: Clip[] = ["slide4", "slide5", "slide7"], SHOVE: Clip[] = ["shove2", "shove3", "shove4"], FOIL: Clip[] = ["take1", "take2"];
/** When a card touches down, slips out or goes over, in the sounds of it: so many seconds after they start. */
export const TOUCH = { cardLand: .045, boxed: .045, pocket: .205, unpocket: .09, cardTurn: .1, ballLand: .05, tear: .33, tearOff: .1, tearNext: .06 };
// They are only what was recorded: no tone is ever added, since that is what makes a card sound like a machine. `high` is where they are softened.
const HANDLED: Partial<Record<CardSound, [seconds: number, laid: Laid[], high?: number]>> = {
  // A thumb under its edge, and it comes free.
  cardUp: [.2, [{ of: SLIP, at: .06, dies: SWISH }]],
  // One soft swish as it goes over.
  cardTurn: [.26, [{ of: SLIP, at: TOUCH.cardTurn, speed: .84, dies: SWISH }]],
  cardLand: [.24, [{ of: PLACE, at: TOUCH.cardLand, speed: .84, dies: CARD }]],
  // Off to the side.
  cardToss: [.24, [{ of: SHOVE, at: .04, speed: .95, dies: SWISH }]],
  // Down into its sleeve until it touches the bottom.
  pocket: [.36, [{ of: SLIP, at: .1, volume: .4, speed: .9, dies: SWISH }, { of: PLACE, at: TOUCH.pocket, speed: .86, dies: CARD }]],
  unpocket: [.26, [{ of: SLIP, at: TOUCH.unpocket, speed: .95, dies: SWISH }]],
  // A whole pack laid out, card by card.
  deal: [.62, Array.from({ length: 5 }, (_, i) => ({ of: PLACE, at: .04 + i * .1, volume: .7 + (i % 2) * .15 + (i === 4 ? .15 : 0), speed: .84 + i * .025, dies: CARD }))],
  // Many of them spread out in one sweep: it starts with a push, the edges run past, and it comes to rest.
  riffle: [1.36, [...Array.from({ length: 8 }, (_, i) => ({ of: FLICK, at: .06 + .92 * (i / 7) ** 1.25, volume: .35 + .4 * Math.sin((Math.PI * (i + 1)) / 9), speed: .84 + i * .015, dies: SWISH })), { of: PLACE, at: 1.14, volume: .8, speed: .78, dies: CARD }]],
  // All of them at once, moved as one block.
  pile: [.44, [{ of: SHOVE, at: .05, volume: .6, speed: .8, dies: SWISH }, { of: PLACE, at: .24, speed: .74, dies: CARD }]],
  // Into the box: card on card.
  ...Object.fromEntries([1, 2, 3, 4].map((n) => [`boxed${n}`, [.26, [{ of: PLACE, at: TOUCH.boxed, speed: .78 + n * .035, dies: CARD }]]])),
  boxedLast: [.34, [{ of: PLACE, at: TOUCH.boxed, speed: .66, dies: CARD }]],
  // The wrapper: a bit of it under the finger, and all of it at once.
  rip: [.1, [{ of: FOIL, at: 0, part: .085 }], 4200],
  // From the first bit to the strip that comes off, or only the end of it, or one more right behind another.
  tear: [.68, [{ of: ["take2"], at: TOUCH.tear, speed: 1.05, dies: [.2, .085, 6200, 1500] }]],
  tearOff: [.46, [{ of: ["take2"], at: TOUCH.tearOff, speed: 1.05, dies: WRAP }]],
  tearNext: [.36, [{ of: ["take2", "take1"], at: TOUCH.tearNext, speed: 1.12, dies: [.04, .06, 6000, 1500] }]],
  packUp: [.3, [{ of: ["open2"], at: .1, dies: [.04, .05, 4200, 1000] }]],
  // The shelf is filled anew: one lot is pushed back, and three of the other are set down on the wood. Packs are light, boxes slow and low.
  stockPacks: [.86, [{ of: ["shove3"], at: .05, volume: .34, speed: .9 }, { of: ["place2", "place4"], at: .3, volume: .5, speed: .92 }, { of: ["open2"], at: .3, volume: .16, speed: .9 }, { of: ["place1", "place3"], at: .42, volume: .6, speed: .88 }, { of: ["place2", "place4"], at: .56, volume: .8, speed: .8 }]],
  stockBoxes: [1.05, [{ of: ["shove4"], at: .05, volume: .4, speed: .78 }, { of: ["place2", "place4"], at: .3, volume: .7, speed: .56 }, { of: ["place1", "place3"], at: .43, volume: .8, speed: .52 }, { of: ["place4"], at: .58, speed: .46 }, { of: ["place2"], at: .585, volume: .5, speed: .6 }]],
  packDown: [.3, [{ of: ["place4", "place2"], at: .05, speed: .74, dies: CARD }]],
  // Something small that moves on by one.
  tick: [.05, [{ of: ["slide2", "slide3"], at: .008, speed: 1.15 }]],
  // A finger along the ribbon: the edge of one after the other slips past, hardly heard.
  ...Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`flick${n}`, [.16, [{ of: FLICK, at: .03, speed: .86 + n * .03, dies: SWISH }]]])),
  // The ball that says how good it was: it lands with a small second bounce, rocks from side to side, and clicks shut. Slowed down, a tap on the table is something hard and round.
  ballLand: [.5, [{ of: ["place2", "place4"], at: .05, speed: .55 }, { of: ["place1", "place3"], at: .2, volume: .3, speed: .66 }], 3000],
  ballRock: [.44, [{ of: ["place1", "place3"], at: .1, speed: .7 }, { of: ["place1", "place3"], at: .29, volume: .7, speed: .64 }], 3400],
  ballShut: [.3, [{ of: ["place1", "place3"], at: .02, speed: 1.7 }, { of: ["place2", "place4"], at: .055, volume: .7, speed: 1.15 }]],
  ballFall: [.52, [{ of: ["shove4", "shove2"], at: .3, speed: .6 }], 1800],
};
/** The recordings a sound is made of, laid over each other. `tape` is all of them in a row, as they are in the file. */
function lay(out: Float32Array, laid: Laid[], tape: Float32Array, rate: number, random: () => number) {
  for (const { of, at, volume = 1, speed = 1, part, dies } of laid) {
    const [start, length, peak] = places[of[Math.floor(random() * of.length)]], pace = speed * (.96 + random() * .08), first = part ? random() * (length - part) * .8 : 0, long = part ?? length;
    const begin = part ? at : at - (peak + .005) / pace, n = Math.floor((long / pace) * rate), loud = volume * (.9 + random() * .2), edge = .004 * rate;
    let one = 0, two = 0;
    for (let i = Math.max(0, Math.ceil(-begin * rate)); i < n; i++) {
      const to = Math.floor(begin * rate) + i, from = (start + first) * rate + i * pace, k = Math.floor(from);
      if (to < 0) continue;
      if (to >= out.length || k + 1 >= tape.length) break;
      let x = (tape[k] + (tape[k + 1] - tape[k]) * (from - k)) * loud;
      if (part) x *= Math.min(1, i / edge, (n - i) / edge);
      if (dies) {
        const [comes, goes, bright, dull] = dies, t = to / rate - at, a = 1 - Math.exp((-2 * Math.PI * (dull + (bright - dull) * Math.exp(-Math.max(0, t) / goes))) / rate);
        one += a * (x * Math.exp(-Math.abs(t) / (t < 0 ? comes : goes)) - one); two += a * (one - two); x = two;
      }
      out[to] += x;
    }
  }
}
/** Made of recordings, so they have to be there first. */
export const isHandled = (name: CardSound) => name in HANDLED;

/** How loud each is at its loudest: the everyday ones stay in the background, and only the best card fills the room.
 *  What goes on for long, as many cards one after the other do, has to be much softer than one card: it adds up. */
const LOUD: Record<CardSound, number> = { ballFall: .022, ballLand: .12, ballRock: .07, ballShut: .085, pile: .04, riffle: .024, boxed1: .03, boxed2: .03, boxed3: .031, boxed4: .032, boxedLast: .058, flick1: .024, flick2: .024, flick3: .024, flick4: .024, flick5: .024, sign2: .085, sign3: .11, mark1: .066, mark2: .066, mark3: .066, mark4: .07, dot: .072, spark: .068, cardUp: .036, cardTurn: .05, cardLand: .075, cardToss: .05, pocket: .058, unpocket: .046, deal: .026, rip: .05, tear: .13, tearOff: .13, tearNext: .088, packUp: .055, packDown: .075, stockPacks: .06, stockBoxes: .085, reveal1: .11, reveal2: .15, reveal3: .22, shine1: .13, shine2: .19, crown: .22, stamp: .13, etch: .07, pour: .2, star1: .1, star2: .105, star3: .12, tick: .03, climb2: .04, climb3: .05, climb4: .06, priced1: .06, priced2: .1, priced3: .155, priced4: .215 };
export const CARD_SOUNDS = Object.keys(LOUD) as CardSound[];
export const isCardSound = (name: string): name is CardSound => name in LOUD;

/** The samples of one, never quite the same twice. Soft at both ends, and never louder than it may be. */
export function makeCardSound(name: CardSound, rate: number, tape: Float32Array, random: () => number = Math.random): Float32Array {
  const laid = HANDLED[name], [seconds, make] = MADE[name] ?? [laid![0]], bench = new Bench(rate, seconds, random), { out } = bench, step = Math.floor(rate / 50);
  if (laid) { lay(out, laid[1], tape, rate, random); if (laid[1][0].dies) bench.room(.4); bench.soften(laid[2] ?? 6500); } else make!(bench);
  let most = 1e-6;
  for (let i = 0; i + step <= out.length; i += step) { let sum = 0; for (let j = i; j < i + step; j++) sum += out[j] * out[j]; most = Math.max(most, Math.sqrt(sum / step)); }
  const gain = LOUD[name] / most / .62, start = Math.floor(rate * .0012), end = Math.floor(rate * .02);
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * gain) * .62 * Math.min(1, i / start, (out.length - i - 1) / end);
  return out;
}
