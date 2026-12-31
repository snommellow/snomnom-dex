// Everyone who can stand in for you on the scale: the players of each region, and the trainers with a sprite.
import { allPlayers } from "./sizeCheck";
import type { TrainerEntry } from "./trainerapi";

export interface TrainerFigure {
  sprite: string;
  artist?: string;
  // Where they stand in the picture: x, y, width, height, and the size of the whole picture.
  box: [number, number, number, number, number, number];
}
export interface Standin { name: string; region: string; image: string; artist?: string; box?: TrainerFigure["box"] }

export function toStandins(trainers: Pick<TrainerEntry, "name" | "region" | "roles">[], figures: Record<string, TrainerFigure>): Standin[] {
  const players = allPlayers();
  const seen = new Set(players.map((p) => p.name));
  // People first, then the likes of Youngster and Hiker.
  const classes = (t: (typeof trainers)[number]) => t.roles.includes("Trainer Class");
  const others = [...trainers.filter((t) => !classes(t)), ...trainers.filter(classes)].flatMap(({ name, region }) => {
    const figure = figures[name];
    if (!figure || seen.has(name)) return [];
    seen.add(name);
    return [{ name, region, image: `https://play.pokemonshowdown.com/sprites/trainers/${figure.sprite}.png`, artist: figure.artist, box: figure.box }];
  });
  return [...players, ...others];
}
