// What stands about in a card shop, by generation: only what there was in the games of its time. and drawn as those did. Made by scripts/generate-shop-decor.ts.
// The Pokémon that walk about are from the fans' collection at sprites.pmdcollab.org (CC BY-NC 4.0: not for money, and with the artists named).

/** Its picture, 1 for one that was new then, and how much of the picture is empty below it, in percent. */
export type Thing = [file: string, fresh: 0 | 1, under: number];
export interface Walker { id: number; gen: number; w: number; h: number; frames: number; /** Empty dots under its feet. */ foot: number; /** Sixtieths of a second for all its steps. */ time: number; by: string[]; /** Out of the games of its generation themselves, and only for that. */ own?: 1 }
export interface Decor { items: Record<string, Thing[]>; walkers: Walker[] }
export interface Seen { name: string; kind: string; gens: number[]; small?: Pictured; large?: Pictured }
export interface Pictured { file: string; under: number }

/** Up to here everything was drawn in dots; Sun and Moon still had it so in the bag. */
export const LAST_DOTS = 7;
/** What belongs in the shop of each generation. The newest one's things are for all that come after, until those have their own. */
export function sorted(all: Seen[], walkers: Walker[]): Decor {
  const items: Record<string, Thing[]> = {}, last = Math.max(...all.flatMap((i) => i.gens));
  for (let gen = 1; gen <= last; gen++) {
    items[gen] = all.flatMap((i) => {
      const it = gen <= LAST_DOTS ? i.small : i.large;
      // A few are missing in the list of one game in between; none was there before it first came.
      return it && i.gens.includes(gen) ? [[it.file, i.gens[0] === gen ? 1 : 0, it.under] as Thing] : [];
    });
  }
  return { items, walkers };
}
const ICONS = "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/items/", SHEETS = "https://cdn.jsdelivr.net/gh/PMDCollab/SpriteCollab@master/sprite/";
const BASE = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/decor/`;
/** Those of the first three generations lie here, in public/decor (scripts/oldDecor.ts). */
export const iconOf = (file: string) => (file.startsWith("own/") ? BASE + file.slice(4) : ICONS + file);
export const sheetOf = ({ id, gen, own }: Pick<Walker, "id" | "gen" | "own">) => (own ? `${BASE}${gen}/walk-${id}.png` : `${SHEETS}${String(id).padStart(4, "0")}/Walk-Anim.png`);
/** So wide is a dot: the first two generations' screens had fewer of them. */
export const dotOf = (gen: number) => (gen < 3 ? 3 : 2);

const pick = <T,>(all: T[], n: number, random: () => number): T[] => { const left = [...all], out: T[] = []; while (left.length && out.length < n) out.push(left.splice(Math.floor(random() * left.length), 1)[0]); return out; };
/** What sort of thing it is goes by the end of its name: two berries next to each other are one too many. */
const sort = ([file]: Thing) => { const name = file.split("/").at(-1)!.replace(/\.png$/, ""); return /ite(-[xyz])?$/.test(name) ? "ite" : name.split(/[-_]/).at(-1)!; };
/** So many things for a visit: half of them new in that generation, and the everyday ones with them. */
export function thingsFor(decor: Decor, gen: number, n: number, random: () => number): Thing[] {
  const last = Math.max(...Object.keys(decor.items).map(Number)), all = decor.items[Math.min(gen, last)] ?? [], out: Thing[] = [];
  const add = (from: Thing[], most: number) => { for (const i of pick(from, from.length, random)) if (out.length < most && !out.some((o) => sort(o) === sort(i))) out.push(i); };
  add(all.filter((i) => i[1]), Math.ceil(n / 2));
  add(all.some((i) => !i[1]) ? all.filter((i) => !i[1]) : all, n);
  return pick(out, n, random);
}
/** Who walks about: one that was new then, and others one knew. Where the games had some themselves, only those. */
export function walkersFor(decor: Decor, gen: number, n: number, random: () => number): Walker[] {
  const theirs = decor.walkers.filter((w) => w.own && w.gen === gen);
  if (theirs.length) return pick(theirs, n, random);
  const all = decor.walkers.filter((w) => !w.own && w.gen <= gen), newest = Math.max(...all.map((w) => w.gen)), own = pick(all.filter((w) => w.gen === newest), 1, random);
  return [...own, ...pick(all.filter((w) => !own.includes(w)), n - own.length, random)];
}
