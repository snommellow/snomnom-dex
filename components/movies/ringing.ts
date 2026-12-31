// Something struck that rings: a bell, a cup, a string of glass.
import type { Sounds } from "./engine";

/** When, how high, how loud, how long it rings on, and from which side. */
export type Ring = (at: number, hz: number, how: number, long: number, side?: number) => void;
/** Overtones of a small bell: how high over the first, how loud, how soon each is gone. */
const OVER = [[1, 1, 1], [2.01, .38, .55], [2.76, .30, .42], [5.4, .13, .2]];
export const ringing = ({ make }: Sounds): Ring => (at, hz, how, long, side = 0) => make(at, (rate) => {
  const out = new Float32Array(Math.ceil(long * 1.4 * rate));
  for (const [high, loud, stays] of OVER) if (hz * high < rate * .45) for (let i = 0; i < out.length; i++) { const s = i / rate; out[i] += loud * .55 * Math.sin(2 * Math.PI * hz * high * s) * Math.exp(-s * 4.6 / (long * stays)) * Math.min(1, s / .002); }
  const fade = Math.min(out.length, Math.round(.02 * rate)); for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;
  return out;
}, how, side);
