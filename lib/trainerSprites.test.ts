import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import type { TrainerEntry } from "./trainerapi";
import { isTrainerSprite, trainerSprite } from "./trainerSprites";

test("fan-made sprites carry their artist", () => {
  assert.equal(trainerSprite("Wikstrom")?.artist, "Gnomowladny");
  assert.equal(trainerSprite("Nobody"), null);
});

test("every sprite in the saved data credits the right artist", () => {
  const trainers = JSON.parse(readFileSync(join(import.meta.dirname, "trainer-data.json"), "utf-8")) as TrainerEntry[];
  for (const t of trainers.filter((t) => isTrainerSprite(t.imageUrl))) {
    assert.deepEqual([t.imageUrl, t.imageCredit], [trainerSprite(t.name)?.url, trainerSprite(t.name)?.artist], t.name);
  }
});
