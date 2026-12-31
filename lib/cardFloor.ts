// Where a card comes down that is thrown aside: the way it was sent, further the harder, and never twice in the same place.
export interface Fallen { id: number; /** Across and down the floor, in percent: 0 is far away. */ x: number; z: number; /** How it lies, in degrees. */ turn: number }
/** More than so many aren't seen anyway: the others lie under them. */
export const PILE = 120;
/** `speed` in dots per millisecond; `chance` gives a number from 0 to 1 each time. */
export function landing(dx: number, dy: number, speed: number, chance: () => number): Omit<Fallen, "id"> {
  const far = Math.hypot(dx, dy) || 1, side = dx / far, high = dy / far, hard = Math.min(1, speed / 2.4), near = (low: number, x: number, top: number) => Math.min(top, Math.max(low, x));
  return {
    x: near(7, 50 + side * (12 + hard * 28) + (chance() - .5) * 20, 93),
    // Thrown up it goes to the back, pulled down it ends at one's feet.
    z: near(12, 48 + high * (16 + hard * 22) + (chance() - .5) * 30, 88),
    turn: side * (18 + hard * 60) + (chance() - .5) * 90,
  };
}
