// Regions and games nobody has added by hand yet, worked out from PokeAPI's tables: scripts/generate-series.ts keeps
// what these rules find in lib/new-series.json, and dexRegions, games, gameDexes, regionMaps and lands add it to
// their own lists. Once something there gets an entry by hand, that one counts.
export type Row = Record<string, string>;
export type Tables = Record<"generations" | "version_groups" | "versions" | "version_names" | "version_group_regions" | "region_names" | "pokedexes" | "pokedex_version_groups" | "pokedex_prose" | "pokemon_dex_numbers" | "pokemon_species" | "pokemon_types" | "types" | "pokemon_stats" | "pokemon" | "pokemon_forms" | "pokemon_form_names", Row[]>;

export interface NewRegion { name: string; french: string; from: number; to: number; color: string; hosts: [number, number, number]; view: number; map?: { url: string; w: number; h: number } }
export interface NewPart { list: string; name: string; map: string; view: number; hosts: number[] }
export interface NewGame { code: string; gen: number; name: string; title: string; french: string; groups: string[]; versions: string[]; regions: string[]; face: number; color: string; second: string; parts: NewPart[] }
/** How a form from a region is called: "Alolan", and in French "d'Alola". */
export type Lands = Record<string, [adjective: string, french: string]>;
export interface NewSeries {
  lands: Lands;
  /** The last number of the newest region that was added by hand. */
  last: number;
  regions: NewRegion[];
  games: NewGame[];
  // What came to a game that is known: the rest of its story.
  more: Record<string, { groups: string[]; parts: NewPart[] }>;
}
export interface Known { regions: { name: string; from: number; to: number }[]; games: { code: string; gen: number; groups: string[] }[]; side: string[] }

const EN = "9", FR = "5";
// Deep enough for white letters, and each unlike the last.
const DEEP = ["#1b6f73", "#8c3f5a", "#4d6b1f", "#7a4a1c", "#34508a", "#7b2f74", "#256b45", "#94501a"], BRIGHT = ["#ffd06b", "#7fd3e0", "#f3a5c0", "#a9d66b", "#f29a6a", "#c3b0f5", "#8fe0b4", "#f4e07c"];
const proper = (s: string) => s.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");

export function newSeries(t: Tables, known: Known): NewSeries {
  const map = (rows: Row[], key: string, value: string) => new Map(rows.map((r) => [r[key], r[value]]));
  const english = (rows: Row[]) => rows.filter((r) => r.local_language_id === EN);
  const regionName = map(english(t.region_names), "region_id", "name"), versionName = map(english(t.version_names), "version_id", "name"), french = (rows: Row[]) => rows.filter((r) => r.local_language_id === FR), regionFrench = new Map(french(t.region_names).map((r) => [regionName.get(r.region_id)!, r.name])), versionFrench = map(french(t.version_names), "version_id", "name"), dexName = map(english(t.pokedex_prose), "pokedex_id", "name");
  const regionsOfGroup = (id: string) => t.version_group_regions.filter((r) => r.version_group_id === id).map((r) => regionName.get(r.region_id)!).filter(Boolean);
  const dexesOf = (id: string) => t.pokedex_version_groups.filter((r) => r.version_group_id === id).map((r) => r.pokedex_id);
  const typeName = map(t.types, "id", "identifier"), typesOf = (id: number) => t.pokemon_types.filter((r) => r.pokemon_id === String(id)).map((r) => typeName.get(r.type_id)!);

  const lands: Lands = {};
  const formOf = (language: string) => map(t.pokemon_form_names.filter((r) => r.local_language_id === language), "pokemon_form_id", "form_name"), en = formOf(EN), fr = formOf(FR);
  const slugs = new Set([...regionName.values()].map((n) => n.toLowerCase()));
  for (const f of t.pokemon_forms) {
    const adjective = slugs.has(f.form_identifier) && en.get(f.id)?.match(/^(\S+) Form$/)?.[1];
    if (adjective) lands[f.form_identifier] ??= [adjective, (fr.get(f.id)?.match(/^Forme (d['’].+|de .+)$/)?.[1] ?? `de ${proper(f.form_identifier)}`).replace("’", "'")];
  }

  // Species by species: a region starts with the first Pokémon that came out in a game set there. One that turned up in a game
  // set somewhere older, like Meltan, belongs with those around it.
  const last = Math.max(...known.regions.map((r) => r.to)), used = new Set(known.regions.map((r) => r.name));
  const debut = new Map(t.pokemon_forms.filter((f) => f.is_default === "1" && f.form_order === "1").map((f) => [f.pokemon_id, f.introduced_in_version_group_id]));
  const found: { name: string; from: number; to: number }[] = [];
  let end = last;
  for (const id of t.pokemon_species.map((s) => Number(s.id)).filter((id) => id > last).sort((a, b) => a - b)) {
    const name = regionsOfGroup(debut.get(String(id)) ?? "").find((r) => !used.has(r));
    if (name) { used.add(name); found.push({ name, from: id, to: id }); } else if (found.length) found[found.length - 1].to = id; else end = id;
  }
  // The first partners are always grass, fire and water, three apart.
  const hostsIn = (from: number, to: number): [number, number, number] => {
    for (let id = from; id + 6 <= to; id++) if (typesOf(id).includes("grass") && typesOf(id + 3).includes("fire") && typesOf(id + 6).includes("water")) return [id, id + 3, id + 6];
    return [from, Math.min(from + 1, to), Math.min(from + 2, to)];
  };
  const regions = found.map((r, i): NewRegion => ({ ...r, french: regionFrench.get(r.name) ?? r.name, color: DEEP[i % DEEP.length], hosts: hostsIn(r.from, r.to), view: 45 }));

  const groups = [...t.version_groups].sort((a, b) => Number(a.order) - Number(b.order)), group = map(t.version_groups, "identifier", "id");
  const owner = new Map<string, { code: string; gen: number }>();
  const own = (dexes: string[], game: { code: string; gen: number }) => dexes.forEach((d) => { if (!owner.has(`${game.gen} ${d}`)) owner.set(`${game.gen} ${d}`, game); });
  for (const g of known.games) for (const name of g.groups) own(dexesOf(group.get(name) ?? ""), g);
  const seen = new Set([...known.side, ...known.games.flatMap((g) => g.groups)]), listOf = map(t.pokedexes, "id", "identifier"), dexRegion = map(t.pokedexes, "id", "region_id");
  const numbers = new Map<string, number[]>();
  for (const r of t.pokemon_dex_numbers) numbers.set(r.pokedex_id, [...(numbers.get(r.pokedex_id) ?? []), Number(r.species_id)]);
  const total = (id: number) => t.pokemon_stats.filter((s) => s.pokemon_id === String(id)).reduce((n, s) => n + Number(s.base_stat), 0);
  const legend = new Set(t.pokemon_species.filter((s) => s.is_legendary === "1").map((s) => Number(s.id)));
  const partOf = (d: string, at: string): NewPart => {
    const ids = numbers.get(d)!, home = regionName.get(dexRegion.get(d) ?? "") ?? at, start = regions.find((r) => r.name === home), strongest = [...ids].filter((id) => legend.has(id)).sort((a, b) => b - a).slice(0, 3);
    const name = (dexName.get(d) ?? proper(listOf.get(d)!)).replaceAll("’", "'").replace(/^(?:Original|Updated|Extended|New) /, "");
    return { list: listOf.get(d)!, name, map: home, view: 45, hosts: strongest.length === 3 ? strongest : start ? start.hosts : ids.slice(0, 3) };
  };
  const filled = (dexes: string[]) => dexes.filter((d) => numbers.get(d)?.length);

  const games: NewGame[] = [], more: NewSeries["more"] = {};
  for (const g of groups) {
    if (seen.has(g.identifier)) continue;
    const dexes = dexesOf(g.id), first = regionName.get(dexRegion.get(dexes[0]) ?? "");
    // Where its own Pokédex is from comes first: Johto, then the Kanto it also has.
    const places = regionsOfGroup(g.id).sort((a, b) => Number(b === first) - Number(a === first)), gen = Number(g.generation_id);
    // The spin-offs aren't set anywhere.
    if (!places.length) continue;
    // More of a game that is out already shares all of its Pokédexes.
    const of = dexes.length ? dexes.map((d) => owner.get(`${gen} ${d}`)) : [], same = of.length && of.every((o) => o && o.code === of[0]!.code) ? of[0]! : null;
    if (same) {
      const its = games.find((x) => x.code === same.code);
      if (its) its.groups.push(g.identifier);
      else {
        const its = more[same.code] ??= { groups: [], parts: [] };
        its.groups.push(g.identifier);
        its.parts.push(...filled(dexes).map((d) => partOf(d, places[0])));
      }
      continue;
    }
    const versions = t.versions.filter((v) => v.version_group_id === g.id), names = versions.map((v) => (versionName.get(v.id) ?? proper(v.identifier)).replaceAll("’", "'"));
    // "Sword" and "Shield" are SwSh by hand; here it is S and S, with a number when somebody has that.
    const short = names.map((n) => n.split(/[\s:-]+/).map((w) => w[0]).join("")).join("").toUpperCase(), taken = (c: string) => [...known.games, ...games].some((x) => x.code === c) || ["GO", "CHAMP", "SLEEP"].includes(c);
    let code = short;
    for (let n = 2; taken(code); n++) code = `${short}${n}`;
    const parts = filled(dexes).map((d) => partOf(d, places[0])), all = new Set(parts.flatMap((p) => numbers.get(t.pokedexes.find((d) => d.identifier === p.list)!.id)!));
    // The one on the box is the strongest legendary that is new; with nobody new, the strongest there is.
    const debuts = [...all].filter((id) => debut.get(String(id)) === g.id), stars = (list: number[]) => [...list].filter((id) => legend.has(id)).sort((a, b) => total(b) - total(a) || a - b);
    const face = [...stars(debuts), ...stars([...all]), ...(parts[0]?.hosts ?? []), regions.find((r) => r.name === places[0])?.hosts[0] ?? 25][0], i = games.length;
    const game: NewGame = { code, gen, name: names.join(" & "), title: names.join(" and "), french: `Pokémon ${versions.map((v, n) => versionFrench.get(v.id) ?? names[n]).join(" et ")}`, groups: [g.identifier], versions: versions.map((v) => v.identifier), regions: places, face, color: DEEP[i % DEEP.length], second: BRIGHT[i % BRIGHT.length], parts };
    games.push(game);
    own(dexes, game);
  }
  return { lands, last: end, regions, games, more };
}
