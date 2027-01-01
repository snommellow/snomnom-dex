import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { CLIP_GAMES, clipUrl, type MoveClips } from "./moveClips";
import { gamesOf, learnBook, learnersOf, moveRows } from "./moveDex";

const read = (file: string) => JSON.parse(fs.readFileSync(`lib/${file}`, "utf-8")), facts = read("game-facts.json"), clips = read("move-clips.json") as MoveClips, texts = read("move-texts.json");
const who = learnersOf(read("pokemon-data.json")), learn = learnBook(facts, who), of = (move: string) => gamesOf(move, facts, texts[move], clips[move], learn.get(move));

test("a move has its clip, numbers, words and learners of each game", () => {
  const games = of("thunderbolt"), yellow = games.find((g) => g.name === "Yellow")!;
  assert.equal(games[0].code, "SV");
  assert.equal(yellow.info?.[2], 95);
  assert.equal(yellow.machine, "TM24");
  assert.equal(games[0].info?.[2], 90);
  assert.ok(yellow.learn.tm?.includes(25) && !yellow.learn.tm.includes(470));
  assert.match(clipUrl(yellow.clip!), /^https:\/\/www\.pokepedia\.fr\/images\/.+\.gif$/);
});
test("nearly every move has a clip, and every clip is of a game we know", () => {
  const rows = moveRows(facts), codes = new Set(CLIP_GAMES.map((g) => g.code));
  assert.ok(rows.filter(([name]) => clips[name]).length > rows.length * .98);
  for (const own of Object.values(clips)) for (const code of Object.keys(own)) assert.ok(codes.has(code), code);
});
test("a move without a clip still says who learns it", () => {
  const games = gamesOf("thunderbolt", facts, texts.thunderbolt, undefined, learn.get("thunderbolt"));
  assert.ok(games.length > 10 && games.every((g) => !g.clip));
});
test("the side games go by the game they belong with", () => {
  const xd = of("earthquake").find((g) => g.code === "XD")!, emerald = of("earthquake").find((g) => g.code === "RS")!;
  assert.deepEqual(xd.learn, emerald.learn);
});
test("everybody who learns a move has a name and a book", () => {
  for (const ways of Object.values(learn.get("protect")!)) for (const them of Object.values(ways)) for (const one of them) assert.ok(who[typeof one === "number" ? one : one[0]].name);
});
