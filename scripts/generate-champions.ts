// Builds lib/champions.json: who is in Pokémon Champions, with their stats, abilities and moves there.
// From Pokémon Showdown's data (MIT, https://github.com/smogon/pokemon-showdown). Run: npm run generate:champions
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import type { ChampData, ChampEntry, ChampMove, Six } from "../lib/champions";
import type { MoveInfo } from "../lib/moves";
import type { PokemonSummary } from "../lib/pokeapi";

const FROM = "https://raw.githubusercontent.com/smogon/pokemon-showdown/master/data/";
const lib = (file: string) => join(process.cwd(), "lib", file);
const json = <T>(file: string) => JSON.parse(readFileSync(lib(file), "utf-8")) as T;

type Plain = string | number | boolean | null | undefined | Plain[] | { [key: string]: Plain };
type Table<T> = Record<string, T>;

// The files are programs. Only the plain values written in them are read; nothing in them is run.
function valueOf(node: ts.Expression): Plain {
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (node.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken) return -Number(valueOf(node.operand));
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(valueOf);
  if (ts.isObjectLiteralExpression(node)) {
    return Object.fromEntries(node.properties.flatMap((p) => ts.isPropertyAssignment(p) && !ts.isComputedPropertyName(p.name) ? [[(p.name as ts.Identifier | ts.StringLiteral | ts.NumericLiteral).text, valueOf(p.initializer)]] : []));
  }
  return undefined;
}
async function table<T>(path: string): Promise<Table<T>> {
  const res = await fetch(FROM + path);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  const source = ts.createSourceFile(path, await res.text(), ts.ScriptTarget.Latest);
  for (const s of source.statements) if (ts.isVariableStatement(s)) {
    const value = s.declarationList.declarations[0].initializer;
    if (value && ts.isObjectLiteralExpression(value)) return valueOf(value) as Table<T>;
  }
  throw new Error(`${path} has no table`);
}

interface Species { num: number; name: string; baseSpecies?: string; forme?: string; types: string[]; baseStats: Record<string, number>; abilities: Record<string, string>; requiredItem?: string; changesFrom?: string; battleOnly?: string }
interface Move { name: string; type: string; category: string; basePower: number; accuracy: number | true; pp: number; noPPBoosts?: boolean }
interface Words { name?: string; desc?: string; shortDesc?: string; champions?: { desc?: string; shortDesc?: string } }

const idOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
const proper = (text: string) => text.replaceAll("Pokemon", "Pokémon");
const slugOf = (name: string) => name.toLowerCase().replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, "-");
// Their names for forms that PokeAPI calls something else.
const SAME: [RegExp, string][] = [[/-breed$/, ""], [/-male-mega$/, "-m-mega"], [/-female$/, "-f"], [/-male$/, "-m"]];
// Only this one of its flowers is in the game, and nobody else can become Mega Floette.
const ONLY: Record<number, [id: string, name: string]> = { 670: ["floetteeternal", "Eternal Flower"] };
const theirs = (slug: string) => idOf(SAME.reduce((s, [from, to]) => s.replace(from, to), slug));

async function main() {
  const [species, formats, learnsets, moves, ownMoves, moveWords, abilityWords] = await Promise.all([
    table<Species>("pokedex.ts"), table<{ tier?: string; isNonstandard?: string }>("mods/champions/formats-data.ts"), table<{ learnset?: Record<string, string[]> }>("mods/champions/learnsets.ts"),
    table<Move>("moves.ts"), table<Partial<Move>>("mods/champions/moves.ts"), table<Words>("text/moves.ts"), table<Words>("text/abilities.ts"),
  ]);
  const pokemon = json<PokemonSummary[]>("pokemon-data.json");
  const slugs = new Map([...Object.keys(json<Record<string, unknown>>("moves.json")), ...json<{ names: string[] }>("game-facts.json").names].map((s) => [idOf(s), s]));

  const isIn = (id: string) => { const f = formats[id]; return !!f && f.tier !== undefined && f.tier !== "Illegal" && !f.isNonstandard; };
  const roster = new Set(Object.keys(species).filter(isIn));
  if (roster.size < 300) throw new Error(`Only ${roster.size} Pokémon: something changed in the source`);

  const data: ChampData = { names: [], moves: {}, abilities: {}, entries: {} }, used = new Set<string>(), numbers = new Map<string, number>(), dull: string[] = [];
  const numberOf = (move: string) => {
    const slug = slugs.get(move) ?? slugOf(moves[move].name);
    if (!numbers.has(slug)) {
      numbers.set(slug, data.names.push(slug) - 1);
      const was = moves[move], now = { ...was, ...Object.fromEntries(Object.entries(ownMoves[move] ?? {}).filter(([, v]) => v !== undefined)) } as Move;
      const power = (m: Move) => m.basePower || null, sure = (m: Move) => (m.accuracy === true ? null : m.accuracy);
      const pp = Math.min(20, now.pp), words = moveWords[move]?.champions;
      const changed = {
        ...(was.type !== now.type ? { type: was.type.toLowerCase() } : {}), ...(power(was) !== power(now) ? { power: power(was) } : {}), ...(sure(was) !== sure(now) ? { accuracy: sure(was) } : {}),
      };
      data.moves[slug] = {
        info: [now.type.toLowerCase(), now.category.toLowerCase() as MoveInfo[1], power(now), sure(now), now.noPPBoosts ? pp : (pp / 5 + 1) * 4],
        ...(Object.keys(changed).length ? { was: changed } : {}),
        ...(words ? { says: proper(words.desc ?? words.shortDesc ?? "") } : {}),
      } satisfies ChampMove;
    }
    return numbers.get(slug)!;
  };
  const movesOf = (id: string): string[] => {
    const own = learnsets[id]?.learnset;
    if (own) return Object.keys(own);
    const from = species[id].changesFrom ?? species[id].battleOnly ?? species[id].baseSpecies;
    return from && idOf(from) !== id ? movesOf(idOf(from)) : [];
  };
  const entryOf = (id: string): ChampEntry => {
    used.add(id);
    const s = species[id], b = s.baseStats, known = movesOf(id).filter((m) => moves[m]);
    if (!known.length) dull.push(id);
    const abilities = Object.values(s.abilities).map((name) => {
      const slug = slugOf(name), words = abilityWords[idOf(name)];
      data.abilities[slug] ??= { says: proper(words?.champions?.desc ?? words?.champions?.shortDesc ?? words?.desc ?? words?.shortDesc ?? ""), ...(words?.champions ? { changed: true } : {}) };
      return slug;
    });
    return {
      types: s.types.map((t) => t.toLowerCase()), base: [b.hp, b.atk, b.def, b.spa, b.spd, b.spe] as Six, abilities,
      moves: known.map(numberOf).sort((a, b) => a - b).join(" "), ...(s.requiredItem ? { stone: s.requiredItem } : {}),
    };
  };
  const plain = new Map(Object.entries(species).filter(([, s]) => s.num > 0 && !s.forme).map(([id, s]) => [s.num, id]));
  for (const p of pokemon) {
    const [base, as] = ONLY[p.id] ?? [plain.get(p.id)!], own: Record<string, ChampEntry> = {};
    if (isIn(base)) own[""] = { ...entryOf(base), ...(as ? { as } : {}) };
    for (const f of p.altForms) {
      const id = theirs(f.slug);
      if (id !== base && isIn(id)) own[f.slug] = entryOf(id);
    }
    if (Object.keys(own).length) data.entries[p.id] = own;
  }
  writeFileSync(lib("champions.json"), `${JSON.stringify(data)}\n`);
  const entries = Object.values(data.entries);
  console.log(`${entries.length} Pokémon, ${entries.reduce((n, e) => n + Object.keys(e).filter(Boolean).length, 0)} forms, ${data.names.length} moves (${Object.values(data.moves).filter((m) => m.was || m.says).length} changed), ${Object.keys(data.abilities).length} abilities`);
  console.log("not shown here:", [...roster].filter((id) => !used.has(id)).join(", ") || "nobody");
  console.log("without itself:", Object.entries(data.entries).filter(([, e]) => !e[""]).map(([id]) => id).join(", ") || "nobody", "| no moves:", dull.join(", ") || "nobody");
  const unnamed = data.names.filter((n) => !slugs.has(idOf(n)));
  if (unnamed.length) console.log("new moves:", unnamed.join(", "));
}

main().catch((e) => { console.error(e); process.exit(1); });
