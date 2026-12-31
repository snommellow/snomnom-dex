import assert from "node:assert/strict";
import { test } from "node:test";
import { lineFor } from "./characterLines";
import { type Character, gaitOf, NATURES, readNatures, readSkills, readTie, tasteOf } from "./characters";
import data from "./characters.json";
import dex from "./pokemon-data.json";

const is = data as unknown as Record<string, Character>;

test("every Pokémon has a character", () => {
  // Somebody brand new gets theirs with the next refresh.
  assert.ok(dex.filter(({ id }) => !is[id]).every(({ id }) => id > 1025));
  for (const { id, name } of dex) {
    if (!is[id]) continue;
    assert.ok(is[id].natures.length && is[id].natures.every((n) => NATURES.includes(n)), name);
    assert.ok(is[id].says.length > 10 && is[id].heightM > 0, name);
    assert.ok(lineFor(name, is[id].natures[0], 0, false).startsWith(name));
  }
});
test("those everybody knows are themselves", () => {
  assert.equal(is[143].natures[0], "sleepy");
  assert.equal(is[393].natures[0], "proud");
  assert.equal(is[130].natures[0], "fierce");
  assert.equal(is[94].natures[0], "naughty");
  assert.equal(is[280].natures[0], "shy");
});
test("a text is about itself, not about its prey", () => {
  const top = (s: string) => readNatures([s]).filter((n) => n.score).map((n) => n.nature);
  assert.deepEqual(top("It sleeps all day."), ["sleepy"]);
  assert.ok(!top("Its powder puts prey to sleep.").includes("sleepy"));
  assert.deepEqual(readSkills(["It digs tunnels."]), ["dig"]);
  assert.equal(readTie("It has feuded with Seviper for generations."), "rivals");
  assert.equal(readTie("It preys on Rattata."), "hunts");
  assert.equal(readTie("It is called the other Pikachu."), null);
  assert.equal(gaitOf("squiggle"), "slither");
  assert.equal(tasteOf("hungry", "chesto"), "loves");
  assert.equal(tasteOf("shy", "cheri"), "leaves");
});
