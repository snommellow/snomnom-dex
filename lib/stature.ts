// How big a Pokémon stands on the screen, so that they look right next to each other: from its height in the Pokédex, and from
// how much of it there is. A round one fills far more of the screen than a slim one of the same height.

/** What its picture shows: how wide and high it is, and how many of its dots are the Pokémon itself. */
export interface Shape { w: number; h: number; full?: number }

/** Height alone. True to life up to about two metres; above that and at the very small end the steps are smaller, so everybody fits. */
export function stature(metres: number): number {
  const tall = metres < 0.4 ? 53 * (metres / 0.4) ** 0.35 : metres < 2 ? 92 * metres ** 0.6 : 139 * (metres / 2) ** 0.4;
  return Math.max(36, Math.min(280, tall));
}

// The side of a square with as much in it, for each unit of height, as most Pokémon have.
const USUAL = 0.72;

/** How high to draw it. */
export function drawnHeight(metres: number, { w, h, full }: Shape): number {
  const tall = stature(metres), bulk = full ? Math.sqrt(full) / h : USUAL;
  const even = tall * Math.max(0.62, Math.min(1.15, (USUAL / bulk) ** 0.6));
  // The long ones are measured from nose to tail, and thin things that stick out, like wings and whiskers, don't count: those
  // may be wider than the height says. The more solid it is, the less: a cocoon lying down
  // is as long as its height, a weasel somewhat longer.
  const solid = full ? full / (w * h) : 0.5, least = Math.max(1, Math.min(1.5, 1 + (w / h - 1.2) * 0.45));
  const reach = Math.max(least, Math.min(1.75, 1.75 - (solid - 0.45) * 2.5));
  return Math.min(even, (Math.max(44, Math.min(340, tall * reach)) * h) / w);
}
