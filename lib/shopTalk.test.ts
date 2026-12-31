import assert from "node:assert/strict";
import test from "node:test";
import { NATURES } from "./characters";
import { KNOWN, moodOf, naturesOf, talkOf, TYPE_TALK, VOICES } from "./shopTalk";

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
