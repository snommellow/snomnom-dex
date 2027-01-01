// How a move looks in the games: a short clip of it in each, by the code of the game. Made by `npm run generate:move-clips`.
import { GAMES, type Game } from "./games";

/** By move, then by game: where the clip is. */
export type MoveClips = Record<string, Record<string, string>>;
export const clipUrl = (path: string) => `https://www.pokepedia.fr/images/${path}`;

/** The ones with battles in 3D for the TV. They have the moves of the games they go with. */
const SIDE: { code: string; name: string; like: string }[] = [{ code: "Colo", name: "Colosseum", like: "RS" }, { code: "XD", name: "XD: Gale of Darkness", like: "RS" }, { code: "PBR", name: "Battle Revolution", like: "Pt" }];
export interface ClipGame { code: string; name: string; /** Whose moves it has. */ like: Game }
/** Oldest first. */
export const CLIP_GAMES: ClipGame[] = GAMES.flatMap((g): ClipGame[] => [{ code: g.code, name: g.code === "RB" ? "Yellow" : g.code === "RS" ? "Emerald" : g.name, like: g }, ...SIDE.filter((s) => s.like === (g.code === "FRLG" ? "RS" : g.code)).map((s) => ({ ...s, like: GAMES.find((x) => x.code === s.like)! }))])
  .filter((g, i, all) => all.findIndex((x) => x.code === g.code) === i);
