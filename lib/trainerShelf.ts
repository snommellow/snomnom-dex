// The Trainers page: which shelf everyone stands on, and what is in each book (trainer-details/<slug>.json).
import { DEX_REGIONS } from "./dexRegions";
import type { AdventureData, Still } from "./adventures";
import type { FullArtCard } from "./fullArtCards";
import type { GameFactsData } from "./gameFacts";
import { GAMES } from "./games";
import { homePicture } from "./menuIcons";
import type { MoveInfo } from "./moves";
import type { PokemonSummary } from "./pokeapi";
import { formatName } from "./pokemonNames";
import { isCardPicture, pictureUrl, type Member, type Picture, type TrainerFacts } from "./trainerBooks";
import type { TrainerEntry } from "./trainerapi";
import { FAMILY, JOBS, type Job, type JobKind } from "./trainerJobs";
import { trainerSprite } from "./trainerSprites";
import { TYPE_COLOR } from "./typeColors";
import { worldOf, type Shape } from "./typeWorlds";

export interface TrainerShelf {
  // As in the list of trainers.
  name: string;
  title: string;
  color: string;
  map: string;
  view: number;
  // Who stands on its banner.
  hosts: string[];
}

const HOSTS: Record<string, string[]> = {
  Kanto: ["Leaf", "Red", "Blue"], Johto: ["Lyra", "Ethan", "Silver"], Hoenn: ["May", "Brendan", "Steven"], Sinnoh: ["Dawn", "Lucas", "Cynthia"], Unova: ["Hilda", "Hilbert", "N"], Kalos: ["Serena", "Calem", "Diantha"],
  Alola: ["Selene", "Elio", "Lillie"], Galar: ["Gloria", "Victor", "Leon"], Hisui: ["Akari", "Rei", "Volo"], Paldea: ["Juliana", "Florian", "Nemona"],
};
export const TRAINER_SHELVES: TrainerShelf[] = [
  ...DEX_REGIONS.map(({ name, color, view }) => ({ name, title: name, color, map: name, view, hosts: HOSTS[name] ?? [] })),
  { name: "Pokémon GO", title: "Pokémon GO", color: "#2b6cb8", map: "Kanto", view: 60, hosts: ["Candela", "Blanche", "Spark"] },
  { name: "Universal", title: "Trainer classes", color: "#4f5b68", map: "Kanto", view: 30, hosts: [] },
];
export const shelfOf = (region: string) => TRAINER_SHELVES.find((s) => s.name === region) ?? TRAINER_SHELVES[TRAINER_SHELVES.length - 1];

export const KINDS: { kind: JobKind; label: string; color: string }[] = [
  { kind: "gym", label: "Gym Leaders", color: "#c03a2b" }, { kind: "elite", label: "Elite Four", color: "#6a3d9a" }, { kind: "champion", label: "Champions", color: "#a8780c" },
  { kind: "rival", label: "Rivals", color: "#1f6fb5" }, { kind: "player", label: "Players", color: "#2a8a4a" }, { kind: "professor", label: "Professors", color: "#7a5a34" },
  { kind: "villain", label: "Villains", color: "#2f2d3d" }, { kind: "battle", label: "Battle facilities", color: "#b04a12" }, { kind: "trial", label: "Trials and wardens", color: "#0f7f82" },
  { kind: "other", label: "Everyone else", color: "#5a6270" },
];

/** One book as it stands on the shelf. */
export interface ShelfTrainer {
  name: string;
  slug: string;
  region: string;
  title: string;
  kinds: JobKind[];
  games: string[];
  image: string | null;
  // What the picture is: a card that is all picture, a card with a border, artwork, or a small sprite.
  look: "full" | "bordered" | "art" | "sprite" | "none";
  art?: Picture;
  type?: string;
}

const gameCode = (code: string) => ({ Y: "RB", C: "GS", E: "RS", LA: "PLA", LZA: "ZA" }[code] ?? code);
/** The games a job is about, by our codes, oldest first. */
export const gamesOf = (job: Job) => job.games && GAMES.map((g) => g.code).filter((c) => job.games!.some((g) => gameCode(g) === c));

export function toShelf(trainers: TrainerEntry[], facts: Record<string, TrainerFacts>): ShelfTrainer[] {
  return trainers.map(({ name, slug, region, roles, imageUrl, isFullArt }) => {
    const jobs = JOBS.get(name) ?? [], own = facts[name];
    // Someone without a card or artwork is shown as the newest game drew them.
    const drawn = imageUrl ? undefined : own?.sprites.filter((s) => s.kind === "battle").at(-1);
    const look = drawn ? "sprite" : !imageUrl ? "none" : isCardPicture(imageUrl) ? (isFullArt ? "full" : "bordered") : imageUrl.includes("pokepedia.fr") ? "art" : "sprite";
    return {
      name, slug, region, title: jobs[0]?.title ?? roles[0], kinds: [...new Set(jobs.map((j) => j.kind))], games: own?.games ?? [], image: imageUrl ?? (drawn ? pictureUrl(drawn.file, drawn.file[1] <= 640 ? "whole" : 300) : null), look,
      ...(own?.art ? { art: own.art } : {}), ...(own?.type ? { type: own.type } : {}),
    };
  });
}

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a: string, b: string, part: number) => { const [x, y] = [channels(a), channels(b)]; return `#${x.map((v, i) => Math.round(v * part + y[i] * (1 - part)).toString(16).padStart(2, "0")).join("")}`; };

export interface BookColors { color: string; deep: string; bright: string; air: string[]; shape: Shape }
/** Of their type, or else of the region they stand with. */
export function colorsFor({ type, region }: Pick<ShelfTrainer, "type" | "region">): BookColors {
  if (type) { const { deep, bright, air, shape } = worldOf(type); return { color: TYPE_COLOR[type], deep, bright, air, shape }; }
  const color = shelfOf(region).color;
  return { color, deep: mix(color, "#140c2c", 0.82), bright: mix(color, "#ffffff", 0.42), air: [mix(color, "#ffffff", 0.35), "#ffffff"], shape: "ball" };
}

/** A Pokémon on a team, as it was drawn there. `to` opens its book in the Pokédex. */
export interface Fighter { name: string; image: string; types: string[]; to: string }
export interface TrainerFile extends TrainerFacts {
  jobs: Job[];
  family: [name: string, as: string][];
  // Every Pokémon on the teams, by fighterKey().
  who: Record<string, Fighter>;
  // Their moves: as they are now, and where a game had one otherwise.
  moves: Record<string, MoveInfo>;
  past: Record<string, Record<string, MoveInfo>>;
  anime: { id: number; name: string; still: Still }[];
  credit?: string;
}

/** The form it fights in, if that isn't the standard one. */
export function formIn(member: Member, p: PokemonSummary) {
  const { id, extra, item, form } = member;
  if (extra === "mega" || extra === "gmax") {
    const letter = extra === "mega" ? / ([XYZ])$/.exec(item ?? "")?.[1]?.toLowerCase() : undefined, land = form ?? "";
    const all = p.altForms.filter((f) => f.displayCategory === extra), its = letter ? all.find((f) => f.slug.endsWith(`-mega-${letter}`)) : undefined;
    // Some have one for each of their forms.
    return its ?? all.find((f) => land && f.slug.startsWith(land)) ?? all.find((f) => !/-mega-z$/.test(f.slug)) ?? all[0];
  }
  const land = id.split("-")[1];
  return p.altForms.find((f) => f.slug === form) ?? (land ? p.altForms.find((f) => f.slug.includes(`-${land}`)) : undefined);
}
/** In whose books it is: by number, with the region, and by the slug of any other form. One that Mega Evolves starts out as itself. */
export const booksOf = (pokemon: Map<number, PokemonSummary>) => (member: Member): string[] => {
  const p = pokemon.get(parseInt(member.id)), now = p && formIn(member, p);
  return [...new Set([member.form ?? member.id, ...(now && now.displayCategory !== "regional" ? [now.slug] : [])])];
};
export const fighterKey = ({ id, extra, item, form }: Member) => (extra === "mega" || extra === "gmax" ? `${id} ${extra}${extra === "mega" ? / ([XYZ])$/.exec(item ?? "")?.[1]?.toLowerCase() ?? "" : ""}${form ? ` ${form}` : ""}` : form ? `${id} ${form}` : id);
// Only the Starmobiles of Team Star know these, so the lists of moves leave them out.
const TORQUES: Record<string, MoveInfo> = { "wicked-torque": ["dark", "physical", 80], "blazing-torque": ["fire", "physical", 80], "noxious-torque": ["poison", "physical", 100], "magical-torque": ["fairy", "physical", 100], "combat-torque": ["fighting", "physical", 100] };
export const moveSlug = (name: string) => name.replace(/^Vise/, "Vice").toLowerCase().replace(/['’.,]/g, "").replace(/\s+/g, "-");

export function toTrainerFile(entry: TrainerEntry, facts: TrainerFacts | undefined, pokemon: Map<number, PokemonSummary>, moves: Pick<GameFactsData, "moves" | "past">, adventures: AdventureData): TrainerFile {
  const { name, imageUrl } = entry;
  const card: FullArtCard[] = isCardPicture(imageUrl) ? [{ name, set: "", url: imageUrl!, thumb: imageUrl! }] : [];
  const who: Record<string, Fighter> = {}, used: Record<string, MoveInfo> = {}, past: Record<string, Record<string, MoveInfo>> = {};
  for (const { game, team } of facts?.battles ?? []) for (const member of team) {
    const key = fighterKey(member), p = pokemon.get(parseInt(member.id))!, drawn = formIn(member, p);
    who[key] ??= { name: drawn ? drawn.displayName : formatName(p.name), image: drawn ? drawn.homeSpriteUrl ?? drawn.artworkUrl ?? homePicture(p.id) : homePicture(p.id), types: (drawn ?? p).types, to: drawn ? `${p.id} ${drawn.slug}` : `${p.id}` };
    for (const move of member.moves ?? []) {
      const slug = moveSlug(move);
      const info = moves.moves[slug] ?? TORQUES[slug];
      if (info) used[slug] = info;
      if (moves.past[game]?.[slug]) (past[game] ??= {})[slug] = moves.past[game][slug];
    }
  }
  const anime = Object.entries(adventures.pokemon).flatMap(([id, a]) => {
    const own = a.partners?.find((p) => p.name === name), number = parseInt(id);
    return own && pokemon.has(number) ? [{ id: number, name: formatName(pokemon.get(number)!.name), still: own.still }] : [];
  });
  return {
    games: [], battles: [], sprites: [], ...facts, cards: facts?.cards?.length ? facts.cards : card,
    jobs: JOBS.get(name) ?? [], family: FAMILY.get(name) ?? [], who, moves: used, past, anime,
    ...(trainerSprite(name)?.url === imageUrl && trainerSprite(name)?.artist ? { credit: trainerSprite(name)!.artist } : {}),
  };
}

const loaded = new Map<string, Promise<TrainerFile>>();
export function loadTrainer(slug: string): Promise<TrainerFile> {
  let request = loaded.get(slug);
  if (!request) {
    request = fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/trainer-details/${slug}.json`).then((res) => {
      if (!res.ok) throw new Error(`${res.status}`);
      return res.json() as Promise<TrainerFile>;
    });
    // So that the next try asks again.
    request.catch(() => loaded.delete(slug));
    loaded.set(slug, request);
  }
  return request;
}
