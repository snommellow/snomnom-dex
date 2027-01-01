// What every move looks like in the games, game by game: lib/move-clips.json. Run: npm run generate:move-clips
// The clips are Poképédia's, sorted there by game and called after the French name of the move.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { GAMES } from "../lib/games";
import type { MoveClips } from "../lib/moveClips";

const API = "https://www.pokepedia.fr/api.php", CSV = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv", OUT = join(process.cwd(), "lib/move-clips.json"), headers = { "User-Agent": "fan-site-data/1.0" }, FILES = "https://www.pokepedia.fr/images/", START = "Image de capacité de ";
/** What they call the games there. One that comes out later is found by its French names. */
const KNOWN: Record<string, string> = { "Pokémon Jaune": "RB", "Pokémon Or et Argent": "GS", "Pokémon Émeraude": "RS", "Pokémon Rouge Feu et Vert Feuille": "FRLG", "Pokémon Colosseum": "Colo", "Pokémon XD : Le Souffle des Ténèbres": "XD", "Pokémon Diamant et Perle": "DP", "Pokémon Platine": "Pt", "Pokémon Battle Revolution": "PBR", "Pokémon Or HeartGold et Argent SoulSilver": "HGSS", "Pokémon Noir et Blanc": "BW", "Pokémon Noir 2 et Blanc 2": "B2W2", "Pokémon X et Y": "XY", "Pokémon Rubis Oméga et Saphir Alpha": "ORAS", "Pokémon Soleil et Lune": "SM", "Pokémon Ultra-Soleil et Ultra-Lune": "USUM", "Pokémon Let's Go, Pikachu et Let's Go, Évoli": "LGPE", "Pokémon Épée et Bouclier": "SwSh", "Pokémon Diamant Étincelant et Perle Scintillante": "BDSP", "Légendes Pokémon : Arceus": "PLA", "Pokémon Écarlate et Violet": "SV" };
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/pokemon|[^a-z0-9]/g, "");

interface Answer { query?: { allcategories?: { category: string; files: number }[]; pages?: { title: string; missing?: boolean; imageinfo?: { url: string }[] }[]; normalized?: { from: string; to: string }[]; redirects?: { from: string; to: string }[] }; continue?: Record<string, string> }
// One at a time, and with a pause: it is a small wiki.
async function ask(query: Record<string, string>, again = 3): Promise<Answer> {
  await new Promise((done) => setTimeout(done, 1500));
  try { const res = await fetch(`${API}?${new URLSearchParams({ action: "query", format: "json", formatversion: "2", ...query })}`, { headers, signal: AbortSignal.timeout(30_000) }); if (!res.ok) throw new Error(String(res.status)); return await res.json(); }
  catch (e) { if (!again) throw e; await new Promise((done) => setTimeout(done, /429/.test(String(e)) ? 25_000 : 1500)); return ask(query, again - 1); }
}
async function table(name: string): Promise<string[][]> {
  const res = await fetch(`${CSV}/${name}.csv`, { headers });
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return (await res.text()).trim().split("\n").slice(1).map((l) => { const [a, b, ...rest] = l.split(","); return [a, b, rest.join(",").replace(/^"|"$/g, "")]; });
}

async function main() {
  const [moves, names, versions, called] = await Promise.all(["moves", "move_names", "versions", "version_names"].map(table)), slug = new Map(moves.map(([id, name]) => [id, name]));
  const moveOf = new Map(names.filter(([, lang]) => lang === "5").map(([id, , name]) => [plain(name), slug.get(id)!]));
  const french = new Map(versions.map(([id, name]) => [name, plain(called.find(([v, lang]) => v === id && lang === "5")?.[2] ?? "")]));
  const gameOf = (name: string) => KNOWN[name] ?? GAMES.find((g) => g.versions.every((v) => { const f = french.get(v); return !!f && plain(name).includes(f); }))?.code;

  const found: { game: string; name: string; path: string }[] = [];
  for (const { category, files } of (await ask({ list: "allcategories", acprefix: START.trim(), aclimit: "500", acprop: "size" })).query?.allcategories ?? []) {
    const game = category.startsWith(START) && files ? gameOf(category.slice(START.length)) : undefined;
    if (!game) continue;
    let next: Record<string, string> | undefined = {};
    while (next) {
      const a: Answer = await ask({ generator: "categorymembers", gcmtitle: `Catégorie:${category}`, gcmtype: "file", gcmlimit: "500", prop: "imageinfo", iiprop: "url", ...next });
      for (const p of a.query?.pages ?? []) {
        // "Lance-Flammes EV.mp4": its name, and the game.
        const [, name] = /^Fichier:(.+) \S+\.(?:mp4|gif|webm)$/.exec(p.title) ?? [], url = p.imageinfo?.[0]?.url;
        if (name && url?.startsWith(FILES)) found.push({ game, name: name.replace(/ \(capacité\)$/, ""), path: url.slice(FILES.length) });
      }
      next = a.continue;
    }
  }
  // Some are still called what the move was called then: its page knows the new name.
  const old = [...new Set(found.filter((f) => !moveOf.has(plain(f.name))).map((f) => f.name))];
  for (let i = 0; i < old.length; i += 50) {
    const { query } = await ask({ titles: old.slice(i, i + 50).join("|"), redirects: "1" }), to = new Map([...(query?.normalized ?? []), ...(query?.redirects ?? [])].map((r) => [r.from, r.to]));
    for (const name of old.slice(i, i + 50)) { let now = name; for (let n = 0; n < 3 && to.has(now); n++) now = to.get(now)!; const move = moveOf.get(plain(now.replace(/ \(capacité\)$/, ""))); if (move) moveOf.set(plain(name), move); }
  }
  const out: MoveClips = {}, lost = new Set<string>();
  // Some only have one for each way they can be, "Jugement (Feu)": the first of those, where there is none of the move itself.
  const ways = found.flatMap((f) => (!moveOf.has(plain(f.name)) && / \(.+\)$/.test(f.name) ? [{ ...f, name: f.name.replace(/ \(.+\)$/, ""), way: true }] : []));
  for (const { game, name, path, way } of [...found.filter((f) => !ways.some((w) => w.path === f.path)).map((f) => ({ ...f, way: false })), ...ways]) {
    const move = moveOf.get(plain(name));
    if (!move) { lost.add(name); continue; }
    const own = (out[move] ??= {}), had = own[game];
    // A film before a picture that moves.
    if (!had || (!way && had.endsWith(".gif") && !path.endsWith(".gif"))) own[game] = path;
  }
  const count = (all: MoveClips) => Object.values(all).reduce((n, own) => n + Object.keys(own).length, 0);
  let before: MoveClips = {};
  try { before = JSON.parse(readFileSync(OUT, "utf-8")); } catch { /* the first time */ }
  if (count(out) < count(before) * .9) throw new Error(`Only ${count(out)} clips, there were ${count(before)}`);
  writeFileSync(OUT, `{\n${Object.keys(out).sort().map((m) => `${JSON.stringify(m)}: ${JSON.stringify(out[m])}`).join(",\n")}\n}\n`);
  console.log(`${count(out)} clips of ${Object.keys(out).length} moves. Not known: ${[...lost].join(", ")}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
