// The reader's own adventures: which games they played, with whom, and how far they got. It stays in this browser.
import { bitOf, gameOf } from "./games";
import type { Side } from "./sizeCheck";

export const TEAM = 6;
export const STORY = 240;

/** Someone on the team. `nick` is the key of their nickname in nicknames.ts, which their book shows too. */
export interface Partner { id: number; form?: string; shiny?: true; nick?: string }
export interface Journey {
  key: string;
  game: string;
  // The version, in PokeAPI's words.
  version?: string;
  side: Side;
  year?: number;
  team: Partner[];
  // Which of LEADERS[game] were beaten.
  badges: number[];
  done?: true;
  story?: string;
}
/** `look` is who stands on the trainer card, by name. */
export interface Trainer { name?: string; look?: string; journeys: Journey[] }

const FIRESIDE = "Brock; Misty; Lt. Surge; Erika; Koga; Sabrina; Blaine; Giovanni";
const JOHTO = "Falkner; Bugsy; Whitney; Morty; Chuck; Jasmine; Pryce; Clair; Lt. Surge; Sabrina; Misty; Erika; Janine; Brock; Blaine; Blue";
const SINNOH = "Roark; Gardenia; Maylene; Crasher Wake; Fantina; Byron; Candice; Volkner";
const KAHUNAS = "Hala; Olivia; Nanu; Hapu";
// Who gives a badge in each game, in the usual order; in Alola the four kahunas. "+" stand together, "version:" is only there.
const TABLE: Record<string, string> = {
  RB: FIRESIDE, FRLG: FIRESIDE, LGPE: FIRESIDE, GS: JOHTO, HGSS: JOHTO,
  RS: "Roxanne; Brawly; Wattson; Flannery; Norman; Winona; Tate+Liza; Wallace/emerald:Juan",
  ORAS: "Roxanne; Brawly; Wattson; Flannery; Norman; Winona; Tate+Liza; Wallace",
  DP: SINNOH, BDSP: SINNOH, Pt: "Roark; Gardenia; Fantina; Maylene; Crasher Wake; Byron; Candice; Volkner",
  BW: "Cilan+Chili+Cress; Lenora; Burgh; Elesa; Clay; Skyla; Brycen; Drayden/white:Iris",
  B2W2: "Cheren; Roxie; Burgh; Elesa; Clay; Skyla; Drayden; Marlon",
  XY: "Viola; Grant; Korrina; Ramos; Clemont; Valerie; Olympia; Wulfric", SM: KAHUNAS, USUM: KAHUNAS,
  SwSh: "Milo; Nessa; Kabu; Bea/shield:Allister; Opal; Gordie/shield:Melony; Piers; Raihan",
  SV: "Katy; Brassius; Iono; Kofu; Larry; Ryme; Tulip; Grusha",
};

/** Who to beat in a game, one entry for each badge. */
export function leadersOf(game: string, version?: string): string[][] {
  return (TABLE[game] ?? "").split("; ").filter(Boolean).map((slot) => {
    const [usual, ...others] = slot.split("/"), own = others.map((o) => o.split(":")).find(([v]) => v === version);
    return (own ? own[1] : usual).split("+");
  });
}
export const everyLeader = (game: string) => [...new Set((TABLE[game] ?? "").split(/; |\+|\/(?:[a-z]+:)?/).filter(Boolean))];

const VERSIONS: Record<string, string> = { firered: "FireRed", leafgreen: "LeafGreen", heartgold: "HeartGold", soulsilver: "SoulSilver", "lets-go-pikachu": "Let's Go, Pikachu!", "lets-go-eevee": "Let's Go, Eevee!", "legends-arceus": "Legends: Arceus", "legends-za": "Legends: Z-A" };
export const versionName = (version: string) => VERSIONS[version] ?? version.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
export const titleOf = ({ game, version }: Pick<Journey, "game" | "version">) => (version ? versionName(version) : gameOf(game)!.name);

// A regional form can be on a team in the games it can be in, like everyone (bits, see games.ts).
export interface Candidate { id: number; name: string; familyId: number; games: number; forms: { slug: string; name: string; image: string; games: number }[] }
/** Someone to pick: a Pokémon, or its form from another region. */
export interface Choice { id: number; form?: string; name: string }
/** Everyone who can be in a game. */
export function choicesIn(all: Candidate[], game: string): Choice[] {
  return all.filter((c) => c.games & bitOf(game)).flatMap((c) => [
    { id: c.id, name: c.name },
    ...c.forms.filter((f) => f.games & bitOf(game)).map((f) => ({ id: c.id, form: f.slug, name: f.name })),
  ]);
}
const bare = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f.'’:-]/g, "").replace(/♀/g, " female").replace(/♂/g, " male");
/** Those whose name begins with it first, then those who only have it in there. */
export function search(choices: Choice[], typed: string): Choice[] {
  const wanted = bare(typed.trim());
  if (!wanted) return choices;
  const at = choices.map((c) => [bare(c.name).split(" ").some((w, i, all) => all.slice(i).join(" ").startsWith(wanted)) ? 0 : bare(c.name).includes(wanted) || String(c.id) === wanted.replace(/^#?0*/, "") ? 1 : 2, c] as const);
  return at.filter(([rank]) => rank < 2).sort(([a], [b]) => a - b).map(([, c]) => c);
}

export const isYear = (year: unknown): year is number => Number.isInteger(year) && (year as number) >= 1996 && (year as number) <= 2100;

/** For the trainer card. */
export function totals({ journeys }: Trainer) {
  const years = journeys.flatMap((j) => (j.year ? [j.year] : []));
  return { games: journeys.length, done: journeys.filter((j) => j.done).length, badges: journeys.reduce((sum, j) => sum + j.badges.length, 0), partners: journeys.reduce((sum, j) => sum + j.team.length, 0), since: years.length ? Math.min(...years) : undefined };
}

/** One place earlier or later. */
export function moved(journeys: Journey[], key: string, by: 1 | -1): Journey[] {
  const at = journeys.findIndex((j) => j.key === key), to = at + by;
  if (at < 0 || to < 0 || to >= journeys.length) return journeys;
  const next = [...journeys];
  [next[at], next[to]] = [next[to], next[at]];
  return next;
}

const NONE: Trainer = { journeys: [] };
const text = (value: unknown, longest: number) => (typeof value === "string" && value.trim() ? { value: value.slice(0, longest) } : undefined);
/** What was saved, without anything that doesn't belong there. */
export function readTrainer(saved: string | null): Trainer {
  try {
    const all = JSON.parse(saved ?? "null") as Partial<Record<keyof Trainer, unknown>> | null;
    if (!all || typeof all !== "object" || !Array.isArray(all.journeys)) return NONE;
    const keys = new Set<string>();
    const journeys = (all.journeys as Partial<Journey>[]).flatMap((j): Journey[] => {
      const game = gameOf(j?.game);
      if (!j || !game || typeof j.key !== "string" || keys.has(j.key)) return [];
      keys.add(j.key);
      const story = text(j.story, STORY), badges = leadersOf(game.code).length;
      return [{
        key: j.key, game: game.code, side: j.side === "girl" ? "girl" : "boy",
        ...(game.versions.length > 1 && game.versions.includes(j.version!) ? { version: j.version } : {}),
        ...(isYear(j.year) ? { year: j.year } : {}),
        team: (Array.isArray(j.team) ? j.team : []).filter((p) => p && Number.isInteger(p.id) && p.id > 0).slice(0, TEAM)
          .map((p) => ({ id: p.id, ...(typeof p.form === "string" ? { form: p.form } : {}), ...(p.shiny === true ? { shiny: true as const } : {}), ...(typeof p.nick === "string" ? { nick: p.nick } : {}) })),
        badges: [...new Set(Array.isArray(j.badges) ? j.badges : [])].filter((b) => Number.isInteger(b) && b >= 0 && b < badges).sort((a, b) => a - b),
        ...(j.done === true ? { done: true as const } : {}), ...(story ? { story: story.value } : {}),
      }];
    });
    const name = text(all.name, 12), look = text(all.look, 20);
    return { ...(name ? { name: name.value } : {}), ...(look ? { look: look.value } : {}), journeys };
  } catch { return NONE; }
}

const KEY = "snomnom-journey";
let now: Trainer | undefined;
const listeners = new Set<() => void>();
export const trainerCard = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    // Written in another tab.
    const elsewhere = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { now = undefined; listener(); } };
    addEventListener("storage", elsewhere);
    return () => { listeners.delete(listener); removeEventListener("storage", elsewhere); };
  },
  get(): Trainer {
    if (!now) try { now = readTrainer(localStorage.getItem(KEY)); } catch { now = NONE; }
    return now;
  },
  // Not known yet, which isn't the same as nothing.
  none: () => null,
  /** False when the browser wouldn't keep it. */
  set(next: Trainer): boolean {
    now = next;
    let kept = true;
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { kept = false; }
    listeners.forEach((l) => l());
    return kept;
  },
};
