import assert from "node:assert/strict";
import { test } from "node:test";
import { placeFor, regionOf, shopPlaces } from "./shopPlace";

const some = (from: number, n: number, name = "X") => Array.from({ length: n }, (_, i) => ({ id: from + i, name }));
test("a set is from the newest region that is more than a guest in it", () => {
  assert.equal(regionOf(some(1, 60)), "Kanto");
  assert.equal(regionOf([...some(1, 60), ...some(906, 30)]), "Paldea");
  assert.equal(regionOf([...some(1, 90), ...some(906, 3)]), "Kanto");
  assert.equal(regionOf([...some(1, 40), ...some(19, 12, "Alolan Raticate")]), "Alola");
  assert.equal(regionOf([...some(1, 50), ...some(3, 4, "Mega Venusaur ex")]), "Kalos");
  assert.equal(regionOf([]), "Kanto");
});
test("it stands where its mascot's type lives", () => {
  const place = (name: string, photo: string) => ({ name, photo, scene: "city" as const });
  const places = shopPlaces([{ place: place("Lake, Kanto", "a/ab/PO01_-_Lake.png"), types: ["water"] }, { place: place("Map, Kanto", "a/ab/Map_LGPE.png"), types: ["water"] }, { place: place("Map, Kanto", "a/ab/Map_LGPE.png"), types: ["water"] }], { Paldea: { fire: ["thumb/0/03/VP01_-_Sud.png/960px-VP01_-_Sud.png"] } });
  assert.equal(placeFor(places, "Kanto", ["water"]), "a/ab/PO01_-_Lake.png");
  assert.equal(placeFor(places, "Kanto", ["fire"]), "a/ab/PO01_-_Lake.png");
  assert.equal(placeFor(places, "Paldea", ["dragon", "fire"]), "0/03/VP01_-_Sud.png");
  assert.equal(placeFor(places, "A region of tomorrow", ["water"]), "a/ab/PO01_-_Lake.png");
});
