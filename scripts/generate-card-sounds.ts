// Cuts the recordings of cards that the site plays out of Kenney's "Casino Audio" (kenney.nl/assets/casino-audio, CC0) and
// puts them one after the other into public/sounds/cards.wav, with where each one is in lib/card-clips.json. Only needed
// again to use other recordings:
//   for f in Audio/card*.ogg; do afconvert -f WAVE -d LEI16@32000 -c 1 $f wav/$(basename $f .ogg).wav; done
//   npx tsx scripts/generate-card-sounds.ts wav
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const RATE = 32000;
/** From where to where, in thousandths of a second. The rest is silence, or the next thing somebody did. */
const CUTS: Record<string, [file: string, from: number, to: number]> = {
  place1: ["card-place-1", 100, 270], place2: ["card-place-2", 90, 310], place3: ["card-place-3", 390, 560], place4: ["card-place-4", 235, 470],
  slide1: ["card-slide-1", 110, 250], slide2: ["card-slide-2", 35, 170], slide3: ["card-slide-3", 40, 160], slide4: ["card-slide-4", 0, 210], slide5: ["card-slide-5", 60, 240], slide6: ["card-slide-6", 110, 250], slide7: ["card-slide-7", 190, 450], slide8: ["card-slide-8", 190, 370],
  shove2: ["card-shove-2", 185, 520], shove3: ["card-shove-3", 115, 440], shove4: ["card-shove-4", 170, 540],
  open2: ["cards-pack-open-2", 60, 330], take1: ["cards-pack-take-out-1", 0, 400], take2: ["cards-pack-take-out-2", 0, 560],
};
function samplesOf(path: string): Float32Array {
  const b = readFileSync(path);
  let at = 12;
  while (b.toString("latin1", at, at + 4) !== "data") at += 8 + b.readUInt32LE(at + 4);
  if (b.readUInt32LE(24) !== RATE || b.readUInt16LE(22) !== 1) throw new Error(`${path} should have one channel at ${RATE} Hz`);
  return Float32Array.from({ length: b.readUInt32LE(at + 4) / 2 }, (_, i) => b.readInt16LE(at + 8 + i * 2) / 32768);
}
const parts: Float32Array[] = [], where: Record<string, [start: number, length: number, peak: number]> = {};
let total = 0;
for (const [name, [file, from, to]] of Object.entries(CUTS)) {
  const cut = samplesOf(join(process.argv[2], `${file}.wav`)).slice((from / 1000) * RATE, (to / 1000) * RATE), edge = RATE * 0.004, tail = RATE * 0.03;
  const step = RATE / 100;
  let most = 0, peak = 0;
  for (let i = 0; i + step <= cut.length; i += step) { const loud = cut.subarray(i, i + step).reduce((n, x) => n + x * x, 0); if (loud > most) { most = loud; peak = i; } }
  const gain = 0.24 / Math.sqrt(most / step);
  for (let i = 0; i < cut.length; i++) cut[i] = Math.tanh(cut[i] * gain) * Math.min(1, i / edge, (cut.length - 1 - i) / tail);
  // A little nothing in between, as the browser works out the samples in between at its own rate.
  const gap = new Float32Array(RATE * 0.01);
  where[name] = [total / RATE, cut.length / RATE, peak / RATE].map((x) => Math.round(x * 1e5) / 1e5) as [number, number, number];
  parts.push(cut, gap);
  total += cut.length + gap.length;
}
const wav = Buffer.alloc(44 + total * 2);
wav.write("RIFF", 0); wav.writeUInt32LE(36 + total * 2, 4); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(total * 2, 40);
let i = 44;
for (const part of parts) for (const x of part) i = wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x)) * 32767), i);
mkdirSync("public/sounds", { recursive: true });
writeFileSync("public/sounds/cards.wav", wav);
writeFileSync("lib/card-clips.json", `${JSON.stringify(where)}\n`);
console.log(`${Object.keys(where).length} clips, ${(total / RATE).toFixed(1)} seconds, ${Math.round(wav.length / 1024)} KB`);
