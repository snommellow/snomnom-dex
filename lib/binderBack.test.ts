import assert from "node:assert/strict";
import test from "node:test";
import { backOf, cardBack, isBack, placeBack, placesByRegion } from "./binderBack";
import { readBinders } from "./binders";

test("what is behind the cards is found again", () => {
  assert.deepEqual(backOf(cardBack("sv1-2")), { card: "sv1-2" });
  assert.deepEqual(backOf(placeBack("a/ab/X.png")), { place: "a/ab/X.png" });
  assert.equal(backOf(), null);
});
test("only a picture of a place is one", () => {
  assert.ok(isBack(placeBack("a/ab/For%C3%AAt_-_EP001.png")));
  for (const bad of ["place:https://x.y/z.png", "place:../../x.png", "place:a", "x", "card:"]) assert.ok(!isBack(bad), bad);
  const kept = readBinders(JSON.stringify([{ id: "a", name: "A", color: "#c9322f", back: "card:a", cards: [] }, { id: "b", name: "B", color: "#c9322f", back: "nonsense", cards: [] }]));
  assert.deepEqual(kept.map((b) => b.back), ["card:a", undefined]);
});
test("a picture is offered once", () => {
  assert.deepEqual(placesByRegion({ Kanto: { "*": "a", grass: "a", water: "b" }, Johto: { "*": "b" }, Hoenn: { "*": "c" } }), [["Kanto", ["a", "b"]], ["Hoenn", ["c"]]]);
});
