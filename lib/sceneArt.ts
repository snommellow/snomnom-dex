// A real picture of a Pokémon out in its world, shown on the left page of its book: the official in-game
// photo (Scarlet & Violet so far), or a still from the anime or official art of an event in Pokémon GO.
// Who has both shows the one that was chosen (lib/pictureChoice.ts), and the other when that one won't load.
// A form goes by its slug.
import game from "./scenes-game.json";
import anime from "./scenes-anime.json";
import type { PictureChoice } from "./pictureChoice";

const IMAGES = "https://www.pokepedia.fr/images/";
const GAME: Record<string, string> = game;
// File, then where the Pokémon stands across the picture (as an object-position percentage). One that shares its picture
// also has where it stands from top to bottom, and how far to go in on it.
const ANIME = anime as unknown as Record<string, [url: string, x: number, y?: number, zoom?: number]>;

export interface Photo { url: string; x: number; y?: number; zoom?: number; from: PictureChoice }

/** Its pictures, the chosen kind first. */
export function photosOf(id: number | string, choice: PictureChoice = "game"): Photo[] {
  const all: Photo[] = [];
  if (GAME[id]) all.push({ url: IMAGES + GAME[id], x: 12, from: "game" });
  if (ANIME[id]) {
    const [url, x, y, zoom] = ANIME[id];
    all.push({ url: IMAGES + url, x, y, zoom, from: "anime" });
  }
  return choice === "anime" ? all.reverse() : all;
}
export const photoOf = (id: number | string, choice?: PictureChoice): Photo | null => photosOf(id, choice)[0] ?? null;

/** How a picture that is only partly about this Pokémon is drawn: from close by. */
export const closeUp = ({ x, y, zoom }: Photo) =>
  zoom ? { objectFit: "cover" as const, objectPosition: `${x}% ${y}%`, transformOrigin: `${x}% ${y}%`, scale: zoom } : undefined;
