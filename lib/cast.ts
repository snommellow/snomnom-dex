// Everyone with a face, for the apps where they walk about. Only for pages as they are built: it reads the data from the disk.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { PokemonSummary } from "./pokeapi";
import { formatName } from "./pokemonNames";
import { homePicture, iconOf } from "./menuIcons";
import { nextOf, STAGES, type Cast, type Stage } from "./simulation";
import { spriteName } from "./sprites";
import { cryUrl } from "./typeWorlds";

const read = (file: string) => JSON.parse(readFileSync(join(process.cwd(), "lib", file), "utf-8"));
const SPRITES = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";
/** Without what they all start with: there are more than a thousand of them. */
const short = (url: string) => (url.startsWith(SPRITES) ? url.slice(SPRITES.length) : url);

const look = (p: PokemonSummary, form?: PokemonSummary["altForms"][number]) => { const who = spriteName(p, form); return who === String(p.id) ? {} : { look: who }; };

export function castAndStages(): { cast: Cast[]; stages: Stage[] } {
  const all = read("pokemon-data.json") as PokemonSummary[], photos = (read("place-photos.json") as { places: Record<string, { file: string }> }).places;
  const by = new Map(all.map((p) => [p.id, p]));
  const cast = all.flatMap((p): Cast[] => {
    const both = { id: p.id, genus: p.genus ?? "", family: p.familyId }, next = nextOf(p, undefined, by), cry = (art: string | null) => Number(/(\d+)\.ogg$/.exec(cryUrl(art, p.id))?.[1] ?? p.id);
    return [
      { ...both, key: String(p.id), name: formatName(p.name), types: p.types, no: cry(p.artworkUrl), ...look(p), picture: short(homePicture(p.id)), icon: short(iconOf(p.id)), ...(next.length && { next }) },
      ...p.altForms.map((f): Cast => {
        const grown = nextOf(p, f.slug, by);
        return { ...both, key: f.slug, name: f.displayName, types: f.types, no: cry(f.artworkUrl), ...look(p, f), picture: short(f.homeSpriteUrl ?? homePicture(p.id)), icon: short(iconOf(p.id, f)), form: f.displayCategory, ...(f.heightM && { tall: f.heightM, heavy: f.weightKg ?? null }), ...(grown.length && { next: grown }) };
      }),
    ];
  });
  // A place whose picture has gone is simply not there.
  const stages = STAGES.flatMap((name) => (photos[name] ? [{ name, file: photos[name].file }] : []));
  return { cast, stages };
}

/** The numbers of those that look different from the Pokémon they are of, by name: Mega Greninja is not Greninja. */
export const lookNumbers = (): Record<string, number> => Object.fromEntries(castAndStages().cast.flatMap((c) => (c.form && c.look && Number(c.look) === c.no ? [[c.name, c.no]] : [])));
