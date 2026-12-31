// The sound of a movie: water, wind and thunder are made here, the cries are their own.
import { soundSwitch } from "@/lib/bookSounds";
import { cryUrl } from "@/lib/typeWorlds";
import type { Movie, Sounds } from "./engine";

/** Beside the app's other sounds, which are soft. */
const LOUD = .3;
let ears: AudioContext | undefined, hiss: AudioBuffer | undefined, deep: AudioBuffer | undefined;
/** What was worked out once is kept. */
const made = new Map<(rate: number) => Float32Array, AudioBuffer>();
const files = new Map<number, Promise<ArrayBuffer | undefined>>();
const file = (who: number) => { let f = files.get(who); if (!f) files.set(who, f = fetch(cryUrl(`/${who}.png`, who)!).then((r) => (r.ok ? r.arrayBuffer() : undefined)).catch(() => { files.delete(who); return undefined; })); return f; };
/** Has the cries come, so that they are there when they are due. */
export const fetchVoices = (movie: Movie) => { if (soundSwitch.on()) movie.voices.forEach((v) => void file(v)); };
/** Plays all of it from now on, `wait` seconds later. What comes back fades it away. */
export function playScore(movie: Movie, wait: number): (ms?: number) => void {
  if (!soundSwitch.on()) return () => {};
  let c: AudioContext;
  try { c = ears ??= new AudioContext(); } catch { return () => {}; }
  void c.resume();
  if (!hiss || !deep) {
    const n = c.sampleRate * 3; hiss = c.createBuffer(1, n, c.sampleRate); deep = c.createBuffer(1, n, c.sampleRate);
    const d = hiss.getChannelData(0), e = deep.getChannelData(0); let low = 0;
    for (let i = 0; i < n; i++) { d[i] = Math.random() * 2 - 1; low = (low + .02 * d[i]) / 1.02; e[i] = low * 3.4; }
  }
  const out = c.createGain(), soft = c.createDynamicsCompressor(), t0 = c.currentTime + .03 + wait, playing: AudioScheduledSourceNode[] = [], noise = [hiss, deep]; let over = false;
  out.gain.value = LOUD; out.connect(soft).connect(c.destination);
  const s: Sounds = {
    wind: (at, long, { deep: low, kind = "bandpass", tone, loud, q = .8, pan = [0, 0] }) => {
      const now = t0 + at, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner();
      src.buffer = noise[low ? 1 : 0]; src.loop = true; f.type = kind; f.Q.value = q; g.gain.setValueAtTime(0, now);
      tone.forEach(([x, v], i) => (i ? f.frequency.exponentialRampToValueAtTime(v, now + x * long) : f.frequency.setValueAtTime(v, now))); loud.forEach(([x, v]) => g.gain.linearRampToValueAtTime(v, now + x * long + .001)); g.gain.linearRampToValueAtTime(0, now + long);
      p.pan.setValueAtTime(pan[0], now); p.pan.linearRampToValueAtTime(pan[1], now + long); src.connect(f).connect(g).connect(p).connect(out); src.start(now, Math.random() * 2); src.stop(now + long + .05); playing.push(src);
    },
    thud: (at, from, to, long, how) => { const now = t0 + at, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(from, now); o.frequency.exponentialRampToValueAtTime(to, now + long * .7); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(how, now + .012); g.gain.exponentialRampToValueAtTime(.001, now + long); o.connect(g).connect(out); o.start(now); o.stop(now + long + .05); playing.push(o); },
    make: (at, dots, how, pan = 0) => { let b = made.get(dots); if (!b) { const d = dots(c.sampleRate); b = c.createBuffer(1, d.length, c.sampleRate); b.getChannelData(0).set(d); made.set(dots, b); } const src = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); src.buffer = b; g.gain.value = how; p.pan.value = pan; src.connect(g).connect(p).connect(out); src.start(t0 + at); playing.push(src); },
    say: (who, at, how, rate) => { void file(who).then((f) => f && c.decodeAudioData(f.slice(0))).then((b) => { const when = t0 + at; if (!b || over || when < c.currentTime) return; const src = c.createBufferSource(), g = c.createGain(); src.buffer = b; src.playbackRate.value = rate; g.gain.value = how; src.connect(g).connect(out); src.start(when); playing.push(src); }).catch(() => {}); },
  };
  movie.score(s);
  return (ms = 400) => { if (over) return; over = true; const now = c.currentTime; out.gain.setValueAtTime(out.gain.value, now); out.gain.linearRampToValueAtTime(0, now + ms / 1000); setTimeout(() => { for (const p of playing) p.stop(); out.disconnect(); soft.disconnect(); }, ms + 40); };
}
