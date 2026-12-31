// Where each Pokémon was first found in the games: an official picture of that place, from the games or
// the anime, where there is one (chosen by hand in place-photos.json), and the battle scene (X & Y, Omega Ruby & Alpha
// Sapphire) that looks most like it. Built by `npm run generate:places`.
export type Scene =
  | "meadow" | "darkmeadow" | "forest" | "desert" | "orasdesert" | "beach" | "orassea" | "deepsea" | "dampcave" | "earthycave"
  | "icecave" | "leaderwallace" | "city" | "darkcity" | "aquacordetown" | "library" | "skypillar" | "elite4drake";

export interface Place {
  scene: Scene;
  // "Route 4, Kanto", or only the region where the games' tables aren't available yet.
  name: string;
  // Set when the Pokémon itself wasn't found in the wild at first: the earlier stage that was.
  as?: string;
  photo?: string;
  // Somebody stands in the middle of the picture, so only its left part is shown.
  left?: boolean;
  // The picture is of the town or landmark next to it.
  near?: boolean;
}

export const sceneUrl = (scene: Scene) => `https://play.pokemonshowdown.com/sprites/gen6bgs/bg-${scene}.jpg`;

export const placeUrl = (place: Place) => place.photo ? `https://www.pokepedia.fr/images/${place.photo}` : sceneUrl(place.scene);

// Where a Pokémon lives in a few letters, for the thousand covers of the shelf: the picture, then the battle scene to fall
// back on, with "<" in front when only the left part is shown.
export const homeOf = (place: Place) => `${place.left ? "<" : ""}${place.photo ?? ""}|${place.scene}`;
/** Its pictures, small first, then whole, then the battle scene, for whichever loads. */
export function homePictures(home: string): { urls: string[]; left: boolean } {
  const left = home.startsWith("<"), [photo, scene] = home.slice(left ? 1 : 0).split("|");
  const small = photo && `https://www.pokepedia.fr/images/thumb/${photo}/640px-${photo.split("/").pop()}`;
  return { left, urls: [small, photo && `https://www.pokepedia.fr/images/${photo}`, sceneUrl(scene as Scene)].filter(Boolean) };
}

// The number of the exact form, which its artwork carries.
export const formNumber = (artworkUrl: string | null | undefined, id: number) => Number(artworkUrl?.match(/\/(\d+)\.png$/)?.[1] ?? id);
