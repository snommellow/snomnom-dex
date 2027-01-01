// What a binder is made of: a texture pressed into its cover, its back and its pages. What it is comes from the name of the set, or else from
// the Pokémon it is about, so that one that comes out tomorrow has its own too; how it runs is different for every single one.
export const GRAINS = ["leather", "metal", "wood", "water", "cloud", "stone", "shard", "scale", "vein", "flame", "weave", "reed", "ring", "dent", "satin", "hex", "ripple", "rib"] as const;
export type Grain = (typeof GRAINS)[number];

const WORDS: [RegExp, Grain][] = [
  [/\b(gym|arena|league|stadium|champion\w*|tournament|world championships?)/i, "ring"],
  [/\b(rocket\w*|dark\w*|shadows?|obsidian|black(?! star)|rebel|pitch|bandit)/i, "leather"],
  [/\b(fossil|ancient|origins?|primal|ruins?|undaunted|rising rivals)/i, "stone"],
  [/\b(jungle|forest|grove|leaf\w*|garden|meadow|masquerade)/i, "reed"],
  [/\b(fire|flash ?fire|flames?|blaz\w*|ablaze|burn\w*|flares?|inferno|magma)/i, "flame"],
  [/\b(storm\w*|thunder\w*|volt\w*|sparks?|bolt|tempest)/i, "vein"],
  [/\b(seas?|ocean\w*|tides?|aqua\w*|islands?|springs?|river)\b/i, "water"],
  [/\b(sand\w*|desert)/i, "ripple"],
  [/\b(frost\w*|ice|icy|freez\w*|chill\w*|snow\w*|winter|crystal|diamond|gems?|treasures?|prism\w*|jewel|crown)/i, "shard"],
  [/\b(plasma|steam|steel|gears?|machine|platinum|metal\w*|silver|gold|neo)\b/i, "metal"],
  [/\b(dragons?|majesty)/i, "scale"],
  [/\b(sky\w*|skies|winds?|wings?|celest\w*|heroes)\b/i, "cloud"],
  [/\b(moons?|lunar|twilight|eclipse|night|stars?|stellar|astral|cosmic|galax\w*|constell\w*)\b/i, "dent"],
  [/\b(dimension\w*|extradimension\w*|space\w*|tempor\w*|paradox|rift|aura|delta|ultra|phantom\w*|phantasm\w*|lost|fable|fates?)\b/i, "satin"],
  [/\b(fists?|battle|clash|strikers?|strike|fight\w*|rivals?|styles?)/i, "rib"],
];
const OF_TYPE: Record<string, Grain> = {
  normal: "weave", fire: "flame", water: "water", grass: "reed", electric: "vein", ice: "shard", fighting: "rib", poison: "hex", ground: "ripple", flying: "cloud", psychic: "satin", bug: "hex", rock: "stone", ghost: "cloud", dragon: "scale", dark: "leather", steel: "metal", fairy: "dent",
};
/** `types` are those of the Pokémon it is about, the first one first. */
export const grainOf = (name: string, types: string[] = []): Grain | undefined => WORDS.find(([word]) => word.test(name))?.[1] ?? types.map((t) => OF_TYPE[t]).find(Boolean);

const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
/** The same numbers for the same binder, always. */
function dice(seed: number) { let n = seed; return () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const SIZE = 240, noise = (kind: "fractalNoise" | "turbulence", x: number, y: number, octaves: number, seed: number) => `<feTurbulence type="${kind}" baseFrequency="${x.toFixed(4)} ${y.toFixed(4)}" numOctaves="${octaves}" seed="${seed}" stitchTiles="stitch" x="0" y="0" width="${SIZE}" height="${SIZE}" result="n"/><feTile/>`;
/** How high it is there comes from red, for the light. */
const HIGH = (rows = "1 0 0 0 0") => `<feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ${rows}"/>`;
const light = (deep: number, from: number) => `<feDiffuseLighting surfaceScale="${deep.toFixed(2)}" diffuseConstant="1" lighting-color="#fff"><feDistantLight azimuth="${from}" elevation="30"/></feDiffuseLighting>`;

/** One tile of it, gray: lighter than the middle is lit, darker is in the shade. */
export function grainTile(grain: Grain, id: string): string {
  const seed = hash(id), roll = dice(seed), n = seed % 997, by = .78 + roll() * .5, from = [225, 250, 200][Math.floor(roll() * 3)];
  let shapes = "", filter = "", deep = 3;
  const grid = (across: number, draw: (x: number, y: number, w: number, i: number, j: number) => string) => { const w = SIZE / across; let s = ""; for (let j = -2; j <= across + 1; j++) for (let i = -2; i <= across + 1; i++) s += draw(i * w, j * w, w, (i + across * 2) % across, (j + across * 2) % across); return s; };
  switch (grain) {
    case "leather": filter = noise("turbulence", .05 * by, .05 * by, 3, n) + HIGH("1.6 0 0 0 0"); deep = 4; break;
    case "metal": filter = noise("fractalNoise", .004, .5 * by, 3, n) + HIGH(); deep = 2.4; break;
    case "wood": filter = noise("fractalNoise", .006 * by, .085 * by, 4, n) + HIGH(); deep = 7; break;
    case "water": filter = noise("turbulence", .013 * by, .034 * by, 2, n) + HIGH("1.4 0 0 0 0"); deep = 13; break;
    case "cloud": filter = noise("fractalNoise", .014 * by, .02 * by, 4, n) + HIGH(); deep = 22; break;
    case "stone": filter = noise("fractalNoise", .03 * by, .03 * by, 6, n) + HIGH(); deep = 14; break;
    case "flame": filter = noise("turbulence", .036 * by, .009 * by, 2, n) + HIGH("1.5 0 0 0 0"); deep = 10; break;
    case "ripple": filter = noise("fractalNoise", .008 * by, .05 * by, 2, n) + HIGH(); deep = 14; break;
    // Where the waves cross, a thin ridge runs, like lightning.
    case "vein": filter = noise("turbulence", .017 * by, .021 * by, 2, n) + HIGH("1 0 0 0 0") + `<feComponentTransfer><feFuncA type="table" tableValues="1 .35 .12 .04 0 0 0 0 0 0"/></feComponentTransfer>`; deep = 6; break;
    // The lines of a map, softly.
    case "satin": filter = noise("fractalNoise", .009 * by, .012 * by, 2, n) + HIGH("1 0 0 0 0") + `<feComponentTransfer><feFuncA type="table" tableValues="0 1 0 1 0 1 0 1 0 1 0 1 0 1 0 1 0"/></feComponentTransfer>`; deep = 6; break;
    case "shard": {
      const c = 5 + Math.floor(roll() * 3), w = SIZE / c, at = Array.from({ length: c * c }, () => [(roll() - .5) * w * .8, (roll() - .5) * w * .8]), tone = Array.from({ length: c * c * 2 }, () => Math.round(92 + roll() * 80));
      const p = (i: number, j: number) => { const k = ((j + c * 2) % c) * c + ((i + c * 2) % c); return `${(i * w + at[k][0]).toFixed(1)},${(j * w + at[k][1]).toFixed(1)}`; };
      for (let j = -1; j <= c; j++) for (let i = -1; i <= c; i++) { const k = (((j + c) % c) * c + ((i + c) % c)) * 2; [[p(i, j), p(i + 1, j), p(i, j + 1)], [p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]].forEach((t, m) => { const g = tone[k + m]; shapes += `<path d="M${t.join("L")}Z" fill="rgb(${g},${g},${g})" stroke="rgb(${g + 22},${g + 22},${g + 22})" stroke-width=".8"/>`; }); }
      break;
    }
    case "scale": { const c = 2 * Math.round((8 + roll() * 4) / 2), w = SIZE / c, h = w / 2; for (let j = c * 2 + 2; j >= -2; j--) for (let i = -2; i <= c + 1; i++) shapes += `<circle cx="${(i * w + (((j % 2) + 2) % 2) * w / 2).toFixed(1)}" cy="${(j * h).toFixed(1)}" r="${(w * .56).toFixed(1)}" fill="url(#c)" stroke="#4c4c4c" stroke-width="1.6"/>`; break; }
    case "weave": { const c = 2 * Math.round((14 + roll() * 8) / 2); shapes = grid(c, (x, y, w, i, j) => ((i + j) % 2 ? `<rect x="${x + w * .06}" y="${y + w * .2}" width="${w * .88}" height="${w * .6}" rx="${w * .28}"/>` : `<rect x="${x + w * .2}" y="${y + w * .06}" width="${w * .6}" height="${w * .88}" rx="${w * .28}"/>`)); filter = "soft"; deep = 3; break; }
    // Leaves laid over and under each other, as a mat.
    case "reed": { const c = 2 * Math.round((5 + roll() * 3) / 2); shapes = grid(c, (x, y, w, i, j) => [0, 1, 2, 3].map((k) => ((i + j) % 2 ? `<rect x="${x + 1}" y="${y + (k + .1) * w / 4}" width="${w - 2}" height="${w * .2}" rx="2.4"/>` : `<rect x="${x + (k + .1) * w / 4}" y="${y + 1}" width="${w * .2}" height="${w - 2}" rx="2.4"/>`)).join("")); filter = "soft"; deep = 4; break; }
    // The stands round an arena: one round for all of it (it is laid larger than the others, see `grainSize`).
    case "ring": { const x = SIZE * (.35 + roll() * .3), y = SIZE * (.35 + roll() * .3), step = 4.6 + roll() * 3; for (let r = step * .6; r < SIZE; r += step) shapes += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="none" stroke="#000" stroke-width="${(step * .55).toFixed(1)}"/>`; filter = "soft"; deep = 1.2; break; }
    case "dent": { const c = 7 + Math.floor(roll() * 4), at = Array.from({ length: c * c }, () => [roll() * .5, roll() * .5, .3 + roll() * .3]); shapes = grid(c, (x, y, w, i, j) => { const [a, b, r] = at[j * c + i]; return `<circle cx="${(x + w * (.25 + a)).toFixed(1)}" cy="${(y + w * (.25 + b)).toFixed(1)}" r="${(w * r).toFixed(1)}" fill="url(#s)"/>`; }); filter = "soft"; deep = -5; break; }
    case "hex": { const c = 2 * Math.round((7 + roll() * 3) / 2), w = SIZE / c, h = SIZE / (2 * Math.round(SIZE / (w * .866) / 2)); for (let j = -1; j * h < SIZE + h; j++) for (let i = -1; i <= c + 1; i++) { const x = i * w + (((j % 2) + 2) % 2) * w / 2, y = j * h, r = w * .5; shapes += `<path d="M${Array.from({ length: 6 }, (_, k) => `${(x + Math.sin(k * Math.PI / 3) * r).toFixed(1)},${(y - Math.cos(k * Math.PI / 3) * r).toFixed(1)}`).join("L")}Z"/>`; } filter = "soft"; deep = 3.2; break; }
    case "rib": { const c = 7 + Math.floor(roll() * 5), w = SIZE / c, way = roll() < .5 ? 1 : -1; for (let i = -c - 2; i <= c * 2 + 2; i++) shapes += `<path d="M${(i * w - way * 20).toFixed(1)},-20L${(i * w + way * (SIZE + 20)).toFixed(1)},${SIZE + 20}" stroke="#000" stroke-width="${(w * .42).toFixed(1)}"/>`; filter = "soft"; deep = 4.6; break; }
  }
  const box = `x="-20" y="-20" width="${SIZE + 40}" height="${SIZE + 40}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"`;
  const body = !filter ? shapes : filter === "soft" ? `<g filter="url(#f)">${shapes}</g>` : `<rect x="-20" y="-20" width="${SIZE + 40}" height="${SIZE + 40}" filter="url(#f)"/>`;
  // Pressed shapes are of something as well: a little roughness lies on them.
  const defs = `<radialGradient id="s"><stop offset="0"/><stop offset=".75" stop-opacity=".6"/><stop offset="1" stop-opacity="0"/></radialGradient><radialGradient id="c" cy=".35" r=".68"><stop offset="0" stop-color="#6a6a6a"/><stop offset=".7" stop-color="#8c8c8c"/><stop offset="1" stop-color="#c4c4c4"/></radialGradient>${filter ? `<filter id="f" ${box}>${filter === "soft" ? `<feGaussianBlur in="SourceAlpha" stdDeviation="${grain === "ring" ? .8 : 1.6}"/>` : filter}${light(deep, from)}</filter>` : ""}<filter id="r" ${box}>${noise("fractalNoise", .8, .8, 2, n)}<feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 .9 0 0 0 -.33"/></filter>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}"><defs>${defs}</defs><rect width="100%" height="100%" fill="#808080"/>${body}<rect x="-20" y="-20" width="${SIZE + 40}" height="${SIZE + 40}" filter="url(#r)" opacity=".35"/></svg>`;
}
/** How wide a tile lies on a cover, and on a page of the open binder. It is fine, and the styles lay most of the color over it: from a step back it is one color, up close one sees what it is made of. */
export const grainSize = (grain: Grain): [cover: number, page: number] => (grain === "ring" ? [230, 1100] : [84, 180]);
const made = new Map<string, string>();
/** What the styles need to lay it: a picture that repeats without a seam, and how large. */
export const grainStyle = (grain: Grain | undefined, id: string): Record<string, string> => (grain ? { "--grain": grainUrl(grain, id)!, "--grain-at": `${grainSize(grain)[0]}px`, "--grain-page": `${grainSize(grain)[1]}px` } : {});
function grainUrl(grain: Grain | undefined, id: string): string | undefined {
  if (!grain) return;
  const key = `${grain} ${id}`;
  if (!made.has(key)) made.set(key, `url("data:image/svg+xml,${encodeURIComponent(grainTile(grain, id))}")`);
  return made.get(key);
}
/** A binder of one's own is what its name says, or anything. */
export const ownGrain = (id: string, name: string): Grain => grainOf(name) ?? (["leather", "weave", "metal", "satin", "wood", "dent"] as const)[hash(id) % 6];
