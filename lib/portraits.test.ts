import assert from "node:assert/strict";
import { test } from "node:test";
import data from "./pokemon-data.json";
import { formIn, matchPortraits, portraitOf } from "./portraits";

test("nearly everybody has a face, and the people who drew it are named", () => {
  const keys = (data as { id: number; altForms: { slug: string }[] }[]).filter((p) => p.id <= 1025).flatMap((p) => [String(p.id), ...p.altForms.map((f) => f.slug)]), without = keys.filter((k) => !portraitOf(k));
  assert.ok(without.length < 40, without.join(", "));
  assert.ok(portraitOf("25")!.by.includes("Chunsoft"));
  assert.match(portraitOf("488", "Angry")!.src, /portrait\/0488\/Angry\.png$/);
  assert.match(portraitOf("888")!.src, /0888\/\d+\/Normal/);
  assert.equal(portraitOf("nobody"), undefined);
});
test("forms are found by name, and one that isn't drawn yet doesn't get another's face", () => {
  const all = Object.fromEntries(["", "Mega_X", "Mega_Y", "Gigantamax", "Alternate", "Pa_U"].map((name, i) => [`000${i}`, { name }]));
  assert.deepEqual([["mega", "y"], ["gmax"], ["pau"], ["alola"]].map((own) => formIn(own, all)), ["0002", "0003", "0005", undefined]);
  const made = matchPortraits([{ id: 1, name: "one", altForms: [{ slug: "one-gmax", artworkUrl: null }] }], { "0001": { name: "One", portrait_files: { Normal: true, Happy: false }, portrait_credit: { primary: "CHUNSOFT", secondary: ["x"] }, subgroups: { "0001": { name: "Gigantamax", portrait_files: {} } } } }, new Map([["x", "Somebody"]]));
  assert.deepEqual(made, { artists: ["CHUNSOFT", "Somebody"].map((a) => (a === "CHUNSOFT" ? "Chunsoft" : a)), faces: { "1": ["0001", 3, [0, 1]] }, missing: ["one-gmax"] });
});
