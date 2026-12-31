// Which Pokémon can have an Egg together, by the rules of the games.
export type Gender = "both" | "male" | "female" | "none";
export interface Parent { id: number; eggs: string[]; gender: Gender }

export const isDitto = (p: Parent) => p.eggs.includes("ditto");
const layable = (p: Parent) => p.eggs.length > 0 && !p.eggs.includes("no-eggs");

export function canHaveEgg(a: Parent, b: Parent): boolean {
  if (!layable(a) || !layable(b)) return false;
  // Ditto gets on with everyone but another Ditto, and is the only partner for Pokémon without a gender.
  if (isDitto(a) || isDitto(b)) return isDitto(a) !== isDitto(b);
  if (a.gender === "none" || b.gender === "none") return false;
  if (a.gender === b.gender && a.gender !== "both") return false;
  return a.eggs.some((group) => b.eggs.includes(group));
}
