import assert from "node:assert/strict";
import { test } from "node:test";

test("Adventure and Creative each have a save of their own, and the old one is Creative's", async () => {
  const store = new Map<string, string>([["snomnom-binder", JSON.stringify([{ url: "https://x.y/a.png", name: "A", set: "S" }])]]);
  Object.assign(globalThis, { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) } });
  const { account } = await import("./account"), { binder } = await import("./binder"), names = () => Object.values(binder.get()).map((c) => c.name);
  assert.equal(account.adventure(), false);
  assert.deepEqual(names(), ["A"]);
  account.set(true);
  assert.deepEqual(names(), []);
  binder.toggle({ url: "https://x.y/b.png", name: "B", set: "S" });
  assert.deepEqual(names(), ["B"]);
  account.set(false);
  assert.deepEqual(names(), ["A"]);
  account.set(true);
  assert.deepEqual(names(), ["B"]);
  assert.equal(JSON.parse(store.get("snomnom-binder")!).length, 1);
});
