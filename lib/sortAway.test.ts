import assert from "node:assert/strict";
import { test } from "node:test";
import { cardKey } from "./fullArtCards";
import { sortAway } from "./sortAway";

const card = (n: number) => ({ url: `https://assets.tcgdex.net/en/sv/sv01/00${n}/high.webp` }), key = (n: number) => cardKey(card(n).url);
test("every card goes to one place: kept, new, or left over", () => {
  // 1 is in the binder and came twice, 2 is new and came twice, 3 was pulled before.
  const all = [1, 2, 3, 1, 2].map(card);
  assert.deepEqual(sortAway(all, { [key(1)]: true }, { [key(1)]: 2, [key(2)]: 2, [key(3)]: 4 }), ["mine", "set", "box", "box", "box"]);
  assert.deepEqual(sortAway([], {}, {}), []);
});
