import assert from "node:assert/strict";
import test from "node:test";
import { NATURES, type Character } from "./characters";
import characters from "./characters.json";
import { CLEARED, HANDOVER, KNOWN_MORE, MORE, PAIRS, TWO_JOBS, TILL, TILL_ALL, TILL_MORE, type Till } from "./shopLines";
import { KNOWN, moodOf, naturesOf, handover, talkOf, tillLine, TYPE_TALK, VOICES } from "./shopTalk";

const facts = { best: "Umbreon ex", price: "$900", odds: "1,200", special: 5, average: "$3" };
test("everyone has something to say, and nothing is left open", () => {
  for (const mood of NATURES) for (const f of [facts, { best: "Mew" }]) {
    const t = talkOf({ id: 99999, type: "dark", mood, facts: f });
    for (const line of [t.hello, t.bye, ...t.tips, t.taken(1, false), t.taken(3, false), t.taken(20, false), t.taken(30, true)]) assert.ok(line.length > 2 && line.length < 96 && !/[{}]|undefined/.test(line), line);
  }
  assert.equal(Object.keys(TYPE_TALK).length, 18);
});
test("they don't talk alike", () => { const all = Object.values(VOICES).flatMap((v) => Object.values(v).flat()); assert.equal(new Set(all).size, all.length); const own = Object.values(KNOWN).map((k) => k.says); assert.equal(new Set(own).size, own.length); });
test("the famous are as everyone knows them, others as the Pokédex has them", () => { assert.equal(naturesOf(94, ["shy"])[0], "naughty"); assert.deepEqual(naturesOf(99999, ["hungry"]), ["hungry"]); assert.deepEqual(naturesOf(99999), ["gentle"]); assert.equal(moodOf(["calm", "shy"], () => .1), "calm"); });
test("whose own card is the best one says so", () => { const say = (name: string) => talkOf({ id: 99999, name, mood: "proud", facts }).tips.join(" "); assert.match(say("Umbreon"), /best card is me/); assert.doesNotMatch(say("Eevee"), /best card is me/); });
test("every Pokémon there is has plenty to say, of its own and of the packs", () => {
  const set = { id: "neo1", name: "Neo Genesis", year: "2000", count: 111 }, all = new Map<string, string>();
  for (const [id, self] of Object.entries(characters as unknown as Record<string, Character>)) for (const mood of naturesOf(+id, self.natures)) {
    const t = talkOf({ id: +id, mood, self, facts: { ...facts, set } }), lines = [t.hello, t.bye, t.back, ...t.tips, t.taken(1, false, "Lugia"), ...[1, 2, 3, 12, 20].map((n) => t.taken(n, false)), t.taken(30, true)];
    for (const line of lines) assert.ok(line.length <= 96 && !/[{}]|undefined|NaN/.test(line), `${id}: ${line}`);
    assert.ok(t.tips.length >= 9 && new Set(t.tips).size === t.tips.length, `${id} says ${t.tips.length}`);
    all.set(id, t.tips.join());
  }
  assert.ok(new Set(all.values()).size > 1000);
});
test("nobody says what another does", () => { const own = [...Object.values(KNOWN).map((k) => k.says), ...Object.values(KNOWN_MORE).flat(), ...Object.values(MORE).flatMap((m) => Object.values(m).flat()), ...Object.values(VOICES).flatMap((v) => Object.values(v).flat()), ...[...Object.values(TILL), ...Object.values(TILL_MORE), TILL_ALL].flatMap((v) => Object.values(v).flat())]; assert.equal(new Set(own).size, own.length); });
test("at the till everyone has a line for all that happens, and none is left open", () => {
  for (const mood of NATURES) for (const of of Object.keys(TILL[mood]) as (keyof Till)[]) {
    const say = (known: object) => Array.from({ length: 20 }, (_, n) => tillLine(mood, of, n, known, ["I am me."]));
    for (const line of [...say({ x: "$5" }), ...say({ set: "Scarlet & Violet Black Star Promos", n: "99", sum: "₽1,250,000", who: "Mega Charizard X ex", x: "₽1,250,000" })]) assert.ok(line.length > 2 && line.length <= 96 && !/[{}]|undefined/.test(line), line);
    if (of !== "short" && of !== "out" && of !== "stuck") assert.ok(new Set(say({ set: "Base Set", n: "3", sum: "$9", who: "Mew" })).size >= 3, `${mood} ${of}`);
  }
});
test("whoever hands over the till has something to say, in every nature", () => {
  const long = { me: "Mega Charizard X", next: "Alolan Exeggutor", was: "Galarian Obstagoon", set: "Scarlet & Violet Black Star Promos" }, seen = [...Object.values(HANDOVER).flatMap((v) => Object.values(v).flat() as string[]), ...TWO_JOBS, ...Object.values(PAIRS).flat(), ...Object.values(CLEARED).flat()];
  assert.ok(seen.every((s) => s.length <= 96));
  assert.equal(new Set(seen).size, seen.length);
  for (const mood of NATURES) for (const of of ["go", "come", "stay"] as const) for (let n = 0; n < 6; n++) for (const ids of [undefined, [6, 9], [6, 6], [1, 2]] as ([number, number] | undefined)[]) { const line = handover(of, mood, n, long, ids); assert.ok(line.length > 2 && line.length <= 96 && !/[{}]|undefined/.test(line), `${mood} ${of}: ${line}`); }
});
