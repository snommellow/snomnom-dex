import assert from "node:assert/strict";
import test from "node:test";
import { laidOut, moved, pocketsOf, readArranged } from "./arranged";

const card = (name: string) => ({ url: `https://a.b/${name}`, name, set: "S" }), inside = { a: card("a"), b: card("b"), c: card("c") };
const names = (list: ({ name: string } | null)[]) => list.map((c) => c?.name ?? null);
test("cards stay where they were put, and new ones come after the last", () => {
  assert.deepEqual(names(laidOut(inside)), ["a", "b", "c"]);
  assert.deepEqual(names(laidOut(inside, ["b", null, "a"])), ["b", null, "a", "c"]);
  assert.deepEqual(names(laidOut({ a: inside.a }, ["a", "gone", null])), ["a"]);
});
test("one that comes back finds its pocket", () => {
  const was = ["c", null, "b", "a"];
  assert.deepEqual(names(laidOut({ b: inside.b, a: inside.a }, was)), [null, null, "b", "a"]);
  assert.deepEqual(names(laidOut(inside, was)), was);
});
test("into an empty pocket, or changing places", () => {
  assert.deepEqual(moved(["a", "b"], 0, 4), [null, "b", null, null, "a"]);
  assert.deepEqual(moved(["a", "b"], 0, 1), ["b", "a"]);
  assert.deepEqual(moved(["a", null, "b"], 2, 1), ["a", "b"]);
});
test("nothing strange comes out of what was saved", () => {
  assert.deepEqual(readArranged('{"all":["a","a",5,null],"x":3}'), { all: ["a", null, null, null] });
  assert.deepEqual(readArranged("nonsense"), {});
});
test("moving one doesn't take the place of one that is out", () => {
  const without = { a: inside.a, b: inside.b };
  assert.deepEqual(pocketsOf(without, ["a", "c", "b"]), ["a", "c", "b"]);
  assert.deepEqual(moved(pocketsOf(without, ["a", "c", "b"]), 0, 2), ["b", "c", "a"]);
});
