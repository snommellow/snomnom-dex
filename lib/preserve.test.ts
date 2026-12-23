import assert from "node:assert/strict";
import { test } from "node:test";
import type { AltForm, PokemonSummary } from "./pokeapi";
import { cardIdFromUrl, restoreDetails, restoreMissingPokemon, shouldKeepOldCard, shouldKeepOldTrainerArt } from "./preserve";
import { isRejectedCard } from "./tcgapi";
import type { TrainerEntry } from "./trainerapi";

const full = (url: string, rank?: number) => ({ url, fullBleed: true, rank });
const crop = (url: string) => ({ url, fullBleed: false });
const none = { url: null, fullBleed: false };
const failed = { lookupsFailed: true };
const clean = { lookupsFailed: false };

test("a card is never replaced by nothing", () => {
  assert.equal(shouldKeepOldCard(none, full("a", 0), clean), true);
  assert.equal(shouldKeepOldCard(none, crop("a"), clean), true);
});

test("a failed lookup can't downgrade a card", () => {
  assert.equal(shouldKeepOldCard(crop("b"), full("a", 6), failed), true);
  assert.equal(shouldKeepOldCard(full("b", 6), full("a", 0), failed), true);
  assert.equal(shouldKeepOldCard(full("b", 0), full("a", 0), failed), true);
  assert.equal(shouldKeepOldCard(full("b", 0), full("a"), failed), true);
  assert.equal(shouldKeepOldCard(crop("b"), crop("a"), failed), true);
  assert.equal(shouldKeepOldCard(crop("a"), full("a", 0), failed), true);
});

test("a real upgrade still lands when some lookup failed", () => {
  assert.equal(shouldKeepOldCard(full("b", 0), full("a", 6), failed), false);
  assert.equal(shouldKeepOldCard(full("b", 6), crop("a"), failed), false);
  assert.equal(shouldKeepOldCard(crop("b"), none, failed), false);
});

test("a clean run, a pinned card and a rejected card all replace the old one", () => {
  assert.equal(shouldKeepOldCard(crop("b"), full("a", 0), clean), false);
  assert.equal(shouldKeepOldCard(crop("b"), full("a", 0), { ...failed, pinnedUrl: "b" }), false);
  assert.equal(shouldKeepOldCard(none, full("a", 0), { ...failed, isRejected: () => true }), false);
});

test("card IDs are read from both image hosts", () => {
  assert.equal(cardIdFromUrl("https://images.pokemontcg.io/swsh9/159_hires.png"), "swsh9-159");
  assert.equal(cardIdFromUrl("https://images.scrydex.com/pokemon/me2pt5-276/large"), "me2pt5-276");
  assert.equal(cardIdFromUrl("https://assets.tcgdex.net/en/tcgp/A1/280/high.webp"), null);
  assert.equal(isRejectedCard("swsh9-159", true), true);
  assert.equal(isRejectedCard("swsh9-160", true), false);
  assert.equal(isRejectedCard("base1-4", false), true);
});

const form = (slug: string) => ({ slug, displayName: slug, tcgUrl: `${slug}.png` }) as AltForm;
const mon = (id: number, extra: Partial<PokemonSummary> = {}) =>
  ({ id, name: `p${id}`, altForms: [], bgCandidates: [], familyId: id, familyOrder: 0, ...extra }) as unknown as PokemonSummary;

test("Pokémon that failed to load come back in dex order", () => {
  const merged = restoreMissingPokemon([mon(1), mon(3)], [mon(1), mon(2), mon(3)]);
  assert.deepEqual(merged.map((p) => p.id), [1, 2, 3]);
});

test("details and forms survive a failed species lookup, but a real removal goes through", () => {
  const old = mon(68, { genus: "Superpower Pokémon", eggGroups: ["humanshape"], familyId: 66, familyOrder: 2, altForms: [form("a"), form("b")] });
  const lost = mon(68);
  restoreDetails(lost, old, { species: true, chain: false, formSlugs: new Set() });
  assert.equal(lost.genus, "Superpower Pokémon");
  assert.equal(lost.familyId, 66);
  assert.deepEqual(lost.altForms.map((f) => f.slug), ["a", "b"]);

  const oneFormFailed = mon(68, { altForms: [form("new")] });
  restoreDetails(oneFormFailed, old, { species: false, chain: false, formSlugs: new Set(["b"]) });
  assert.deepEqual(oneFormFailed.altForms.map((f) => f.slug), ["b", "new"]);
});

const art = (imageUrl: string | null, isFullArt: boolean, role = "Gym Leader"): TrainerEntry =>
  ({ name: "x", slug: "x", region: "Kanto", roles: [role], imageUrl, isFullArt });
const ptcg = (id: string) => `https://images.pokemontcg.io/${id.replace("-", "/")}_hires.png`;

test("trainer art is never blanked or downgraded by a failed lookup", () => {
  const good = art(ptcg("xy6-108"), true);
  assert.equal(shouldKeepOldTrainerArt(art(null, false), good, clean), true);
  assert.equal(shouldKeepOldTrainerArt(art(ptcg("xy6-96"), false), good, failed), true);
  assert.equal(shouldKeepOldTrainerArt(art("https://archives.bulbagarden.net/a.png", true), good, failed), true);
  assert.equal(shouldKeepOldTrainerArt(good, art(ptcg("xy6-96"), false), failed), false);
  assert.equal(shouldKeepOldTrainerArt(art(ptcg("xy6-96"), false), good, clean), false);
  // Generic classes prefer the original print, so a modern full art isn't an upgrade for them.
  const modern = art(ptcg("sv9-181"), true, "Trainer Class");
  assert.equal(shouldKeepOldTrainerArt(modern, art(ptcg("base6-102"), false, "Trainer Class"), failed), true);
});
