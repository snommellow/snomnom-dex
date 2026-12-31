import assert from "node:assert/strict";
import test from "node:test";
import { photosOf, viewsOf } from "./setViews";

const lives = (name: string, photo: string, ...types: string[]) => ({ place: { name, photo, scene: "city" as const }, types });
const photos = photosOf([lives("Sea, Kanto", "a/ab/PO01_-_Sea.png", "water"), lives("Hill, Kanto", "thumb/a/ab/PO02_-_Hill.png/960px-PO02_-_Hill.png", "fire"), lives("Map, Kanto", "a/ab/Map_LGPE.png", "fire")], {});
const kanto = { cards: [{ id: 1, name: "X" }] };
test("a set shows where its Pokémon live, and the one next to it somewhere else", () => {
  assert.deepEqual(viewsOf([{ ...kanto, types: ["fire"] }, { ...kanto, types: ["fire"] }, { ...kanto, types: ["fire"] }], photos), ["a/ab/PO02_-_Hill.png", "a/ab/PO01_-_Sea.png", "a/ab/PO02_-_Hill.png"]);
});
test("a region nobody has a picture of yet gets one all the same", () => {
  assert.equal(viewsOf([{ cards: [{ id: 99999, name: "Y" }], types: ["water"] }], photos)[0], "a/ab/PO01_-_Sea.png");
});
