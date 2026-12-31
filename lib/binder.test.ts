import assert from "node:assert/strict";
import test from "node:test";
import { binder, inOrder, pagesOf, readBinder, type OwnedCard } from "./binder";

const card = (n: number, more: Partial<OwnedCard> = {}): OwnedCard => ({ url: `https://images.pokemontcg.io/sv8/${n}.png`, name: `Card ${n}`, set: "Surging Sparks", id: n, ...more });

test("what was saved comes back, and nothing else gets in", () => {
  const good = [card(3, { form: "x-mega" }), { url: "https://images.pokemontcg.io/sv8/9.png", name: "Misty", set: "", who: "Misty" }];
  assert.deepEqual(Object.values(readBinder(JSON.stringify(good))), good);
  assert.deepEqual(Object.values(readBinder(JSON.stringify([null, 4, { url: "javascript:alert(1)", name: "a", set: "" }, { ...card(2), id: "2" }]))), [{ url: card(2).url, name: "Card 2", set: "Surging Sparks" }]);
  for (const bad of [null, "", "{", "{}", "7"]) assert.deepEqual(readBinder(bad), {});
});

test("orders: by number with trainers last, by set, and newest first", () => {
  const all = readBinder(JSON.stringify([card(25), { url: "https://images.pokemontcg.io/sv8/200.png", name: "Brock", set: "Base", who: "Brock" }, card(4), card(151, { set: "" })]));
  const names = (o: Parameters<typeof inOrder>[1]) => inOrder(all, o).map((c) => c.name);
  assert.deepEqual(names("dex"), ["Card 4", "Card 25", "Card 151", "Brock"]);
  assert.deepEqual(names("set"), ["Brock", "Card 4", "Card 25", "Card 151"]);
  assert.deepEqual(names("newest"), ["Card 151", "Card 4", "Brock", "Card 25"]);
});

test("nine to a page, two pages at a time", () => {
  for (const [cards, pages] of [[0, 2], [9, 2], [18, 2], [19, 4], [40, 6]]) {
    const all = pagesOf(Array.from({ length: cards }, (_, i) => card(i + 1)));
    assert.equal(all.length, pages);
    assert.ok(all.every((p) => p.length === 9));
    assert.equal(all.flat().filter(Boolean).length, cards);
  }
});

test("a card goes in once, whichever picture of it was marked, and out again", () => {
  binder.set({});
  assert.equal(binder.toggle(card(1)), true);
  assert.equal(binder.toggle({ ...card(1), url: "https://images.pokemontcg.io/sv8/1_hires.png" }), false);
  assert.deepEqual(binder.get(), {});
});
