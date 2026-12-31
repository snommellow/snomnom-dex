// Builds lib/game-facts.json, lib/game-entries.json and lib/move-texts.json: what each game says about every Pokémon.
// Run: npm run generate:games
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { GAMES, type Game } from "../lib/games";
import type { GameFactsData } from "../lib/gameFacts";
import type { MoveCategory, MoveInfo, MoveTexts } from "../lib/moves";
import { cleanFlavorText, type PokemonSummary } from "../lib/pokeapi";
import { formNumber } from "../lib/places";
import { TYPE_COLOR } from "../lib/typeColors";
import { LAND_SLUGS } from "../lib/lands";

const CSV = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv";
const CATEGORY: Record<string, MoveCategory> = { 1: "status", 2: "physical", 3: "special" };
// Changed for Scarlet and Violet, which PokeAPI doesn't know.
const BEFORE_SV: Record<string, number> = { "luster-purge": 70, "wicked-blow": 80, "glacial-lance": 130 };
// Its lists miss these too. Checked against Pokémon Showdown.
const OLD_PP = (move: string, gen: number) => (move === "shore-up" && gen < 9 ? "10" : undefined);
const OLD_ACCURACY = (move: string, gen: number) => {
  if (gen === 3 && (move === "memento" || move === "nightmare")) return "";
  if (gen === 3 && move === "nature-power") return "95";
  if ((gen === 2 || gen === 3) && ["foresight", "lock-on", "bide"].includes(move)) return "100";
  if ((gen === 3 && move === "odor-sleuth") || (gen === 2 && ["mimic", "pain-split"].includes(move))) return "100";
};
const STATS: Record<string, string> = { 1: "HP", 2: "Attack", 3: "Defense", 4: "Sp. Atk", 5: "Sp. Def", 6: "Speed" };
// Before Diamond and Pearl a move was physical or special by its type.
const SPECIAL = new Set(["fire", "water", "grass", "electric", "ice", "psychic", "dragon", "dark"]);

// Their moves hit where they land, and have other PP or none.
const REAL_TIME = new Set(["PLA", "ZA"]);

// How PokeAPI numbers them; 6 is Volt Tackle, for an Egg whose parent held a Light Ball.
const WAYS: Record<string, "tm" | "tutor" | "egg" | "again"> = { 2: "egg", 3: "tutor", 4: "tm", 6: "egg", 13: "again" };
// These only come from a regional form of the Pokémon before them.
const ONLY_FROM: Record<string, string> = {
  obstagoon: "linoone-galar", perrserker: "meowth-galar", sirfetchd: "farfetchd-galar", "mr-rime": "mr-mime-galar", cursola: "corsola-galar",
  runerigus: "yamask-galar", sneasler: "sneasel-hisui", overqwil: "qwilfish-hisui", clodsire: "wooper-paldea",
  "basculegion-male": "basculin-white-striped", "basculegion-female": "basculin-white-striped",
};

async function text(url: string): Promise<string> {
  for (let tries = 0; ; tries++) {
    const res = await fetch(url).catch(() => null);
    if (res?.ok) return res.text();
    if (tries === 3) throw new Error(`${url}: ${res?.status ?? "no answer"}`);
    await new Promise((r) => setTimeout(r, 1000 * (tries + 1)));
  }
}
type Row = Record<string, string>;
async function table(name: string): Promise<Row[]> {
  const raw = (await text(`${CSV}/${name}.csv`)).replace(/\r/g, "");
  let rows: string[][] = [[]];
  if (raw.includes('"')) {
    for (const [, quoted, plain, end] of raw.matchAll(/(?:"((?:[^"]|"")*)"|([^,\n]*))(,|\n|$)/g)) {
      rows[rows.length - 1].push(quoted?.replace(/""/g, '"') ?? plain);
      if (end !== ",") rows.push([]);
    }
  } else rows = raw.trim().split("\n").map((l) => l.split(","));
  const [head, ...body] = rows;
  return body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((k, i) => [k, r[i]])));
}
const by = <T,>(all: T[], key: (x: T) => string) => { const m = new Map<string, T[]>(); for (const x of all) { const k = key(x), l = m.get(k); if (l) l.push(x); else m.set(k, [x]); } return m; };

async function main() {
  const [moves, types, groups, learned, changes, typesNow, typesPast, statsNow, statsPast, abilities, abNow, abPast, versions, quotes, sayings, machines, items, species, exact] = await Promise.all([
    "moves", "types", "version_groups", "pokemon_moves", "move_changelog", "pokemon_types", "pokemon_types_past", "pokemon_stats", "pokemon_stats_past",
      "abilities", "pokemon_abilities", "pokemon_abilities_past", "versions", "pokemon_species_flavor_text", "move_flavor_text", "machines", "items", "pokemon_species", "pokemon",
  ].map(table));
  const typeName = new Map(types.map((t) => [t.id, t.identifier])), group = new Map(groups.map((g) => [g.identifier, g]));
  const order = new Map(groups.map((g) => [g.id, Number(g.order)]));
  const pokemon = JSON.parse(readFileSync(join(process.cwd(), "lib/pokemon-data.json"), "utf-8")) as PokemonSummary[];
  const numbers = new Set(pokemon.flatMap((p) => [p.id, ...p.altForms.map((f) => formNumber(f.artworkUrl, p.id))]).map(String));

  // Moves
  const moveById = new Map(moves.map((m) => [m.id, m])), changesOf = by(changes, (c) => c.move_id);
  const infoIn = (m: Row, game?: Game): MoveInfo => {
    let type = m.type_id, power = m.power, accuracy = m.accuracy, pp = m.pp;
    if (game) {
      // Each change lists what it was before, so the first one after the game counts.
      const at = Math.max(...game.groups.slice(0, 1).map((g) => order.get(group.get(g)!.id)!));
      const later = (changesOf.get(m.id) ?? []).filter((c) => order.get(c.changed_in_version_group_id)! > at)
        .sort((a, b) => order.get(a.changed_in_version_group_id)! - order.get(b.changed_in_version_group_id)!);
      type = later.find((c) => c.type_id)?.type_id ?? type;
      power = later.find((c) => c.power)?.power ?? power;
      accuracy = later.find((c) => c.accuracy)?.accuracy ?? OLD_ACCURACY(m.identifier, game.gen) ?? accuracy;
      pp = later.find((c) => c.pp)?.pp ?? OLD_PP(m.identifier, game.gen) ?? pp;
      if (game.gen < 9 && BEFORE_SV[m.identifier]) power = String(BEFORE_SV[m.identifier]);
      // Legends: Arceus has powers all its own that aren't listed anywhere here.
      if (game.code === "PLA") power = "";
    }
    const name = typeName.get(type)!, now = CATEGORY[m.damage_class_id];
    return [name, game && game.gen <= 3 && now !== "status" ? (SPECIAL.has(name) ? "special" : "physical") : now, Number(power) > 1 ? Number(power) : null, ...(game && REAL_TIME.has(game.code) ? [] as const : [Number(accuracy) || null, Number(pp)] as const)];
  };
  const names: string[] = [], indexOf = new Map<string, number>();
  const number = (name: string) => indexOf.get(name) ?? (indexOf.set(name, names.push(name) - 1), names.length - 1);
  const out: GameFactsData = { names, pokemon: {}, moves: {}, past: {}, machines: {} };
  const keep = (m: Row, game: Game) => {
    const now = infoIn(m), then = infoIn(m, game);
    out.moves[m.identifier] = now;
    if (now.join() !== then.join()) (out.past[game.code] ??= {})[m.identifier] = then;
    return number(m.identifier);
  };

  // The other ways to learn a move. Forms hatch from their own kind.
  const other = by(learned.filter((l) => WAYS[l.pokemon_move_method_id] && numbers.has(l.pokemon_id)), (l) => `${l.pokemon_id} ${l.version_group_id} ${WAYS[l.pokemon_move_method_id]}`);
  const known = (id: string, game: Game, way: string) => [...new Set(game.groups.flatMap((g) => (other.get(`${id} ${group.get(g)!.id} ${way}`) ?? []).map((l) => l.move_id)))];
  const kind = new Map(exact.map((p) => [p.identifier, p])), kindById = new Map(exact.map((p) => [p.id, p])), speciesById = new Map(species.map((s) => [s.id, s]));
  const parentOf = (id: string): string | undefined => {
    const own = kindById.get(id)!, from = speciesById.get(own.species_id)!.evolves_from_species_id;
    if (!from) return;
    const name = speciesById.get(from)!.identifier, region = own.identifier.match(new RegExp(`-(${LAND_SLUGS.join("|")})$`))?.[0];
    return (ONLY_FROM[own.identifier] && kind.get(ONLY_FROM[own.identifier])!.id) || kind.get(name + region)?.id || from;
  };
  const item = new Map(items.map((i) => [i.id, i.identifier]));
  for (const game of GAMES) {
    const of: Record<number, string> = {};
    for (const g of game.groups) for (const m of machines) if (m.version_group_id === group.get(g)!.id) of[keep(moveById.get(m.move_id)!, game)] ??= item.get(m.item_id)!.toUpperCase();
    if (Object.keys(of).length) out.machines[game.code] = of;
  }

  const levelUp = by(learned.filter((l) => l.pokemon_move_method_id === "1" && numbers.has(l.pokemon_id)), (l) => `${l.pokemon_id} ${l.version_group_id}`);
  const nowTypes = by(typesNow, (t) => t.pokemon_id), pastTypes = by(typesPast, (t) => t.pokemon_id);
  const nowStats = by(statsNow, (t) => t.pokemon_id), pastStats = by(statsPast, (t) => t.pokemon_id);
  const nowAb = by(abNow, (t) => t.pokemon_id), pastAb = by(abPast, (t) => t.pokemon_id);
  const ability = new Map(abilities.map((a) => [a.id, a]));
  // Rows say until which generation they held; the nearest one still ahead counts.
  const heldIn = (rows: Row[] | undefined, gen: number) => {
    const ahead = (rows ?? []).filter((r) => Number(r.generation_id) >= gen);
    return ahead.sort((a, b) => Number(a.generation_id) - Number(b.generation_id));
  };

  for (const id of numbers) for (const game of GAMES) {
    const rows = game.groups.map((g) => levelUp.get(`${id} ${group.get(g)!.id}`)).find(Boolean);
    if (!rows) continue;
    const seen = new Set<string>();
    const list = rows.sort((a, b) => Number(a.level) - Number(b.level) || Number(a.order || 0) - Number(b.order || 0)).filter((r) => !seen.has(r.move_id) && seen.add(r.move_id));
    for (const { move_id } of list) {
      keep(moveById.get(move_id)!, game);
    }
    const entry: GameFactsData["pokemon"][string][string] = { m: list.map((r) => `${number(moveById.get(r.move_id)!.identifier)},${r.level}`).join(" ") };
    for (const way of ["tm", "tutor", "again"] as const) {
      const its = known(id, game, way).filter((m) => way !== "again" || !seen.has(m)).map((m) => keep(moveById.get(m)!, game));
      const place = (n: number) => { const [, letters, digits] = /(\D+)(\d+)/.exec(out.machines[game.code]?.[n] ?? "") ?? []; return (letters === "TM" ? 0 : letters === "TR" ? 1000 : 2000) + Number(digits ?? 999); };
      if (its.length) entry[way] = (way === "tm" ? its.sort((a, b) => place(a) - place(b)) : its).join(" ");
    }
    // Only the first of a family hatches, and it keeps what it hatched with.
    for (let from: string | undefined = game.lacks?.includes("eggs") ? undefined : id; from; from = parentOf(from)) {
      const its = known(from, game, "egg").map((m) => keep(moveById.get(m)!, game));
      if (its.length) { entry.egg = its.join(" "); if (from !== id) entry.from = Number(kindById.get(from)!.species_id); break; }
    }

    const old = heldIn(pastTypes.get(id), game.gen);
    if (old.length) {
      const same = old.filter((r) => r.generation_id === old[0].generation_id);
      const was = same.sort((a, b) => Number(a.slot) - Number(b.slot)).map((r) => typeName.get(r.type_id)!);
      if (was.join() !== nowTypes.get(id)!.map((t) => typeName.get(t.type_id)).join()) entry.t = was;
    }

    const were = heldIn(pastStats.get(id), game.gen);
    const value = (stat: string) => Number(were.find((r) => r.stat_id === stat)?.base_stat ?? nowStats.get(id)!.find((r) => r.stat_id === stat)!.base_stat);
    if (game.gen === 1) entry.s = { HP: value("1"), Attack: value("2"), Defense: value("3"), Special: value("9"), Speed: value("6") };
    else if (were.some((r) => r.stat_id !== "9")) entry.s = Object.fromEntries(Object.entries(STATS).map(([n, name]) => [name, value(n)]));

    if (!game.lacks?.includes("abilities")) {
      const past = heldIn(pastAb.get(id), game.gen), now = nowAb.get(id) ?? [];
      const slots = ["1", "2", "3"].flatMap((slot) => {
        const row = past.find((r) => r.slot === slot) ?? now.find((r) => r.slot === slot);
        const a = row?.ability_id && ability.get(row.ability_id);
        return a && Number(a.generation_id) <= game.gen && !(slot === "3" && game.gen < 5) ? [slot === "3" ? [a.identifier, 1] as [string, 1] : [a.identifier] as [string]] : [];
      });
      const today = now.map((r) => ability.get(r.ability_id)!.identifier);
      if (slots.map((a) => a[0]).join() !== today.join()) entry.a = slots;
    }
    (out.pokemon[id] ??= {})[game.code] = entry;
  }

  const strange = Object.entries(out.moves).filter(([, m]) => !m[1] || !(m[0] in TYPE_COLOR)).map(([n]) => n);
  if (strange.length > 100) throw new Error(`No details for: ${strange.join(", ")}`);
  const count = GAMES.map((g) => `${g.code} ${pokemon.filter((p) => out.pokemon[p.id]?.[g.code]).length}`);
  const nowhere = pokemon.filter((p) => !out.pokemon[p.id]).map((p) => p.name);
  if (nowhere.length > 200) throw new Error(`In no game: ${nowhere.join(", ")}`);
  if (nowhere.length || strange.length) console.log(`Not known yet: ${[...nowhere, ...strange].join(", ")}`);

  // What each game says about a move, kept where the wording changes.
  const said = new Map(sayings.filter((s) => s.language_id === "9").map((s) => [`${s.move_id} ${s.version_group_id}`, s.flavor_text]));
  const texts: Record<string, MoveTexts> = {};
  for (const m of moves) if (out.moves[m.identifier]) {
    const own: MoveTexts = [];
    GAMES.forEach((g, i) => {
      const raw = g.groups.map((name) => said.get(`${m.id} ${group.get(name)!.id}`)).find(Boolean), words = raw && cleanFlavorText(raw).replace(/(\w)- (?=\w)/g, "$1-");
      // Moves a game has dropped only say so.
      if (words && !/can.t be used\./.test(words) && words !== own.at(-1)?.[1]) own.push([i, words]);
    });
    if (own.length) texts[m.identifier] = own;
  }

  // The Pokédex entries
  const quote = new Map(quotes.filter((q) => q.language_id === "9").map((q) => [`${q.species_id} ${q.version_id}`, q.flavor_text]));
  const version = new Map(versions.map((v) => [v.identifier, v.id]));
  const entries = Object.fromEntries(pokemon.map((p) => [p.id, Object.fromEntries(GAMES.flatMap((g) => {
    const found = g.versions.map((v) => quote.get(`${p.id} ${version.get(v)}`)).find(Boolean);
    return found ? [[g.code, cleanFlavorText(found)]] : [];
  }))]));

  const lines = (o: object) => `{\n${Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}`;
  writeFileSync(join(process.cwd(), "lib/game-facts.json"), `{"names": ${JSON.stringify(names)},\n"moves": ${JSON.stringify(out.moves)},\n"past": ${lines(out.past)},\n"machines": ${lines(out.machines)},\n"pokemon": ${lines(out.pokemon)}}\n`);
  writeFileSync(join(process.cwd(), "lib/game-entries.json"), `${lines(entries)}\n`);
  writeFileSync(join(process.cwd(), "lib/move-texts.json"), `${lines(texts)}\n`);
  console.log(count.join(", "));
}
main().catch((e) => { console.error(e); process.exit(1); });
