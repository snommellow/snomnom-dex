// The small pictures from the newest games' own menus. The newest that has a Pokémon counts (lib/menu-icons.json, from
// scripts/generate-sprites.ts), and whoever is in none of them shows their picture from Pokémon HOME.
import icons from "./menu-icons.json";
import shown from "./shown-as.json";

const SPRITES = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";
/** The games drawn in this style, by their folder there: Scarlet & Violet has most Pokémon. */
export const ICON_GAMES = ["generation-ix/scarlet-violet", "generation-viii/brilliant-diamond-shining-pearl", "generation-ix/champions"];
export const iconPath = (game: string, id: number) => `versions/${game}/icons/${id}.png`;

// "1-9 25" is 1 to 9, and 25.
const GAME_OF = new Map(Object.entries(icons as Record<string, string>).flatMap(([game, list]) => list.split(" ").flatMap((part) => {
  const [from, to = from] = part.split("-").map(Number);
  return Array.from({ length: to - from + 1 }, (_, i) => [from + i, game] as const);
})));

const homeOf = (number: number) => `${SPRITES}other/home/${number}.png`;
const iconFor = (number: number) => {
  const game = GAME_OF.get(number);
  return game ? SPRITES + iconPath(game, number) : homeOf(number);
};
// Whose standard book shows another form, by that form's number (lib/shown-as.json, from scripts/generate-sprites.ts).
const shownAs = (id: number) => (shown as Record<string, number>)[id] ?? id;

export const homePicture = (id: number) => homeOf(shownAs(id));
/** The one that moves, from the games with 3D battles. They go by the same numbers as the cries. */
export const movingPicture = (cry: string) => `${SPRITES}other/showdown/${cry.match(/(\d+)\.ogg$/)?.[1] ?? 0}.gif`;
export const artwork = (id: number) => `${SPRITES}other/official-artwork/${shownAs(id)}.png`;

/** The same for a form, which has a number of its own there. */
export function iconOf(id: number, form?: { artworkUrl: string | null; homeSpriteUrl: string | null }): string {
  if (!form) return menuIcon(id);
  const own = form.artworkUrl?.match(/\/(\d+)\.png$/)?.[1];
  return own ? iconFor(Number(own)) : form.homeSpriteUrl ?? menuIcon(id);
}

/** By the number of its pictures: a form has one of its own. */
export const iconOfLook = ({ id, look }: { id: number; look: number }) => (look === id ? menuIcon(id) : iconFor(look));

export function menuIcon(id: number): string {
  return iconFor(shownAs(id));
}
