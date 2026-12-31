import assert from "node:assert/strict";
import { test } from "node:test";
import { formNumber } from "./places";
import { homePicture, iconOf, menuIcon } from "./menuIcons";
import texts from "./form-texts.json";
import data from "./pokemon-data.json";
import type { PokemonSummary } from "./pokeapi";

const dex = data as unknown as PokemonSummary[];

test("a form's small picture is its own, from the games where they have it", () => {
  assert.equal(iconOf(25), menuIcon(25));
  const forms = dex.flatMap((p) => p.altForms.map((f) => ({ p, f }))), own = forms.filter(({ p, f }) => iconOf(p.id, f) !== menuIcon(p.id));
  assert.equal(own.length, forms.length);
  assert.ok(forms.filter(({ p, f }) => /\/icons\//.test(iconOf(p.id, f)) && formNumber(f.artworkUrl, p.id) !== p.id).length > 150);
});

test("a standard book that shows another form has that form's pictures", () => {
  for (const p of dex.filter((d) => formNumber(d.artworkUrl, d.id) > 10_000)) assert.equal(formNumber(p.artworkUrl, p.id), formNumber(homePicture(p.id), 0));
});

test("regional forms have a Pokédex entry, and every Burmy is only Bug type", () => {
  const regional = dex.flatMap((p) => p.altForms).filter((f) => f.displayCategory === "regional");
  assert.ok(regional.filter((f) => (texts as Record<string, string>)[f.slug]).length >= 54);
  for (const f of dex.find((p) => p.id === 412)!.altForms) assert.deepEqual(f.types, ["bug"]);
});
