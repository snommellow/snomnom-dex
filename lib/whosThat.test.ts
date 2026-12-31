import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { DEX_REGIONS } from "./dexRegions";
import { GAME_DEXES } from "./gameDexes";
import { formatName } from "./pokemonNames";
import { apart, isName, LENGTH, newRound, playersFrom, type Player } from "./whosThat";

const all = JSON.parse(fs.readFileSync(new URL("./pokemon-data.json", import.meta.url), "utf-8")) as Player[];
const names = new Map(all.map((p) => [p.id, formatName(p.name)]));
const nobody = new Set<number>();
function dice(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

test("every region and every game makes a fair round", () => {
  for (const from of ["", ...DEX_REGIONS.map((r) => r.name), ...GAME_DEXES.map((d) => d.code)]) {
    const players = playersFrom(all, from, nobody), ids = new Set(players.map((p) => p.id));
    for (let seed = 1; seed < 6; seed++) {
      const { questions } = newRound(all, players, { from, clue: "shape", way: "pick" }, dice(seed * 977));
      assert.equal(questions.length, Math.min(LENGTH, players.length), from);
      assert.equal(new Set(questions.map((q) => q.id)).size, questions.length, `${from} asks nobody twice`);
      for (const q of questions) {
        assert.ok(ids.has(q.id), from);
        assert.equal(new Set(q.names.map((id) => names.get(id))).size, 4, `${from}: four different names`);
        assert.ok(q.names.includes(q.id));
        if (players.length > 3) assert.ok(q.names.every((id) => ids.has(id)), `${from}: all from there`);
      }
    }
  }
});

test("those caught can be asked, even only one", () => {
  const players = playersFrom(all, "caught", new Set([25]));
  const { questions } = newRound(all, players, { from: "caught", clue: "cry", way: "pick" }, dice(5));
  assert.equal(questions.length, 1);
  assert.equal(questions[0].names.length, 4);
});

test("the next round asks others", () => {
  const players = playersFrom(all, "Kanto", nobody), settings = { from: "Kanto", clue: "shape", way: "pick" } as const;
  const first = newRound(all, players, settings, dice(3)).questions.map((q) => q.id);
  assert.ok(newRound(all, players, settings, dice(3), first).questions.every((q) => !first.includes(q.id)));
});

test("the right name isn't always in the same place", () => {
  const { questions } = newRound(all, all, { from: "", clue: "shape", way: "pick" }, dice(11));
  assert.ok(new Set(questions.map((q) => q.names.indexOf(q.id))).size > 1);
});

test("names are read kindly, but not as someone else's", () => {
  const id = (name: string) => [...names].find(([, n]) => n === name)![0];
  for (const [typed, name] of [["pikachu", "Pikachu"], [" PIKACHU! ", "Pikachu"], ["picachu", "Pikachu"], ["pikahcu", "Pikachu"], ["mr mime", "Mr. Mime"], ["farfetchd", "Farfetch'd"], ["flabebe", "Flabébé"], ["feraligator", "Feraligatr"], ["ho oh", "Ho-Oh"]]) {
    assert.ok([...names.values()].includes(name), name);
    assert.ok(isName(typed, id(name), names), `${typed} for ${name}`);
  }
  assert.ok(isName("nidoran", 29, names) && isName("nidoran", 32, names));
  for (const [typed, name] of [["mewtwo", "Mew"], ["raichu", "Pikachu"], ["plusle", "Minun"], ["", "Mew"], ["mw", "Mew"]]) assert.ok(!isName(typed, id(name), names), `${typed} isn't ${name}`);
  // Everyone's own name is right, and right for nobody else.
  for (const [a, n] of names) { assert.ok(isName(n, a, names), n); }
  for (const [a, n] of names) for (const b of [a - 1, a + 1]) if (names.has(b) && !/Nidoran/.test(n)) assert.ok(!isName(n, b, names), `${n} isn't ${names.get(b)}`);
  assert.equal(apart("ab", "ba"), 1);
});
