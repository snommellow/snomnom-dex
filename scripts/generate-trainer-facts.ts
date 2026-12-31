// Writes lib/trainer-facts.json: for each named trainer the games they are in, their teams there, where they come from,
// their type, official artwork and sprites. From Poképédia and the Pokémon Wiki on Fandom (both CC BY-SA); which page is
// whose is in lib/trainer-pages.json, what they do in lib/trainerJobs.ts. Only facts are taken, none of their text.
// Stops without touching the file when one of them can't be reached or too little comes back.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { GAMES } from "../lib/games";
import { HOMES, JOBS } from "../lib/trainerJobs";
import { withStarters, type Battle, type Member, type TrainerFacts } from "../lib/trainerBooks";
import { formTold, willMega, type Told } from "../lib/trainerForms";
import type { PokemonSummary } from "../lib/pokeapi";
import { trainerCards, type TrainerEntry } from "../lib/trainerapi";
import { ask, FANDOM, plain, POKEPEDIA, sources, teamsOf, withTeamPages } from "../lib/wikis";
import { LAND_SLUGS, landNamed } from "../lib/lands";

const lib = (file: string) => join(process.cwd(), "lib", file);
const read = <T>(file: string) => JSON.parse(readFileSync(lib(file), "utf-8")) as T;

// The same person to Poképédia; to the games, one plays the first and meets the other in the second.
const ONLY: Record<string, string> = { Leaf: "FRLG", Green: "LGPE" };

// Poképédia's codes for the main games. Anything else is a side game.
const CODES: Record<string, string> = {
  RB: "RB", J: "RB", RBJ: "RB", O: "GS", A: "GS", OA: "GS", C: "GS", OAC: "GS", RS: "RS", E: "RS", RSE: "RS", RFVF: "FRLG", DP: "DP", Pt: "Pt", DPP: "DP", HGSS: "HGSS", NB: "BW", N2B2: "B2W2", NB2: "B2W2",
  XY: "XY", ROSA: "ORAS", SL: "SM", USUL: "USUM", SLUSUL: "SM", LGPE: "LGPE", "LGPÉ": "LGPE", EB: "SwSh", "ÉB": "SwSh", DEPS: "BDSP", LPA: "PLA", EV: "SV", "ÉV": "SV", LPZA: "ZA",
};
// Its categories spell them out.
const NAMED: Record<string, string> = {
  "Rouge et Bleu": "RB", Jaune: "RB", "Or et Argent": "GS", Cristal: "GS", "Rubis et Saphir": "RS", "Émeraude": "RS", "Rouge Feu et Vert Feuille": "FRLG", "Diamant et Perle": "DP", Platine: "Pt", "Or HeartGold et Argent SoulSilver": "HGSS",
  "Noir et Blanc": "BW", "Noir 2 et Blanc 2": "B2W2", "X et Y": "XY", "Rubis Oméga et Saphir Alpha": "ORAS", "Soleil et Lune": "SM", "Ultra-Soleil et Ultra-Lune": "USUM", "Let's Go, Pikachu et Let's Go, Évoli": "LGPE",
  "Épée et Bouclier": "SwSh", "Diamant Étincelant et Perle Scintillante": "BDSP", "Légendes Pokémon : Arceus": "PLA", "Écarlate et Violet": "SV", "Légendes Pokémon : Z-A": "ZA",
};
// Of those it has no page for, from Fandom's.
const ALSO_IN: Record<string, string[]> = {
  Gideon: ["FRLG"], Selphy: ["FRLG"], Li: ["GS", "HGSS"], "Gabby and Ty": ["RS", "ORAS"], "Winstrate Family": ["RS", "ORAS"], Felicity: ["DP", "Pt", "HGSS"], Roseanne: ["DP", "BDSP"], Ress: ["PLA"], "Shadow Triad": ["BW", "B2W2"], Charles: ["BW", "B2W2"],
  Chalmers: ["XY"], Inver: ["XY", "ORAS"], Mani: ["ZA"], Josée: ["ZA"], Asami: ["ZA"], Zach: ["ZA"], Xavi: ["ZA"], Yvon: ["ZA"], Rintaro: ["ZA"], "Harper and Sarah": ["SM", "USUM"], Brigette: [],
};
const ALONE = ["Bugsy", "May", "Brendan", "Dawn", "Rosa"];
const SORTS = ["battle", "map", "face"];
const ORDER = GAMES.map((g) => g.code);
const FROM = LAND_SLUGS.map((l) => l[0].toUpperCase() + l.slice(1)).join("|");
const TYPES: Record<string, string> = {
  normal: "normal", feu: "fire", eau: "water", plante: "grass", electrik: "electric", glace: "ice", combat: "fighting", poison: "poison", sol: "ground", vol: "flying", psy: "psychic", insecte: "bug", roche: "rock", spectre: "ghost", dragon: "dragon", tenebres: "dark", acier: "steel", fee: "fairy", stellaire: "stellar",
};

/** A French name for every English one, from PokeAPI's tables. */
async function words(table: string): Promise<{ byFrench: Map<string, string>; idOf: Map<string, number>; english: Map<number, string> }> {
  const res = await fetch(`https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/${table}.csv`);
  if (!res.ok) throw new Error(`${table}: ${res.status}`);
  const fr = new Map<string, number>(), en = new Map<number, string>();
  for (const line of (await res.text()).split("\n").slice(1)) {
    const [id, language, name] = line.split(",");
    if (language === "5") fr.set(key(name), Number(id));
    if (language === "9") en.set(Number(id), name.replace(/^"|"$/g, ""));
  }
  return { idOf: fr, english: en, byFrench: new Map([...fr].flatMap(([name, id]) => (en.has(id) ? [[name, en.get(id)!] as const] : []))) };
}
// Only the letters: spaces, dashes and accents come and go between the games.
const key = (s: string) => plain(s).toLowerCase().replace(/œ/g, "oe").normalize("NFD").replace(/[^a-z0-9♀♂]/g, "");
// Old games cut long names short.
function find(all: Map<string, string>, name: string): string | undefined {
  const whole = all.get(key(name));
  if (whole) return whole;
  const start = key(name), like = start.length > 5 ? [...all].filter(([k]) => k.startsWith(start)) : [];
  return like.length === 1 ? like[0][1] : undefined;
}
const text = (s = "") => s.replace(/<!--[\s\S]*?-->/g, "").replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/\{\{[Ss]up\|[^}]*\}\}|<[^>]*>/g, "").trim();
const cell = (s = "") => text(s).split("{{!}}")[0].replace(/\s*\([^)]*\)$/, "").replace(/\{\{.*?\}\}/g, "").trim();

/** "Striaton City" is "Striaton City, Unova" on the next page. */
const town = (home: string, region: string) => (home && !home.includes(",") && /^[A-Z][a-z]+$/.test(region) && home !== region ? `${home}, ${region}` : home);

const missing = new Map<string, number>();
const miss = (what: string) => { missing.set(what, (missing.get(what) ?? 0) + 1); };

async function main() {
  const pages = read<Record<string, [string | null, string | null]>>("trainer-pages.json");
  const known = new Map(read<PokemonSummary[]>("pokemon-data.json").map((p) => [p.id, p]));
  const dex = known;
  for (const name of JOBS.keys()) if (!pages[name]) throw new Error(`No page noted for ${name}`);
  const [species, moves, items, english, french, cards] = await Promise.all([
    words("pokemon_species_names"), words("move_names"), words("item_names"),
    sources(FANDOM, [...new Set(Object.values(pages).flatMap(([en]) => en ?? []))]).then((all) => withTeamPages(FANDOM, all)),
    sources(POKEPEDIA, [...new Set(Object.values(pages).flatMap(([, fr]) => fr ?? []))]),
    trainerCards([...JOBS.keys()]),
  ]);

  // Names as the games of the time had them: the wiki sends those on to today's.
  for (const [all, field, kind] of [[moves.byFrench, "capacité\\d", " (capacité)"], [items.byFrench, "objet", ""]] as const) {
    const old = [...new Set([...french.values()].flatMap((page) => [...page.matchAll(new RegExp(`\\|\\s*p\\d-${field}\\s*=([^\\n]*)`, "g"))].map((m) => cell(m[1]))))].filter((n) => /[a-z]{3}/i.test(n) && !/aucun/i.test(n) && !find(all, n));
    const asked = new Map(old.flatMap((n) => [...new Set([n + kind, n])].map((title) => [title, n])));
    if (kind) { all.set(key("Fléau"), "Flail"); all.set(key("Change-Vitesse"), "Shift Gear"); }
    for (let i = 0; i < asked.size; i += 40) {
      const { query } = await ask(POKEPEDIA, { titles: [...asked.keys()].slice(i, i + 40).join("|"), redirects: "1" });
      for (const { from, to } of query.redirects as { from: string; to: string }[] | undefined ?? []) {
        const now = all.get(key(to.replace(/ \(.*/, "")));
        if (now && asked.has(from)) all.set(key(asked.get(from)!), now);
      }
    }
  }

  // What the French games call the forms, by their slugs.
  const [slugs, frenchForms] = await Promise.all(["pokemon_forms", "pokemon_form_names"].map(async (table) => (await fetch(`https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/${table}.csv`)).text()));
  const slugOf = new Map(slugs.split("\n").map((l) => l.split(",")).map(([id, slug]) => [id, slug]));
  const formNames = new Map(frenchForms.split("\n").map((l) => l.split(",")).filter((l) => l[1] === "5" && slugOf.has(l[0])).map(([id, , form = "", whole = ""]) => [slugOf.get(id)!, `${form} ${whole}`]));
  const formOf = (id: string, told: Told) => { const [number, land] = id.split("-"); return formTold(known.get(Number(number))!, land ? `-${land}` : "", told, formNames); };
  // "Smogogo" or "Smogogo de Galar" with its forme beside it.
  function pokemonKey(name: string, forme = ""): string | undefined {
    const [, plainName, land] = name.match(new RegExp(`^(.*?)(?: (?:d'|de )(${FROM}))?$`))!, id = species.idOf.get(key(plainName));
    if (!id) { if (name) miss(`Pokémon ${name}`); return undefined; }
    const from = (land ?? forme.match(new RegExp(FROM))?.[0])?.toLowerCase(), suffix = from ? `-${from}` : "";
    return `${id}${suffix && known.get(id)?.altForms.some((f) => f.slug.includes(suffix)) ? suffix : ""}`;
  }

  function battlesOn(page: string): Battle[] {
    return [...page.matchAll(/\{\{Tableau Dresseur([\s\S]*?)\n\s*\}\}/g)].flatMap(([, body]): Battle[] => {
      const all = new Map<string, string>();
      for (const part of body.replace(/<!--[\s\S]*?-->/g, "").split(/\n\s*\|/)) { const at = part.indexOf("="); if (at > 0) all.set(part.slice(0, at).trim(), part.slice(at + 1).trim()); }
      const game = CODES[text(all.get("jeu"))];
      if (!game) return [];
      const starter = pokemonKey(cell(all.get("pokémon-départ")));
      const team = [1, 2, 3, 4, 5, 6].flatMap((n): Member[] => {
        const get = (what: string) => cell(all.get(`p${n}-${what}`)), level = Number(get("niveau").match(/\d+/)?.[0]), its = pokemonKey(get("nom"), get("forme"));
        if (!its || !level || level > 100) return [];
        const known = [1, 2, 3, 4].flatMap((m) => { const fr = get(`capacité${m}`); if (!fr || /^[-—?]+$/.test(fr)) return []; const en = find(moves.byFrench, fr); if (!en) miss(`move ${fr}`); return en ?? []; });
        const held = get("objet"), item = held && !/aucun|^[-—?]+$/i.test(held) ? find(items.byFrench, held) : undefined;
        if (held && !item) miss(`item ${held}`);
        const tera = TYPES[key(get("typetéracristal"))], extra = get("méga") ? "mega" : get("gmax") ? "gmax" : get("téra") && tera ? `tera ${tera}` : willMega(dex.get(parseInt(its))!, item) ? "mega" : undefined;
        const form = formOf(its, { french: text(all.get(`p${n}-forme`)), types: [get("type1"), get("type2")].flatMap((t) => TYPES[key(t)] ?? []), female: /♀|femelle/i.test(all.get(`p${n}-sexe`) ?? ""), item });
        return [{ id: its, level, ...(known.length ? { moves: known } : {}), ...(item ? { item } : {}), ...(extra ? { extra } : {}), ...(form ? { form } : {}) }];
      });
      return team.length ? [{ game, ...(starter ? { starter } : {}), team }] : [];
    });
  }

  // Every picture named "Sprite Gamin RS.png": whose, and from which game. Many are on no page of their own.
  const folder = new Map<string, string[]>(), dressed = new Map<string, string[]>();
  await Promise.all(["Sprite", "Overworld", "VS"].map(async (sort) => {
    for (let from: Record<string, string> = {}; ;) {
      const body = await ask(POKEPEDIA, { list: "allimages", aiprefix: `${sort}_`, ailimit: "500", aiprop: "", ...from }) as { query: { allimages: { name: string }[] }; continue?: Record<string, string> };
      for (const { name } of body.query.allimages) {
        const file = name.replace(/_/g, " "), whose = file.match(/^\S+ (.+) (\S+)\.\w+$/);
        if (!whose || !CODES[whose[2]]) continue;
        const [, who, how] = whose[1].match(/^(.+?)(?: \(([^)]*)\))?$/)!, into = how ? dressed : folder;
        if (!/crédits|intro|écran|concours/i.test(how ?? "")) into.set(who, [...(into.get(who) ?? []), file]);
      }
      if (!body.continue) break;
      // Those that start with a number are Pokémon.
      from = body.continue;
    }
  }));
  const people = new Map(read<TrainerEntry[]>("trainer-data.json").map((t) => [t.name, t]));
  const byEnglish = [...species.english].map(([id, name]) => ({ id, name: plain(name).toLowerCase() })).sort((a, b) => b.name.length - a.name.length);
  const moveNames = new Map([...moves.english.values()].map((n) => [key(n), n])), itemNames = new Map([...items.english.values()].map((n) => [key(n), n]));
  const facts: Record<string, TrainerFacts> = {}, wanted = new Map<string, Set<string>>();
  const want = (file: string, name: string) => { const title = `Fichier:${file.replace(/_/g, " ").trim()}`; wanted.set(title, (wanted.get(title) ?? new Set()).add(name)); return title; };
  const drawn = new Map<string, { art?: string; sprites: { game: string; kind: "battle" | "map" | "face"; file: string }[] }>();

  // "Rosemary (Championne)" only for the games that have no plain "Rosemary".
  const picturesNamed = (name: string) => {
    const plainly = folder.get(name) ?? [], when = (file: string) => file.match(/^\S+/)![0] + file.match(/\S+$/)![0], has = new Set(plainly.map(when));
    return [...plainly, ...(dressed.get(name) ?? []).filter((file) => !has.has(when(file)))];
  };
  const picturesOf = (all: string[], name: string) => [...new Set(all)].flatMap((file) => {
    const [, sort, code] = file.match(/^(Sprite|Overworld|VS|Menu) .*? (\S+)\.\w+$/) ?? [], game = CODES[code];
    return game ? [{ game, kind: sort === "Overworld" ? "map" as const : sort === "Sprite" ? "battle" as const : "face" as const, file: want(file, name) }] : [];
  });

  for (const name of JOBS.keys()) {
    const [en, fr] = pages[name], here = english.get(en ?? "") ?? "", there = french.get(fr ?? "") ?? "";
    const field = (page: string, what: string) => page.match(new RegExp(`\\|\\s*${what}\\s*=[ \\t]*([^\\n]*)`))?.[1];
    // Every team; the other wiki's too when it has someone in it that this one doesn't know of in that game.
    const battles = battlesOn(there), has = new Set(battles.flatMap((b) => b.team.map((m) => `${b.game} ${m.id}`))), region = people.get(name)?.region ?? "";
    const listed = new Set([...there.matchAll(/\[\[Catégorie:Personnage \(([^)]*)\)/g)].flatMap(([, g]) => NAMED[g] ?? []).concat(ALSO_IN[name] ?? []));
    const seen = new Set<string>();
    const named = (text: string) => byEnglish.find((p) => text.toLowerCase().includes(p.name))?.id, move = (en: string) => moveNames.get(key(en)), thing = (en: string) => itemNames.get(key(en));
    for (const { game, starter, at, members } of teamsOf(here, region)) {
      if ((listed.size && !listed.has(game))) continue;
      const team = members.flatMap(({ name: text, level, moves, item, ...told }): Member[] => {
        const id = named(text), from = landNamed(text), land = from ? `-${from}` : "";
        if (!id) miss(`Pokémon ${text}`);
        const known = moves.flatMap((m) => move(m) ?? []), held = item && thing(item);
        if (!id) return [];
        const mon = `${id}${land}`, form = formOf(mon, { ...told, item: held });
        // The other page has this one, without saying which form it is.
        if (form) for (const b of battles) if (b.game === game) for (const m of b.team) if (m.id === mon && m.level === level && !m.form) m.form = form;
        return [{ id: mon, level, ...(known.length ? { moves: known } : {}), ...(held ? { item: held } : {}), ...(willMega(dex.get(id)!, held) ? { extra: "mega" } : {}), ...(form ? { form } : {}) }];
      });
      const first = starter && named(starter);
      if (team.some((m) => !has.has(`${game} ${m.id}`)) && !seen.has(game + starter + JSON.stringify(team))) { seen.add(game + starter + JSON.stringify(team)); battles.push({ game, ...(first ? { starter: `${first}` } : {}), ...(at ? { at: at.replace(/^Pokemon /, "Pokémon ").replace(/;.*/, "") } : {}), team }); }
    }
    battles.sort((a, b) => ORDER.indexOf(a.game) - ORDER.indexOf(b.game));

    const shown = [...(there.match(/=== Sprites ===[\s\S]*?(?=\n==[^=]|\n=== )/)?.[0] ?? "").matchAll(/\[\[Fichier:([^\]|]+)/g)].map((m) => m[1].replace(/_/g, " ").trim());
    // A name that needs brackets is shared, and so would the pictures be, unless it is one of these.
    const pictures = picturesOf([...shown, ...(!fr || (fr.includes("(") && !ALONE.includes(name)) ? [] : picturesNamed(fr.replace(/ \(.*$/, "")))], name).filter((p) => shown.includes(p.file.slice(8)) || !listed.size || listed.has(p.game));
    const image = field(there, "image")?.match(/(?:Fichier:|File:)?([^\[\]|{}]+\.(?:png|jpg|webp|gif))/i)?.[1];
    drawn.set(name, { ...(image ? { art: want(image, name) } : {}), sprites: pictures });

    const code = (g: string) => ({ Y: "RB", C: "GS", E: "RS", LA: "PLA", LZA: "ZA" }[g] ?? g);
    const games = new Set([...battles.map((b) => b.game), ...pictures.map((p) => p.game), ...(JOBS.get(name)!.flatMap((j) => j.games ?? []).map(code)), ...listed]);
    const type = [...(field(here, "type") ?? "").matchAll(/([A-Z][a-z]+)/g)].map((m) => m[1].toLowerCase()).find((t) => Object.values(TYPES).includes(t));
    const favourite = TYPES[key((field(there, "pokemonpref") ?? "").match(/\{\{type\|([^}|]+)/i)?.[1] ?? "")];
    const from = name in HOMES ? HOMES[name] : town(text(field(here, "hometown")?.replace(/\{\{.*/, "").split(/<br|<hr/)[0]).replace(/\s*\(.*$/, ""), text(field(here, "region")));
    const ja = text(field(here, "ja_name") ?? "").match(/^[\p{Script=Katakana}\p{Script=Hiragana}\p{Script=Han}ー・＝]+/u)?.[0] ?? text(field(there, "nomja") ?? "").match(/^[\p{Script=Katakana}\p{Script=Hiragana}\p{Script=Han}ー・＝]+/u)?.[0];
    facts[name] = {
      games: ORDER.filter((g) => games.has(g)), battles: withStarters(battles, (id) => known.get(id)?.familyId), sprites: [],
      ...(type ?? favourite ? { type: type ?? favourite } : {}), ...(from && /^[A-Z]/.test(from) ? { from } : {}), ...(ja ? { ja } : {}),
      ...(cards.get(name)?.length ? { cards: cards.get(name) } : {}),
    };
  }

  // The classes: their pages say what they are called in the other languages.
  const classes = new Map([...people.values()].filter((t) => t.region === "Universal").map((t) => [key(t.name), t.name]));
  for (let from: Record<string, string> = {}; ;) {
    const body = await ask(POKEPEDIA, { generator: "categorymembers", gcmtitle: "Catégorie:Classe de Dresseurs", gcmlimit: "50", prop: "langlinks", lllimit: "500", ...from }) as { query: { pages: { title: string; langlinks?: { lang: string; title: string }[] }[] }; continue?: Record<string, string> };
    for (const { title, langlinks } of body.query.pages) {
      const called = (lang: string) => langlinks?.find((l) => l.lang === lang)?.title.replace(/\s*[(（].*$/, ""), name = classes.get(key(called("en") ?? "")), ja = called("ja");
      if (!name || facts[name]) continue;
      const pictures = picturesOf(picturesNamed(title.replace(/ \(.*$/, "")), name), games = new Set(pictures.map((p) => p.game));
      if (!games.size) continue;
      facts[name] = { games: ORDER.filter((g) => games.has(g)), battles: [], sprites: [], ...(ja ? { ja } : {}) };
      drawn.set(name, { sprites: pictures });
    }
    if (!body.continue) break;
    from = body.continue;
  }

  // Where the pictures are.
  const files = new Map<string, [string, number, number]>(), titles = [...wanted.keys()];
  for (let i = 0; i < titles.length; i += 50) {
    const { query } = await ask(POKEPEDIA, { titles: titles.slice(i, i + 50).join("|"), prop: "imageinfo", iiprop: "url|size" });
    const asked = new Map((query.normalized as { from: string; to: string }[] | undefined ?? []).map(({ from, to }) => [to, from]));
    for (const { title, imageinfo } of query.pages as { title: string; imageinfo?: { url: string; width: number; height: number }[] }[]) {
      if (imageinfo) files.set(asked.get(title) ?? title, [imageinfo[0].url.split("/images/")[1].split("?")[0], imageinfo[0].width, imageinfo[0].height]);
    }
  }
  for (const [name, game] of Object.entries(ONLY)) {
    const f = facts[name];
    Object.assign(f, { games: [game], battles: f.battles.filter((b) => b.game === game) });
    drawn.get(name)!.sprites = drawn.get(name)!.sprites.filter((s) => s.game === game);
  }
  for (const [name, { art, sprites }] of drawn) {
    if (art && files.has(art)) facts[name].art = files.get(art);
    facts[name].sprites = sprites.flatMap(({ game, kind, file }) => (files.has(file) ? [{ game, kind, file: files.get(file)! }] : [])).filter((s, i, own) => own.findIndex((o) => o.file[0] === s.file[0]) === i).sort((a, b) => ORDER.indexOf(a.game) - ORDER.indexOf(b.game) || SORTS.indexOf(a.kind) - SORTS.indexOf(b.kind));
  }

  const all = Object.values(facts), sum = { games: all.filter((f) => f.games.length).length, art: all.filter((f) => f.art).length, sprites: all.filter((f) => f.sprites.length).length, battles: all.filter((f) => f.battles.length).length, cards: all.filter((f) => f.cards).length };
  console.log(all.length, sum, `${all.flatMap((f) => f.battles).length} battles`);
  console.log("Not understood:", [...missing].sort((a, b) => b[1] - a[1]).slice(0, 60).map(([what, n]) => `${what} ×${n}`).join(", "));
  if (sum.games < 340 || sum.art < 300 || sum.battles < 240) throw new Error("Too little came back; nothing written");
  writeFileSync(lib("trainer-facts.json"), `{\n${Object.entries(facts).map(([name, f]) => `${JSON.stringify(name)}:${JSON.stringify(f)}`).join(",\n")}\n}\n`);
}

main().catch((e) => { console.error(e); process.exit(1); });
