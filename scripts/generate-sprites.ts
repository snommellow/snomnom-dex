// Builds lib/sprites.json: which pictures there are of each Pokémon and form, by set (lib/sprites.ts), lib/sprite-sets.json with
// the sets of games that came out since, and lib/menu-icons.json: whose small picture comes from which game (lib/menuIcons.ts).
// Also lib/moving.json: which game's large moving picture walks about in alive mode and the simulation (lib/moving.ts).
// Only reads the list of files at github.com/PokeAPI/sprites, not the pictures.
// Run: npm run generate:sprites
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { PokemonSummary } from "../lib/pokeapi";
import { GAMES } from "../lib/games";
import { formNumber } from "../lib/places";
import { ICON_GAMES, iconPath } from "../lib/menuIcons";
import { pickModels } from "../lib/moving";
import { SPRITE_SETS, setFor, spriteName, viewsIn, type SpriteSet } from "../lib/sprites";

const dir = mkdtempSync(join(tmpdir(), "sprites-"));
async function make() {
  execFileSync("git", ["clone", "-q", "--bare", "--depth", "1", "--filter=blob:none", "https://github.com/PokeAPI/sprites.git", dir]);
  const list = execFileSync("git", ["-C", dir, "ls-tree", "-r", "--name-only", "HEAD", "sprites/pokemon"], { maxBuffer: 1 << 28, encoding: "utf-8" });
  const files = new Set(list.trim().split("\n").map((f) => f.slice("sprites/pokemon/".length)));
  const pokemon = JSON.parse(readFileSync(join(process.cwd(), "lib/pokemon-data.json"), "utf-8")) as PokemonSummary[];
  const known = (g: { code: string }) => SPRITE_SETS.some((s) => s.codes?.includes(g.code) && !newKeys.has(s.key)), newKeys = new Set((JSON.parse(readFileSync(join(process.cwd(), "lib/sprite-sets.json"), "utf-8")) as SpriteSet[]).map((s) => s.key));
  const fresh = GAMES.filter((g) => !known(g)).flatMap((g) => setFor(g, files) ?? []), all = [...SPRITE_SETS.filter((s) => !newKeys.has(s.key)), ...fresh];
  const found: Record<string, Record<string, number>> = {};
  for (const who of pokemon.flatMap((p) => [spriteName(p), ...p.altForms.map((f) => spriteName(p, f))])) {
    const sets = all.map((set) => [set.key, viewsIn(set, who, files)] as const).filter(([, bits]) => bits);
    if (sets.length) found[who] = Object.fromEntries(sets);
  }
  const thin = SPRITE_SETS.filter((s) => !newKeys.has(s.key)).filter((set) => Object.values(found).filter((sets) => sets[set.key]).length < 100);
  if (thin.length) throw new Error(`Hardly any pictures for: ${thin.map((s) => s.name).join(", ")}. Were the folders moved?`);
  // The newest game drawn in this style that has them; the ones it lacks come from the next.
  const games = [...fresh.flatMap((s) => (s.icon ? [s.icon.slice("versions/".length, -"/icons/*.png".length)] : [])).reverse(), ...ICON_GAMES], icons: Record<string, string> = {};
  const ranges = (ids: number[]) => ids.reduce<number[][]>((out, id) => { const end = out[out.length - 1]; if (end && id === end[1] + 1) end[1] = id; else out.push([id, id]); return out; }, []).map(([a, b]) => (a === b ? a : b === a + 1 ? `${a} ${b}` : `${a}-${b}`)).join(" ");
  const left = new Set(pokemon.flatMap((p) => [p.id, formNumber(p.artworkUrl, p.id), ...p.altForms.map((f) => formNumber(f.artworkUrl, p.id))]).sort((a, b) => a - b));
  for (const game of games) {
    const its = [...left].filter((id) => files.has(iconPath(game, id)));
    its.forEach((id) => left.delete(id));
    if (its.length) icons[game] = ranges(its);
  }
  // How heavy they are is not in the list of names.
  const large = all.filter((set) => set.still.endsWith(".webp") || set.key === "lgpe").reverse(), models: { folder: string; sizes: Map<string, number> }[] = [];
  for (const { still } of large) {
    const folder = still.slice("versions/generation-".length, still.lastIndexOf("/")), sha = execFileSync("git", ["-C", dir, "rev-parse", `HEAD:sprites/pokemon/${still.slice(0, still.lastIndexOf("/"))}`], { encoding: "utf-8" }).trim();
    const res = await fetch(`https://api.github.com/repos/PokeAPI/sprites/git/trees/${sha}`, { headers: { "User-Agent": "fan-site-data/1.0" } });
    if (!res.ok) throw new Error(`No sizes for ${folder}: ${res.status}`);
    const { tree } = (await res.json()) as { tree: { path: string; size?: number }[] };
    models.push({ folder, sizes: new Map(tree.flatMap((f) => (f.size && /^\d+\.(webp|gif)$/.test(f.path) ? [[f.path.replace(/\.\w+$/, ""), f.size] as const] : []))) });
  }
  const moving = pickModels(Object.keys(found), models);
  if (Object.values(moving).join(" ").split(" ").length < 1000) throw new Error("Hardly any moving pictures. Were the folders moved?");
  writeFileSync(join(process.cwd(), "lib/moving.json"), `${JSON.stringify(moving, null, 1)}\n`);
  writeFileSync(join(process.cwd(), "lib/menu-icons.json"), `${JSON.stringify(icons, null, 1)}\n`);
  writeFileSync(join(process.cwd(), "lib/shown-as.json"), `${JSON.stringify(Object.fromEntries(pokemon.flatMap((p) => { const n = formNumber(p.artworkUrl, p.id); return n === p.id ? [] : [[p.id, n]]; })))}\n`);
  writeFileSync(join(process.cwd(), "lib/sprite-sets.json"), `${JSON.stringify(fresh, null, 1)}\n`);
  writeFileSync(join(process.cwd(), "lib/sprites.json"), `${JSON.stringify(found)}\n`);
  console.log(`${Object.keys(found).length} Pokémon and forms`);
}
make().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => rmSync(dir, { recursive: true, force: true }));
