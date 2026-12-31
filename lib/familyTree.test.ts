import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { familyTree } from "./familyTree";
import type { PokemonSummary } from "./pokeapi";

const all = JSON.parse(readFileSync(join(import.meta.dirname, "pokemon-data.json"), "utf-8")) as PokemonSummary[];
const of = (p: PokemonSummary) => familyTree(p.evolutionSteps ?? [], (p.evolutionSteps?.length ?? 0) > 1 ? all.filter((x) => x.familyId === p.familyId) : [p]);
// "Vulpix > Ninetales (Use Fire Stone)"; forms with a ~.
const links = (name: string) => {
  const tree = of(all.find((x) => x.name === name)!);
  return tree.map((r) => {
    const from = tree.find((x) => x.key === r.from);
    return (from ? `${from.name} ${r.link === "form" ? "~" : ">"} ` : "") + r.name + (r.how ? ` (${r.how})` : "");
  });
};

test("forms hang on whoever takes them", () => {
  assert.deepEqual(links("charmander"), [
    "Charmander", "Charmander > Charmeleon (Level 16)", "Charmeleon > Charizard (Level 36)",
    "Charizard ~ Mega Charizard X", "Charizard ~ Mega Charizard Y", "Charizard ~ Gigantamax Charizard",
  ]);
  assert.equal(links("rotom").filter((l) => l.startsWith("Rotom ~ ")).length, 5);
});

test("a regional form has its own branch", () => {
  const vulpix = links("vulpix");
  for (const l of ["Vulpix", "Vulpix > Ninetales (Use Fire Stone)", "Alolan Vulpix", "Alolan Vulpix > Alolan Ninetales (Use Ice Stone)"]) assert.ok(vulpix.includes(l), l);
  assert.ok(links("raichu").includes("Pikachu > Alolan Raichu (Use Thunder Stone)"));
  assert.ok(links("goodra").includes("Goomy > Hisuian Sliggoo (Level 40)"));
  const meowth = links("meowth");
  for (const l of ["Meowth > Persian (Level 28)", "Alolan Meowth > Alolan Persian (Level up with high friendship)", "Galarian Meowth > Perrserker (Level 28)"]) assert.ok(meowth.includes(l), l);
});

test("a form of a form hangs on that form", () => {
  const tox = of(all.find((x) => x.name === "toxel")!);
  assert.equal(tox.find((r) => r.key === "toxtricity-low-key-gmax")!.from, "toxtricity-low-key");
  assert.equal(of(all.find((x) => x.name === "darumaka")!).find((r) => r.key === "darmanitan-galar-zen")!.from, "darmanitan-galar-standard");
});

test("everybody is in their tree once, and hangs on somebody who is there", () => {
  for (const p of all) {
    const tree = of(p), keys = tree.map((r) => r.key);
    assert.equal(new Set(keys).size, keys.length);
    for (const key of [String(p.id), ...p.altForms.map((f) => f.slug)]) assert.ok(keys.includes(key), `${p.name}: ${key}`);
    for (const r of tree) assert.ok(r.from === null || (r.from !== r.key && keys.includes(r.from)), `${p.name}: ${r.key} <- ${r.from}`);
    const depth = (r: (typeof tree)[number]): number => (r.from === null ? 1 : 1 + depth(tree.find((x) => x.key === r.from)!));
    assert.ok(Math.max(...tree.map(depth)) <= 4, p.name);
  }
});
