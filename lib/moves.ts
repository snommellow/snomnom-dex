export type MoveCategory = "physical" | "special" | "status";
// Type, category and power (null when it has none or it varies), then accuracy (null when it can't miss) and PP,
// which the games that count neither leave out. Built by `npm run generate:moves` and `npm run generate:games`.
export type MoveInfo = [type: string, category: MoveCategory, power: number | null, accuracy?: number | null, pp?: number];
// How the games describe a move: every new wording, by the place in GAMES of the first one to use it.
export type MoveTexts = [from: number, text: string][];

/** What a game says about a move, and which game's words those are. */
export function textIn(texts: MoveTexts | undefined, game: number): { text: string; from: number } | undefined {
  const own = texts?.findLast(([from]) => from <= game) ?? texts?.[0];
  return own && { from: own[0], text: own[1] };
}
