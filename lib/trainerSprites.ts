// Pixel-art sprites from Pokémon Showdown, for trainers without a card. Many are fan-made: the
// site asks that artists are credited and sprites aren't edited, so show them whole, with the name.
// https://play.pokemonshowdown.com/sprites/trainers/
import sprites from "./trainer-sprites.json";

const SPRITE_BASE = "https://play.pokemonshowdown.com/sprites/trainers/";

export function trainerSprite(name: string): { url: string; artist?: string } | null {
  const entry = (sprites as Record<string, { sprite: string; artist?: string }>)[name];
  return entry ? { url: `${SPRITE_BASE}${entry.sprite}.png`, artist: entry.artist } : null;
}

export function isTrainerSprite(url: string | null): boolean {
  return !!url?.startsWith(SPRITE_BASE);
}
