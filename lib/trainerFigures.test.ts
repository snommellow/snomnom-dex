import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { homePicture, menuIcon } from "./menuIcons";
import { toStandins } from "./trainerFigures";

const read = (file: string) => JSON.parse(readFileSync(join(import.meta.dirname, file), "utf-8"));

test("the players and every trainer with a sprite can stand in, once each", () => {
  const all = toStandins(read("trainer-data.json"), read("trainer-figures.json"));
  const names = all.map((t) => t.name);
  assert.equal(new Set(names).size, names.length);
  assert.ok(names.length > 450);
  for (const name of ["Red", "Dawn", "Cynthia", "Brock", "Arven", "N"]) assert.ok(names.includes(name), name);
  for (const t of all) if (t.box) assert.ok(t.box[2] > 5 && t.box[3] > 5 && t.box[0] + t.box[2] <= t.box[4] && t.box[1] + t.box[3] <= t.box[5], t.name);
});

test("menu pictures come from the newest game that has one", () => {
  assert.match(menuIcon(25), /scarlet-violet\/icons\/25\.png$/);
  assert.match(menuIcon(10), /diamond-shining-pearl\/icons\/10\.png$/);
  assert.equal(menuIcon(494), homePicture(494));
});
