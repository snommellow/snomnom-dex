import assert from "node:assert/strict";
import { test } from "node:test";
import { PHONE_SOUND_SCRIPT } from "./phoneSound";

const run = (navigator: object) => new Function("navigator", PHONE_SOUND_SCRIPT)(navigator);

test("the site's sounds are mixed with the music of the phone", () => {
  const phone = { audioSession: { type: "auto" } };
  run(phone);
  assert.equal(phone.audioSession.type, "ambient");
});
test("a browser that doesn't know it, or won't have it, goes on as before", () => {
  run({});
  run({ audioSession: Object.freeze({ type: "auto" }) });
  run({ get audioSession() { throw new Error("no"); } });
});
