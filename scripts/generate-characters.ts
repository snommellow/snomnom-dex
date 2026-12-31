// What every Pokémon is like, for when they come out and play (lib/characters.ts): read from all its Pokédex texts, with body
// shapes and friendliness from PokeAPI. Run: npm run generate:characters
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Character, gaitOf, NATURES, type Nature, readNatures, readSkills, readTie, sentencesOf } from "../lib/characters";
import type { PokemonSummary } from "../lib/pokeapi";

const lib = join(process.cwd(), "lib"), read = <T>(file: string): T => JSON.parse(readFileSync(join(lib, file), "utf-8"));
const CSV = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/";

async function csv(name: string): Promise<Record<string, string>[]> {
  const res = await fetch(`${CSV}${name}.csv`);
  if (!res.ok) throw new Error(`Error: ${name}: ${res.status}`);
  const [head, ...rows] = (await res.text()).trim().split("\n").map((l) => l.split(","));
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

async function main() {
  const dex = read<PokemonSummary[]>("pokemon-data.json"), entries = read<Record<string, Record<string, string>>>("game-entries.json");
  const [species, shapes] = await Promise.all([csv("pokemon_species"), csv("pokemon_shapes")]);
  const shape = new Map(shapes.map((s) => [s.id, s.identifier])), facts = new Map(species.map((s) => [Number(s.id), s]));
  const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]+/g, "");
  const names = dex.map((p) => ({ id: p.id, word: new RegExp(`(^| )${plain(p.name.replaceAll("-", " "))}(s|es)?( |$)`) }));

  const read1 = dex.map((p) => {
    const said = sentencesOf([...Object.values(entries[p.id] ?? {}), p.flavorText ?? ""]);
    return { p, said, natures: readNatures(said) };
  });
  // Every Pokémon eats and most of them fight: a nature counts for more the fewer have it.
  const usual = Object.fromEntries(NATURES.map((n) => [n, read1.reduce((sum, r) => sum + r.natures.find((x) => x.nature === n)!.score, 0) / read1.length])) as Record<Nature, number>;

  const out: Record<string, Character> = {};
  for (const { p, said, natures } of read1) {
    const fact = facts.get(p.id), stat = (n: string) => p.stats?.find((s) => s.name === n)?.value ?? 70, happy = Number(fact?.base_happiness || 50);
    // Where the texts say little, its numbers do: the quick are lively, the friendly gentle, the sturdy calm.
    const lean: Partial<Record<Nature, number>> = {
      playful: (stat("Speed") > 85 ? 0.35 : 0) + (fact?.is_baby === "1" ? 1.6 : 0), gentle: happy > 70 ? 0.7 : 0, fierce: (stat("Attack") > 105 ? 0.4 : 0) + (happy < 35 ? 0.3 : 0),
      calm: stat("Speed") < 45 ? 0.35 : 0, shy: stat("HP") + stat("Attack") < 85 ? 0.35 : 0, proud: fact?.is_legendary === "1" || fact?.is_mythical === "1" ? 0.8 : 0,
    };
    // Nothing to go by at all.
    const quick = stat("Speed");
    if (!natures.some((n) => n.score) && !Object.values(lean).some(Boolean)) lean[quick >= 65 ? "playful" : quick >= 50 ? "gentle" : "calm"] = 0.2;
    const ranked = natures.map((n) => ({ ...n, score: n.score / usual[n.nature] + (lean[n.nature] ?? 0) * 1.6 })).sort((a, b) => b.score - a.score);
    const kept = ranked.filter((n, i) => i === 0 || (i < 3 && n.score > ranked[0].score * 0.5));
    const ties: Record<"rivals" | "hunts" | "likes", Set<number>> = { rivals: new Set(), hunts: new Set(), likes: new Set() };
    for (const s of said) {
      const tie = readTie(s), words = ` ${plain(s)} `;
      if (tie) for (const o of names) if (dex[o.id - 1].familyId !== p.familyId && o.word.test(words)) ties[tie].add(o.id);
    }
    for (const id of ties.rivals) { ties.hunts.delete(id); ties.likes.delete(id); }
    for (const id of ties.hunts) ties.likes.delete(id);
    const skills = readSkills(said), list = (s: Set<number>) => (s.size ? [...s] : undefined);
    out[p.id] = {
      natures: kept.map((n) => n.nature), gait: gaitOf(shape.get(fact?.shape_id ?? "")), heightM: p.heightM ?? 1, weightKg: p.weightKg ?? 30,
      speed: stat("Speed"), might: p.stats?.reduce((sum, s) => sum + s.value, 0) ?? 400, family: p.familyId, says: kept.find((n) => n.from)?.from ?? said[0] ?? "",
      ...(skills.length ? { skills } : {}), rivals: list(ties.rivals), hunts: list(ties.hunts), likes: list(ties.likes), ...(fact?.is_baby === "1" ? { baby: true as const } : {}),
    };
  }
  writeFileSync(join(lib, "characters.json"), `{\n${Object.entries(out).map(([id, c]) => `"${id}": ${JSON.stringify(c)}`).join(",\n")}\n}\n`);
  const count = (n: Nature) => Object.values(out).filter((c) => c.natures[0] === n).length;
  console.log(`${Object.keys(out).length} characters (${NATURES.map((n) => `${count(n)} ${n}`).join(", ")}), ${Object.values(out).filter((c) => c.rivals).length} with rivals`);
}
main().catch((e) => { console.error(e); process.exit(1); });
