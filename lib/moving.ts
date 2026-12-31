import list from "./moving.json";

// The newest large picture of each that moves, by the folder it is in at github.com/PokeAPI/sprites. Made by scripts/generate-sprites.ts.
const ROOT = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-";
let by: Map<string, string> | null = null;
/** `who` is the name its pictures are filed under (spriteName). */
export function newestModel(who: string): string | undefined {
  by ??= new Map(Object.entries(list as Record<string, string>).flatMap(([folder, them]) => them.split(" ").map((one) => [one, folder] as const)));
  const folder = by.get(who);
  // Let's Go's are the last ones from before there was webp.
  return folder && `${ROOT}${folder}/${who}.${folder.startsWith("vii/") ? "gif" : "webp"}`;
}

/** The same picture from somewhere else, for when it doesn't come. */
export const elsewhere = (url: string) => url.replace("https://raw.githubusercontent.com/PokeAPI/sprites/master/", "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/");

/** The newest game first. Only a file that would take forever to come gives way to the next one; whoever has no other keeps it. */
export const MOST = 12e6;
export function pickModels(who: string[], sets: { folder: string; sizes: Map<string, number> }[]): Record<string, string> {
  const out: Record<string, string[]> = {};
  for (const one of who) {
    const all = sets.flatMap(({ folder, sizes }) => (sizes.has(one) ? [{ folder, size: sizes.get(one)! }] : []));
    const best = all.find((a) => a.size <= MOST) ?? all.sort((a, b) => a.size - b.size)[0];
    if (best) (out[best.folder] ??= []).push(one);
  }
  return Object.fromEntries(Object.entries(out).map(([folder, them]) => [folder, them.join(" ")]));
}
