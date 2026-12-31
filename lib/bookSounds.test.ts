import assert from "node:assert/strict";
import { test } from "node:test";
import { SOUNDS, thump } from "./bookSounds";

test("book sounds are short, quiet and never silent", () => {
  for (const [name, { brushes, knocks }] of Object.entries(SOUNDS)) {
    const parts = [...brushes, ...knocks];
    assert.ok(parts.length > 0, name);
    for (const p of parts) {
      assert.ok(p.at + p.length <= (name === "flute" ? 1.7 : 0.7), `${name} is over in time for the next one`);
      assert.ok(p.volume > 0 && p.volume <= 0.35, `${name} stays under the cry`);
    }
    for (const b of brushes) assert.ok(b.swell > 0 && b.swell < 1, name);
  }
});

test("a book that falls thumps: low, short, and softer than one that is shut", () => {
  for (const what of ["book", "soft"] as const) for (const size of [0, 0.5, 1]) for (const hard of [0, 0.5, 1]) {
    const { brushes, knocks: [knock] } = thump(what, { size, hard });
    assert.ok(knock.from <= 215 && knock.length < 0.2 && knock.volume < SOUNDS.shut.knocks[0].volume);
    assert.ok(brushes.every((b) => b.from < 900 && b.volume < knock.volume));
  }
  assert.ok(thump("book", { size: 1, hard: 0.5 }).knocks[0].from < thump("book", { size: 0, hard: 0.5 }).knocks[0].from);
});
