// What the first three generations' own games drew: their things and little Pokémon, in the colours those had on their screens.
// The later games' pictures of the bag are in PokeAPI's collection, but that has only the newer drawings of the old things.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import type { Thing, Walker } from "../lib/shopDecor";

type Rgb = [number, number, number];
const PRET = "https://cdn.jsdelivr.net/gh/pret/", TREE = "https://api.github.com/repos/pret/pokefirered/git/trees/master:graphics/items/icons";
/** Of a screen with four tones: the palest is where one sees through. Yellow had its own colours, and Crystal's people and things each one of these (gfx/overworld/npc_sprites.pal). */
const INK: Rgb = [16, 16, 16], SKIN: Rgb = [255, 156, 82], five = (r: number, g: number, b: number): Rgb => [r, g, b].map((n) => Math.round((n / 31) * 255)) as Rgb;
const TONES = { grey: [[248, 248, 248], [168, 168, 168], INK], red: [SKIN, five(31, 7, 1), INK], blue: [SKIN, five(10, 9, 31), INK], green: [SKIN, five(7, 23, 3), INK], brown: [SKIN, five(15, 10, 3), INK], pink: [SKIN, five(30, 10, 6), INK], silver: [[255, 255, 255], five(13, 13, 13), INK], tree: [five(12, 25, 1), five(5, 14, 0), five(7, 7, 7)], rock: [five(24, 18, 7), five(20, 15, 3), five(7, 7, 7)] } satisfies Record<string, [Rgb, Rgb, Rgb]>;
type Tone = keyof typeof TONES;
const FIRST = ["poke_ball", "fossil", "old_amber", "pokedex", "paper", "clipboard", "boulder", "snorlax"];
const SECOND: Record<string, Tone> = { poke_ball: "red", pokedex: "red", paper: "blue", fruit_tree: "tree", rock: "rock", boulder: "rock", n64: "brown", snes: "silver", famicom: "red", virtual_boy: "red", gold_trophy: "brown", silver_trophy: "silver", surfing_pikachu: "brown" };
/** Who the drawings that stood for many are taken for here: they walk to the left in the third picture, and in the last. */
const WALK1 = { bird: 16, fairy: 35, seel: 86, monster: 104 }, WALK2: Record<string, [number, Tone]> = { pikachu: [25, "brown"], oddish: [43, "blue"], jigglypuff: [39, "pink"], poliwag: [60, "blue"], diglett: [50, "brown"], voltorb: [100, "red"], geodude: [74, "rock"], clefairy: [35, "pink"], caterpillar: [10, "green"], squirtle: [7, "blue"], bulbasaur: [1, "green"], charmander: [4, "red"], bat: [41, "blue"], slowpoke: [79, "pink"], staryu: [120, "brown"], fox: [37, "red"] };
/** Nothing that opens doors, no letters and no papers. */
const NO = /ticket|key|mail|letter|pass|voucher|tm_|parcel|arrow|question|mark|tag|case|berry$|scanner|room|bicycle|bike|rod|checker|pouch|devon|contest|powder_jar|teachy|seeker|town_map|exp_share|in_battle|meteorite|orb$/, BERRIES = /^(oran|cheri|chesto|pecha|rawst|aspear|leppa|persim|lum|sitrus|razz|bluk|nanab|wepear|pinap)_berry$/;

interface Raw { data: Buffer; w: number; h: number }
const cut = async (png: Buffer, at: { left: number; top: number; width: number; height: number }): Promise<Raw> => ({ data: await sharp(png).extract(at).ensureAlpha().raw().toBuffer(), w: at.width, h: at.height });
/** Four tones made its colours, or the colour of its corner made clear. */
function paint({ data, w, h }: Raw, tone?: Tone): Raw {
  const out = Buffer.from(data), back = data.subarray(0, 3);
  for (let i = 0; i < out.length; i += 4) {
    if (!tone) { if (out[i] === back[0] && out[i + 1] === back[1] && out[i + 2] === back[2]) out.fill(0, i, i + 4); continue; }
    const shade = Math.min(3, Math.round((255 - data[i]) / 85));
    if (!shade || !data[i + 3]) out.fill(0, i, i + 4); else out.set([...TONES[tone][shade - 1], 255], i);
  }
  return { data: out, w, h };
}
const under = ({ data, w, h }: Raw) => { for (let y = h - 1; y >= 0; y--) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3]) return h - 1 - y; return 0; };
const pngOf = (r: Raw) => sharp(r.data, { raw: { width: r.w, height: r.h, channels: 4 } }).png({ palette: true }).toBuffer();
/** In rows as those of the later games are: how it looks down, to the right and to the left. */
async function sheet(front: Raw, left: Raw[]): Promise<Buffer> {
  const { w, h } = front, n = left.length, put = (r: Raw, x: number, y: number, flip = false) => (flip ? sharp(r.data, { raw: { width: w, height: h, channels: 4 } }).flop() : sharp(r.data, { raw: { width: w, height: h, channels: 4 } })).png().toBuffer().then((input) => ({ input, left: x * w, top: y * h }));
  return sharp({ create: { width: w * n, height: h * 8, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(await Promise.all(left.flatMap((l, i) => [put(front, i, 0), put(l, i, 2, true), put(l, i, 6)]))).png({ palette: true }).toBuffer();
}

export async function oldDecor(dir: string, load: (url: string) => Promise<Buffer>): Promise<{ items: Record<string, Thing[]>; walkers: Walker[] }> {
  const items: Record<string, Thing[]> = { 1: [], 2: [], 3: [] }, walkers: Walker[] = [], files = new Map<string, Buffer>();
  const thing = async (gen: 1 | 2 | 3, name: string, url: string, tone?: Tone) => {
    const png = await load(url), { width = 16, height = 16 } = await sharp(png).metadata(), size = Math.min(width, height, 32), it = paint(await cut(png, { left: 0, top: 0, width: size, height: size }), tone);
    files.set(`${gen}/${name}.png`, await pngOf(it));
    items[gen].push([`own/${gen}/${name}.png`, 1, Math.round((under(it) / it.h) * 100)]);
  };
  const walker = async (gen: 1 | 2, id: number, url: string, tone: Tone) => {
    const png = await load(url), part = async (n: number) => paint(await cut(png, { left: 0, top: n * 16, width: 16, height: 16 }), tone), front = await part(0), left = gen === 1 ? [await part(2), await part(5)] : [front, await part(1)];
    files.set(`${gen}/walk-${id}.png`, await sheet(front, left));
    walkers.push({ id, gen, w: 16, h: 16, frames: 2, foot: Math.min(...left.map(under)), time: 26, by: [], own: 1 });
  };
  const third = (JSON.parse((await load(TREE)).toString()) as { tree: { path: string }[] }).tree.map((f) => f.path.replace(/\.png$/, "")).filter((n) => BERRIES.test(n) || !NO.test(n));
  await Promise.all([
    ...FIRST.map((n) => thing(1, n, `${PRET}pokered@master/gfx/sprites/${n}.png`, "grey")),
    ...Object.entries(SECOND).map(([n, t]) => thing(2, n, `${PRET}pokecrystal@master/gfx/sprites/${n}.png`, t)),
    ...third.map((n) => thing(3, n, `${PRET}pokefirered@master/graphics/items/icons/${n}.png`)),
    ...Object.entries(WALK1).map(([n, id]) => walker(1, id, `${PRET}pokered@master/gfx/sprites/${n}.png`, "grey")),
    ...Object.entries(WALK2).map(([n, [id, t]]) => walker(2, id, `${PRET}pokecrystal@master/gfx/icons/${n}.png`, t)),
  ]);
  if (items[1].length < 6 || items[2].length < 9 || items[3].length < 40) throw new Error("The old games' pictures were moved.");
  rmSync(dir, { recursive: true, force: true });
  for (const gen of [1, 2, 3]) mkdirSync(`${dir}/${gen}`, { recursive: true });
  for (const [name, png] of files) writeFileSync(`${dir}/${name}`, png);
  for (const all of Object.values(items)) all.sort((a, b) => a[0].localeCompare(b[0]));
  return { items, walkers: walkers.sort((a, b) => a.gen - b.gen || a.id - b.id) };
}
