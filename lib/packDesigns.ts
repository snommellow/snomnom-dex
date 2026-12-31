// Which picture of a single pack is of which set, and which of them a set already has. The pictures are from a collection of all English
// packs, a folder for every set, named like "swsh12/packshots/SWSH12_Booster_Lugia.webp". scripts/packDesigns.ts keeps the answers.
import type { PackLook } from "./packLook";

/** One more design of a set's packs. */
export interface PackDesign { src: string; look: PackLook }
/** The list of its sets: which folder has which name. */
export interface Folder { id: string; name: string }
export const bare = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
/** Its sets in other languages stand in the same list, and are left out. */
export const foldersIn = (list: string): Folder[] => [...list.matchAll(/^\|\s*(\S+)\s*\|\s*en\s*\|\s*(.*?)\s*\|/gm)].map(([, id, name]) => ({ id, name }));
/** "sv03.5" is "sv3pt5" there. */
const there = (id: string) => id.toLowerCase().replace(/^([a-z]+)0+(?=\d)/, "$1").replace(".", "pt");
/** The pictures of every set, by its name or else its number. The cards of a gallery come in the packs of the set it is named after. */
export function designsOf(paths: string[], folders: Folder[], sets: { id: string; name: string }[]): Record<string, string[]> {
  const files = new Map<string, string[]>(), out: Record<string, string[]> = {};
  for (const path of paths) { const id = /^([^/]+)\/packshots\/[^/]+\.(?:webp|png|jpe?g)$/i.exec(path)?.[1]; if (id) files.set(id, [...(files.get(id) ?? []), path]); }
  const main = (s: { id: string; name: string }) => sets.filter((o) => o.id !== s.id && o.name.length > 1 && bare(s.name).startsWith(`${bare(o.name)} `) && /(gallery|shiny vault|collection|energy)$/i.test(s.name)).sort((a, b) => b.name.length - a.name.length)[0];
  for (const set of sets) { const from = main(set) ?? set, own = files.get(folders.find((f) => bare(f.name) === bare(from.name))?.id ?? "") ?? files.get(there(from.id)); if (own) out[set.id] = own; }
  return out;
}

export interface Pixels { data: Uint8Array; width: number; height: number }
/** What is in the middle of a pack, where the picture is and not the words, in few colours. */
export function heart({ data, width, height }: Pixels, [x, y, w, h]: PackLook["box"]): number[] {
  const out: number[] = [], N = 14;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const sum = [0, 0, 0], x0 = Math.floor((x + w * (0.1 + (0.8 * i) / N)) * width), x1 = Math.max(x0 + 1, Math.floor((x + w * (0.1 + (0.8 * (i + 1)) / N)) * width)), y0 = Math.floor((y + h * (0.29 + (0.43 * j) / N)) * height), y1 = Math.max(y0 + 1, Math.floor((y + h * (0.29 + (0.43 * (j + 1)) / N)) * height));
    let n = 0;
    for (let b = y0; b < y1; b++) for (let a = x0; a < x1; a++) { const at = (b * width + a) * 4; for (let c = 0; c < 3; c++) sum[c] += data[at + c] ?? 0; n++; }
    out.push(...sum.map((s) => s / n));
  }
  return out;
}
/** The same a little moved and larger or smaller: a pack is photographed with more or less of its foil around it. */
export function hearts(pixels: Pixels, [x, y, w, h]: PackLook["box"]): number[][] {
  const out: number[][] = [];
  for (const wide of [1, 0.92, 1.07]) for (const high of [1, 0.9, 1.1]) for (const dx of [0, -0.05, 0.05]) for (const dy of [0, -0.06, 0.06]) out.push(heart(pixels, [x + (w * (1 - wide)) / 2 + dx * w, y + (h * (1 - high)) / 2 + dy * h, w * wide, h * high]));
  return out;
}
/** 1 for the same picture, about 0 for two that have nothing in common. */
export function alike(a: number[], b: number[]): number {
  let sum = 0;
  for (let c = 0; c < 3; c++) {
    const own = (v: number[]) => { const p = v.filter((_, i) => i % 3 === c), mean = p.reduce((n, x) => n + x, 0) / p.length; return p.map((x) => x - mean); }, p = own(a), q = own(b), long = (v: number[]) => Math.hypot(...v) || 1;
    sum += p.reduce((n, x, i) => n + x * q[i], 0) / long(p) / long(q);
  }
  return sum / 3;
}
/** How alike at best. */
export const likeness = (has: number[][], a: number[]) => Math.max(...has.map((h) => alike(h, a)));
/** The ones that a set doesn't have yet: every pack it has is at most one of them, the most alike first. A photo of old foil is never very alike, but clearly more so than all the others. */
export function missing(has: number[][][], all: number[][], same = 0.6): number[] {
  const pairs = has.flatMap((h, i) => {
    const likes = all.map((a) => likeness(h, a)), sorted = likes.toSorted((a, b) => b - a);
    return likes.map((like, j) => ({ i, j, like })).filter((p) => p.like >= same || (p.like === sorted[0] && p.like > 0.45 && p.like - (sorted[1] ?? 0) > 0.14));
  }).sort((a, b) => b.like - a.like), done = new Set<number>(), taken = new Set<number>();
  for (const { i, j } of pairs) if (!done.has(i) && !taken.has(j)) { done.add(i); taken.add(j); }
  return all.flatMap((_, j) => (taken.has(j) ? [] : [j]));
}
/** Each design once, where there are two pictures of one: the first. */
export function single(all: number[][], same = 0.97): number[] {
  const out: number[] = [];
  all.forEach((a, i) => { if (!out.some((j) => alike(all[j], a) >= same)) out.push(i); });
  return out;
}
