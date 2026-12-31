import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { GAMES } from "./games";
import { lookOfGame } from "./shopGame";

test("every game has menus to look like, and one that comes later has the newest", () => {
  const styles = readFileSync("components/GameLook.module.css", "utf-8");
  for (const { code } of GAMES) assert.ok(styles.includes(`[data-look="${lookOfGame(code)["data-look"]}"]`), code);
  assert.deepEqual(lookOfGame("GS"), { "data-look": "GS", "data-dots": "gbc" });
  assert.deepEqual(lookOfGame("ORAS"), { "data-look": "XY" });
  assert.deepEqual(lookOfGame("SV"), { "data-look": "SV" });
  assert.deepEqual(lookOfGame("Wind"), { "data-look": "ZA" });
});
