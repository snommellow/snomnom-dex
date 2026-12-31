// The Pokémon in dots, with steps drawn: for those who walk about on the shelves in alive mode. The list is public/walkers.json, made by scripts/generate-walkers.ts.
// Most are from the fans' collection at sprites.pmdcollab.org (CC BY-NC 4.0: not for money, and with the artists named); those who are not in it are from the
// followers of pokeemerald-expansion by the Rom Hacking Hideout, who ask to be named too, and lie in public/walkers.

export type Pose = "Walk" | "Idle" | "Sleep" | "Attack" | "Hurt" | "Eat";
export const POSES: Pose[] = ["Walk", "Idle", "Sleep", "Attack", "Hurt", "Eat"];
/** The file it is in, how wide and high one picture of it is, and how long each is shown, in sixtieths of a second. */
export type Sheet = [file: string, w: number, h: number, times: number[]];
/** `at` is its folder, or a file here with `own`. Its body is `w` by `h` dots, and its feet are `foot` dots below the middle of every picture. */
export interface Walker { at: string; own?: 1; w: number; h: number; foot: number; by: number[]; poses: Partial<Record<Pose, Sheet>> }
/** By number, and a form by its own name. `as`: who shows somebody else's, and who is a giant. */
export interface Walkers { names: string[]; who: Record<string, Walker>; as: Record<string, string>; giants: string[] }

const SHEETS = "https://cdn.jsdelivr.net/gh/PMDCollab/SpriteCollab@master/sprite/", OWN = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/walkers/`;
export const sheetUrl = (it: Pick<Walker, "at" | "own">, [file]: Sheet) => (it.own ? `${OWN}${it.at}.png` : `${SHEETS}${it.at}/${file}-Anim.png`);

/** Below one another: the ways it can look. */
export const ROWS = { down: 0, downRight: 1, right: 2, up: 4, left: 6, downLeft: 7 } as const;

/** A form nobody has drawn yet walks as whoever it is usually. */
export function walkerOf(all: Walkers, look: string, id: number): { it: Walker; giant: boolean; by: string[] } | undefined {
  const it = all.who[look] ?? all.who[all.as[look]] ?? all.who[id];
  return it && { it, giant: all.giants.includes(look), by: it.by.map((n) => all.names[n]).filter(Boolean) };
}

/** Which of its pictures is to be seen after so many sixtieths of a second; over and over, or once and then the last. */
export function pictureAt(times: number[], t: number, once = false): number {
  const all = times.reduce((a, b) => a + b, 0);
  if (!all) return 0;
  if (once && t >= all) return times.length - 1;
  let left = ((t % all) + all) % all;
  for (let i = 0; i < times.length; i++) { if (left < times[i]) return i; left -= times[i]; }
  return times.length - 1;
}

/** One pose out of the collection's own list. Some are only another one by a second name. */
export function poseIn(xml: string, name: string, deep = 0): Sheet | undefined {
  const part = xml.split("<Anim>").slice(1).find((a) => a.match(/<Name>([^<]+)</)?.[1] === name), n = (tag: string) => part?.match(new RegExp(`<${tag}>([^<]+)<`))?.[1];
  if (!part) return;
  const copy = n("CopyOf");
  if (copy) return deep < 3 ? poseIn(xml, copy, deep + 1) : undefined;
  const times = [...part.matchAll(/<Duration>(\d+)</g)].map((m) => Number(m[1])), w = Number(n("FrameWidth")), h = Number(n("FrameHeight"));
  return w && h && times.length ? [name, w, h, times] : undefined;
}

const LARGE = 6.5;
/** How large one dot is, for somebody `high` dots high who is to be so `tall`: as near as whole points of the screen allow, never too small to make out and never like building blocks. */
export const dotFor = (tall: number, high: number, fine = 1): number => { const f = Math.max(1, fine || 1); return Math.max(Math.ceil(1.5 * f), Math.min(Math.round(LARGE * f), Math.round((tall / high) * f))) / f; };
