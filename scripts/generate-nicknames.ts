// Writes lib/nicknames.json: Pokémon that already have a nickname in the games, the anime or the Adventures manga.
// The names of the trades in the first three generations come from the games themselves (the pret projects), the rest
// from the Pokémon Wiki on Fandom (CC BY-SA). Stops without touching the file when either can't be reached.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Famous, FamousData } from "../lib/nicknames";
import type { PokemonSummary } from "../lib/pokeapi";

const lib = (file: string) => join(process.cwd(), "lib", file);
const everyone = JSON.parse(readFileSync(lib("pokemon-data.json"), "utf-8")) as PokemonSummary[];
const flat = (s: string) => s.toLowerCase().normalize("NFD").replace(/♀/g, "f").replace(/♂/g, "m").replace(/[^a-z0-9]/g, "");
const byName = new Map(everyone.flatMap((p) => [[flat(p.name), p], [flat(p.name).replace(/(male|incarnate|disguised|ordinary|average|midday|solo|baile|shieldmeadow|redstriped|plant|altered|land)$/, ""), p]] as const));
byName.set("nidoran", everyone.find((p) => p.id === 29)!);
byName.set("nidoranf", everyone.find((p) => p.id === 29)!);
byName.set("nidoranm", everyone.find((p) => p.id === 32)!);

async function text(url: string): Promise<string> {
  const res = await fetch(url, { headers: { "User-Agent": "pokedex-data-script/1.0" }, signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.text();
}

const title = (s: string) => s.toLowerCase().replace(/(^|[ -])\p{L}/gu, (c) => c.toUpperCase());
const all: Famous[] = [];

async function main() {
  // The games' own lists of trades.
  const PRET = "https://raw.githubusercontent.com/pret/";
  const [red, yellow, gold, crystal, ruby, emerald, fire, wiki] = await Promise.all([
    "pokered/master/data/events/trades.asm", "pokeyellow/master/data/events/trades.asm", "pokegold/master/data/events/npc_trades.asm",
    "pokecrystal/master/data/events/npc_trades.asm", "pokeruby/master/src/trade.c", "pokeemerald/master/src/data/trade.h", "pokefirered/master/src/data/ingame_trades.h",
  ].map((path) => text(PRET + path)).concat(text(`https://pokemon.fandom.com/api.php?${new URLSearchParams({ action: "query", format: "json", formatversion: "2", prop: "revisions", rvprop: "content", rvslots: "main", titles: "List of nicknamed Pokémon" })}`)));
  const traded = (species: string, name: string, owner: string, game: string) => {
    const pokemon = byName.get(flat(species.replace(/_F$/, "f").replace(/_M$/, "m")));
    if (!pokemon) throw new Error(`Unknown: ${species}`);
    if (!all.some((f) => f.id === pokemon.id && f.name === title(name) && f.owner === title(owner))) all.push({ id: pokemon.id, name: title(name), owner: title(owner), from: "games", game });
  };
  for (const [source, game] of [[red, "Red & Blue"], [yellow, "Yellow"]] as const)
    for (const line of source.split("\n")) {
      const found = /^\s*npctrade \w+,\s*(\w+),.*?"(.+?)"(?!.*unused)/.exec(line);
      if (found) traded(found[1], found[2], "", game);
    }
  for (const [source, game] of [[gold, "Gold & Silver"], [crystal, "Crystal"]] as const) for (const [, species, name, owner] of source.matchAll(/npctrade TRADE_DIALOGSET_\w+,\s*\w+,\s*(\w+),\s*"(.+?)".*?"(.+?)"/g)) traded(species, name, owner, game);
  // The first of the two lists there is the English one.
  for (const [, name, species, owner] of [...ruby.matchAll(/_\("([A-Z]+)"\),\s*SPECIES_(\w+),[^"]*?_\("([A-Z]+)"\)/g)].slice(0, 2)) traded(species, name, owner, "Ruby & Sapphire");
  traded("CORSOLA", "COROSO", "LANE", "Ruby & Sapphire");
  for (const [source, game] of [[emerald, "Emerald"], [fire, "FireRed & LeafGreen"]] as const)
    for (const [, name, species, owner] of source.matchAll(/\.nickname = _\("(.+?)"\),\s*\.species = SPECIES_(\w+),[\s\S]*?\.otName = _\("(.+?)"\)/g)) traded(species, name, owner, game);
  const fromTrades = all.length;

  // "*[[Lt. Surge]]'s [[Pikachu]], Volty" or "*DUX, a [[Farfetch'd]]"
  const page = (JSON.parse(wiki) as { query: { pages: { revisions: { slots: { main: { content: string } } }[] }[] } }).query.pages[0].revisions[0].slots.main.content;
  let from: Famous["from"] = "games";
  const lost: string[] = [];
  for (const line of page.split("\n")) {
    if (/^==\s*Anime/.test(line)) from = "anime";
    if (/^==\s*Manga/.test(line)) from = "manga";
    if (!line.startsWith("*")) continue;
    const says = line.slice(1).replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/[’‘]/g, "'").trim();
    // Those without an owner are the first trades, which are here already.
    if (/, an? /.test(says) && from === "games") continue;
    const found = /^(?:(.+?)(?:'s|s') )?(.+?)(?<!Mr|Jr)[,.] (.+)$/.exec(says);
    const species = (s: string) => s.replace(/^shiny | X2$| or .*$/g, "").trim();
    const pokemon = found && byName.get(flat(species(found[2])));
    if (!pokemon) { lost.push(says); continue; }
    const owner = (found[1] ? (/^.+?s' /.test(says) && !/'s /.test(says) ? `${found[1]}s` : found[1]) : "").replace(/^Liko's?$/, "Liko");
    if (from === "games" && all.slice(0, fromTrades).some((f) => everyone.find((p) => p.id === f.id)!.familyId === pokemon.familyId && owner.slice(0, 3).toLowerCase() === f.owner.slice(0, 3).toLowerCase())) continue;
    for (const part of found[3].split(/(?<=\))\//)) {
      // Where a name was translated twice, the first is the one in the books today. "Tep (As Tepig)" had that one then.
      const [, name, then] = /^(.+?)(?:\s*\(As (\w+)\))?$/.exec(part)!;
      const id = then ? byName.get(flat(then))!.id : pokemon.id;
      const one = name.split("/")[0].trim();
      if (!all.some((f) => f.id === id && f.name === one && f.owner === owner && f.from === from)) all.push({ id, name: one, owner, from });
    }
  }
  if (all.length < 180) throw new Error(`Only ${all.length} nicknames: something has changed there`);
  const data: FamousData = {};
  for (const f of all) (data[everyone.find((p) => p.id === f.id)!.familyId] ??= []).push(f);
  writeFileSync(lib("nicknames.json"), `${JSON.stringify(data)}\n`);
  console.log(`${all.length} nicknames (${fromTrades} from the games' own trades) in ${Object.keys(data).length} families`);
  if (lost.length) console.log("Not understood:", lost.join(" | "));
}

main().catch((e) => { console.error(e); process.exit(1); });
