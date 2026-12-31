import assert from "node:assert/strict";
import test from "node:test";
import { soundOf } from "./pressSounds";

test("every kind of thing one presses has its own sound", () => {
  assert.equal(soundOf({ tag: "button", role: "switch", checked: "false" }), "on");
  assert.equal(soundOf({ tag: "button", role: "switch", checked: "true" }), "off");
  assert.equal(soundOf({ tag: "a", href: "/binder" }), "app");
  assert.equal(soundOf({ tag: "a", href: "/" }), "back");
  assert.equal(soundOf({ tag: "a", href: "https://example.com" }), "tap");
  assert.equal(soundOf({ tag: "button", expanded: "false" }), "menu");
  assert.equal(soundOf({ tag: "button", pressed: "false" }), "pick");
  assert.equal(soundOf({ tag: "button" }), "tap");
  assert.equal(soundOf({ tag: "button", disabled: true }), null);
});
