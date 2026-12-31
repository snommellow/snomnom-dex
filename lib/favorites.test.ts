import assert from "node:assert/strict";
import test from "node:test";
import { favorites, readFavorites } from "./favorites";

test("saved favorites are read back, without what doesn't belong", () => {
  assert.deepEqual([...readFavorites('["6","charizard-mega-x",7,null,"<b>","6"]')], ["6", "charizard-mega-x"]);
  for (const bad of [null, "", "no", "{}", "null"]) assert.equal(readFavorites(bad).size, 0);
});

test("a book goes in and out, a form apart from its Pokémon", () => {
  let told = 0;
  Object.assign(globalThis, { addEventListener() {}, removeEventListener() {} });
  const stop = favorites.subscribe(() => { told++; });
  assert.equal(favorites.toggle("6"), true);
  assert.equal(favorites.toggle("charizard-mega-x"), true);
  assert.equal(favorites.toggle("6"), false);
  assert.deepEqual([...favorites.get()], ["charizard-mega-x"]);
  assert.equal(told, 3);
  stop();
});
