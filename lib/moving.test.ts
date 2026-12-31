import assert from "node:assert/strict";
import { test } from "node:test";
import data from "./pokemon-data.json";
import { newestModel, pickModels } from "./moving";
import list from "./moving.json";
import { spriteName } from "./sprites";

test("the newest, unless it would take forever and there is another", () => {
  const sets = [{ folder: "x/new", sizes: new Map([["1", 3e6], ["2", 13e6], ["3", 26e6], ["4", 26e6]]) }, { folder: "ix/old", sizes: new Map([["1", 5e5], ["2", 1e6], ["3", 28e6], ["4", 2e6]]) }];
  assert.deepEqual(pickModels(["1", "2", "3", "4", "5"], sets), { "x/new": "1 3", "ix/old": "2 4" });
});
test("nearly everybody has one", () => {
  assert.ok(Object.values(list).flatMap((l) => l.split(" ")).length > 1200);
  assert.match(newestModel("94")!, /generation-ix\/champions\/94\.webp$/);
  assert.equal(newestModel("nobody"), undefined);
});
test("no more than a handful, who are in no newer game, have to do without", () => {
  const without = (data as unknown as Parameters<typeof spriteName>[0][])// Somebody brand new may have to wait for theirs.
    .filter((p) => p.id <= 1025).flatMap((p) => [undefined, ...(p as unknown as { altForms: { slug: string }[] }).altForms].flatMap((f) => (newestModel(spriteName(p, f as Parameters<typeof spriteName>[1])) ? [] : [f?.slug ?? p.name])));
  assert.ok(without.length <= 8, without.join(", "));
});
