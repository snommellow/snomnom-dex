// What ice sounds like, worked out dot by dot. Ice does not whistle: it ticks. Frost is thousands of tiny ticks, close together. A crack in it is a dry splinter with glass ringing in it, every tone staying where it is. And pieces of ice ring when they fall: short, high, and never in tune with each other.
const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
type Out = Float32Array;

/** One tick: a scratch of a thousandth of a second. */
function tick(o: Out, rate: number, at: number, how: number, long: number, r: () => number) {
  const n = Math.max(2, Math.round(long * rate)), from = Math.round(at * rate); let last = 0, before = 0;
  for (let i = 0; i < n && from + i < o.length; i++) { const v = r() * 2 - 1, sharp = v - 2 * last + before; before = last; last = v; o[from + i] += sharp * .3 * how * (1 - i / n) ** 2; }
}
/** A piece of ice that is struck: four tones that do not fit each other, the high ones gone first. */
function ring(o: Out, rate: number, at: number, hz: number, how: number, long: number, r: () => number) {
  const from = Math.round(at * rate), n = Math.round(long * 5 * rate);
  for (const [times, part] of [[1, 1], [1.83, .55], [2.71, .4], [3.94, .2]]) { const w = 2 * Math.PI * hz * times * (1 + .03 * (r() - .5)) / rate, d = Math.exp(-(times ** .7) / (long * rate)); if (w > 2.9) continue; let a = how * part; for (let i = 0; i < n && from + i < o.length; i++) { o[from + i] += a * Math.sin(w * i) * Math.min(1, i / 6); a *= d; } }
  tick(o, rate, at, how * .9, .0012, r);
}
/** Ice that gives way: a dry splinter, and the glass of it that rings with it. No tone in it ever moves: one that falls is a toy gun, not ice. */
function snap(o: Out, rate: number, at: number, how: number, top: number, long: number, r: () => number) {
  tick(o, rate, at, how * 1.7, .003, r); for (let i = 0; i < 7; i++) tick(o, rate, at + .002 + .03 * r() ** 1.5, how * (.25 + .75 * r()) * (1 - i / 9), .0008 + .0016 * r(), r);
  for (const [part, loud] of [[.31, .16], [.47, .2], [.73, .17], [1, .13], [1.37, .08]]) { const hz = top * part * (.97 + .06 * r()), w = 2 * Math.PI * hz / rate, from = Math.round((at + .001 + .004 * r()) * rate), d = Math.exp(-1 / (long * (.5 + .3 / part) * rate)), n = Math.round(long * 6 * rate); if (w > 2.9) continue; let a = how * loud; for (let i = 0; i < n && from + i < o.length; i++) { o[from + i] += a * Math.sin(w * i) * Math.min(1, i / 5); a *= d; } }
}
/** The cold wide place it happens in; and all of it as loud as it can be. */
function room(o: Out, rate: number, wet: number) {
  const dry = o.slice(); for (const [ms, back] of [[29.7, .74], [37.1, .71], [41.3, .69], [47.9, .66]]) { const n = Math.round(ms / 1000 * rate), b = new Float32Array(n); let soft = 0; for (let i = 0; i < o.length; i++) { const v = b[i % n]; soft += (v - soft) * .72; b[i % n] = dry[i] + soft * back; o[i] += v * wet * .25; } }
  let top = 0; for (const v of o) top = Math.max(top, Math.abs(v)); if (top) for (let i = 0; i < o.length; i++) o[i] *= .9 / top; const end = Math.round(.08 * rate); for (let i = 0; i < end; i++) o[o.length - 1 - i] *= i / end; return o;
}

/** Frost that creeps over everything, thicker and thicker, and stops. */
export const creep = (long: number) => (rate: number) => {
  const o = new Float32Array(Math.round((long + .3) * rate)), r = seeded(7);
  for (let s = .02; s < long;) { const p = s / long; s += -Math.log(1 - r()) / (25 + 330 * p * p * (3 - 2 * p)); const loud = r() ** 5; tick(o, rate, s, (.12 + .9 * loud) * (.35 + .65 * p), .0004 + .0011 * r(), r); if (r() < .07) ring(o, rate, s, 4200 + 4200 * r(), (.05 + .16 * r()) * (.4 + .6 * p), .006 + .012 * r(), r); }
  return room(o, rate, .35);
};
/** One blow into thick ice, and the small cracks that go on from it. */
export const crack = (size: number, seed: number) => (rate: number) => {
  const o = new Float32Array(Math.round(1.3 * rate)), r = seeded(seed); snap(o, rate, .005, 1, 5200 + 1500 * r(), .035 + .03 * size, r);
  for (let i = 0; i < 9 + 14 * size; i++) { const s = .02 - Math.log(1 - r()) * .11, a = Math.exp(-s * 5); if (r() < .3) snap(o, rate, s, .3 * a * r(), 3500 + 4000 * r(), .016, r); else tick(o, rate, s, .8 * a * r(), .0015 + .001 * r(), r); }
  return room(o, rate, .55);
};
/** Nine heavy blades that come apart, and what falls from them. */
export const shatter = (rate: number) => {
  const o = new Float32Array(Math.round(3 * rate)), r = seeded(23); snap(o, rate, .005, 1.15, 6400, .075, r); snap(o, rate, .05, .7, 4300, .06, r); snap(o, rate, .115, .5, 5600, .05, r);
  for (let i = 0; i < 14; i++) ring(o, rate, .01 + .3 * r() ** 1.6, 1500 + 1500 * r(), .2 + .16 * r(), .07 + .07 * r(), r);
  for (let i = 0; i < 95; i++) { const s = .03 - Math.log(1 - r()) * .42; if (s < 2.5) ring(o, rate, s, 2900 + 5200 * r(), (.05 + .24 * r() ** 2) * Math.exp(-s * .9), .015 + .05 * r() ** 2, r); }
  for (let i = 0; i < 160; i++) { const s = -Math.log(1 - r()) * .3; if (s < 2.4) tick(o, rate, s, .3 * r() * Math.exp(-s * 1.4), .001, r); }
  return room(o, rate, .7);
};
/** The star of blades: one clear long ring, as when one strikes an icicle, and glitter after it. */
export const chime = (rate: number) => {
  const o = new Float32Array(Math.round(2.4 * rate)), r = seeded(41); [2350, 2790, 3520, 4430, 5270].forEach((hz, i) => ring(o, rate, .005 + i * .045, hz * (1 + .02 * r()), .3 - .03 * i, .16, r)); for (let i = 0; i < 40; i++) { const s = .1 + 1.5 * r(); ring(o, rate, s, 4500 + 4200 * r(), .05 * (1 - s / 1.8), .02 + .03 * r(), r); } return room(o, rate, .8);
};
