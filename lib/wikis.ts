// Reading the two wikis the trainers and their stories come from: Poképédia and the Pokémon Wiki on Fandom, by the
// data service each offers for that.
import { gameOf } from "./games";

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

export type Query = { query: Record<string, unknown>; continue?: Record<string, string> };
export async function ask(site: string, params: Record<string, string>): Promise<Query> {
  const url = `${site}?${new URLSearchParams({ action: "query", format: "json", formatversion: "2", maxlag: "5", ...params })}`;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": "pokedex-data-script/1.0" }, signal: AbortSignal.timeout(60_000) }).catch(() => null);
    const body = res?.ok ? await res.json().catch(() => null) as (Query & { batchcomplete?: boolean; error?: { code: string } }) | null : null;
    if (body?.query) { await pause(300); return body; }
    // Nothing found is an answer too.
    if (body?.batchcomplete && !body.error) { await pause(300); return { ...body, query: {} }; }
    if (attempt === 4 || res?.status === 403) throw new Error(`${site} answered ${res?.status ?? "nothing"} ${body?.error?.code ?? ""}`);
    await pause(attempt * 5000);
  }
}
export const FANDOM = "https://pokemon.fandom.com/api.php", POKEPEDIA = "https://www.pokepedia.fr/api.php";

/** The source of each page, by the name it was asked for. Missing ones are left out. */
export async function sources(site: string, titles: string[]): Promise<Map<string, string>> {
  const found = new Map<string, string>();
  for (let i = 0; i < titles.length; i += 40) {
    const part = titles.slice(i, i + 40);
    const { query } = await ask(site, { prop: "revisions", rvprop: "content", rvslots: "main", redirects: "1", titles: part.join("|") });
    const moved = new Map<string, string>();
    for (const list of [query.normalized, query.redirects] as { from: string; to: string }[][]) for (const { from, to } of list ?? []) moved.set(from, to);
    const text = new Map((query.pages as { title: string; revisions?: { slots: { main: { content: string } } }[] }[]).map((p) => [p.title, p.revisions?.[0].slots.main.content]));
    for (const title of part) {
      let at = title;
      for (let hop = 0; hop < 3; hop++) at = moved.get(at) ?? at;
      if (text.get(at)) found.set(title, text.get(at)!);
    }
  }
  return found;
}

export const plain = (s: string) => s.replace(/[’‘]/g, "'").normalize("NFC");

const REGION_GAME: Record<string, string> = { Paldea: "SV", Galar: "SwSh", Hisui: "PLA", Lumiose: "ZA", Kalos: "XY" };
const GAME_WORDS: [RegExp, string][] = [
  [/\|(?:B2W2)[|}]|Black 2|White 2/, "B2W2"], [/\|BW[|}]|Black'* and '*White/, "BW"], [/\|HGSS[|}]|HeartGold|SoulSilver/, "HGSS"], [/\|FRLG[|}]|FireRed|LeafGreen/, "FRLG"], [/\|BDSP[|}]|Brilliant Diamond|Shining Pearl/, "BDSP"],
  [/\|Pt[|}]|Platinum/, "Pt"], [/\|DP[|}]|Diamond/, "DP"], [/\|(?:ORAS|OR|AS)[|}]|Omega Ruby|Alpha Sapphire/, "ORAS"], [/\|(?:RS|E|RSE)[|}]|Ruby|Sapphire|Emerald/, "RS"], [/\|USUM[|}]|Ultra Sun|Ultra Moon/, "USUM"], [/\|SM[|}]|Sun|(?<!Mt\. )Moon/, "SM"],
  [/\|PE[|}]|Let's Go/, "LGPE"], [/\|(?:RB|RG|RGB|Yl)[|}]|Red|Blue|Yellow|Generation I(?![IVX])/, "RB"], [/\|(?:GS|C|GSC)[|}]|Gold|Silver|Crystal|Generation II(?!I)/, "GS"], [/\|XY[|}]|X'* and '*Y/, "XY"],
  [/\|(?:SwSh|Sw|Sh)[|}]|Sword|Shield/, "SwSh"], [/\|LA[|}]|Legends: Arceus/, "PLA"], [/\|(?:SV|Sc|V)[|}]|Scarlet|Violet/, "SV"], [/\|LZA[|}]|Z-A/, "ZA"],
];
// Side games, and teams nobody battles.
const ELSEWHERE = /Stadium|Stdm|Colosseum|Colo|\|XD|Masters|\|MS[|}]|Trozei|Ranger|\|GO[|}]|Adventures|Anime|anime|manga|Conquest|Tutorial|tutorial|Partner|partner/;
const levelOf = (text = "") => Math.max(0, ...(text.replace(/\{\{.*?\}\}/g, "").match(/\d+/g) ?? []).map(Number).filter((n) => n <= 100));

export interface ToldTeam { game: string; starter?: string; at?: string; members: { name: string; level: number; moves: string[]; item?: string; /** What tells its form. */ picture?: string; types?: string[]; female?: true }[] }

/** Some keep their longest lists of teams on pages of their own: puts those back where the page points to them. */
export async function withTeamPages(site: string, pages: Map<string, string>): Promise<Map<string, string>> {
  const LINK = /\{\{main\|([^{}|]*\/Pokémon Teams[^{}]*)\}\}/gi;
  const more = await sources(site, [...new Set([...pages.values()].flatMap((page) => [...page.matchAll(LINK)].map((m) => m[1])))]);
  // Their headings go under the one that names the game.
  const under = (page: string) => page.replace(/^(=+)(.+?)\1\s*$/gm, (_, marks: string, title: string) => { const m = "=".repeat(Math.min(6, marks.length + 3)); return `${m}${title}${m}`; });
  return new Map([...pages].map(([title, page]) => [title, page.replace(LINK, (all, link: string) => (more.has(link) ? `\n${under(more.get(link)!)}\n` : all))]));
}

/** Every team on a trainer's page: the game, and who is in it at which level. */
export function teamsOf(page: string, region: string): ToldTeam[] {
  const heads: string[] = [], teams: ToldTeam[] = [];
  for (const match of page.matchAll(/^(={2,6})\s*(.+?)\s*\1\s*$|^\{\{(?:Trainer|Party)\s*$[\s\S]*?^\}\}|^\{\{(?:Trainer|Party)\b[\s\S]*?(?=^(?:==|\{\{(?:Trainer|Party)\b)|$(?![\s\S]))/gm)) {
    const [whole, marks, title] = match;
    if (marks) { heads.length = marks.length; heads[marks.length] = title; continue; }
    const path = heads.filter(Boolean).reverse();
    if (path.some((h) => ELSEWHERE.test(h))) continue;
    // The nearest heading that names a game; a "|" on both sides so the short codes match whole.
    const game = path.map((h) => GAME_WORDS.find(([words]) => words.test(h))?.[1]).find(Boolean) ?? REGION_GAME[region];
    if (!game) continue;
    const get = (name: string) => whole.match(new RegExp(`\\|\\s*${name}[ \\t]*=[ \\t]*([^\\n]*)`))?.[1];
    const clean = (s = "") => plain(s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/\{\{.*?\}\}|<.*?>/g, "").trim());
    const members = [1, 2, 3, 4, 5, 6].flatMap((n): ToldTeam["members"] => {
      const name = get(`P${n}`) ?? get(n === 1 ? "name" : `${n}-name`), level = levelOf(get(`LvP${n}`) ?? get(n === 1 ? "level" : `${n}-level`));
      const item = clean(get(`ItmP${n}`) ?? get(n === 1 ? "item" : `${n}-item`)), more = (what: string) => clean(get(n === 1 ? what : `${n}-${what}`));
      const picture = [clean(get(`FileP${n}`)), more("form"), more("file"), more("image")].filter(Boolean).join(" "), types = [...new Set([clean(get(`T1P${n}`)), clean(get(`T2P${n}`)), more("type1"), more("type2")].map((t) => t.toLowerCase()).filter((t) => /^[a-z]+$/.test(t)))];
      return clean(name) && level ? [{ name: clean(name), level, moves: [1, 2, 3, 4].map((m) => clean(get(`M${m}P${n}`))).filter((m) => /[a-z]/i.test(m) && m !== "None"), ...(/[a-z]/i.test(item) && item !== "None" ? { item } : {}), ...(picture ? { picture } : {}), ...(types.length ? { types } : {}), ...(/♀/.test(get(`GP${n}`) ?? "") ? { female: true as const } : {}) }] : [];
    });
    // In tournaments of other lands everyone is set to level 50: that says nothing about them.
    const away = !gameOf(game)!.regions.includes(region === "Lumiose" ? "Kalos" : region) && members.every(({ level }) => level === 50);
    // One tab for each first partner you can have.
    const starter = page.slice(0, match.index).match(/(?:<tabber>|\|-\|)\s*([A-Z][a-z]+)=\s*$/)?.[1], at = path[0]?.match(/Battle.*\((?:Optional )?([^()]+)\)$/)?.[1];
    if (members.length && !away) teams.push({ game, ...(starter ? { starter } : {}), ...(at ? { at } : {}), members });
  }
  return teams;
}
