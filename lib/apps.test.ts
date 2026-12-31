import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { APPS, dayOf, pokemonOfTheDay } from "./apps";

test("everyone gets their day, and nobody twice before that", () => {
  for (const count of [7, 1025, 1030]) {
    const days = Array.from({ length: count }, (_, i) => pokemonOfTheDay(20_000 + i, count));
    assert.equal(new Set(days).size, count);
    assert.ok(days.every((id) => id >= 1 && id <= count));
  }
  assert.equal(dayOf(new Date(2026, 11, 25)) - dayOf(new Date(2026, 11, 24)), 1);
  assert.equal(dayOf(new Date(2026, 11, 24, 23, 59)), dayOf(new Date(2026, 11, 24)));
});

test("every app has a page", () => {
  for (const app of APPS) assert.ok(fs.existsSync(new URL(`../app${app.href}/page.tsx`, import.meta.url)), app.href);
});
