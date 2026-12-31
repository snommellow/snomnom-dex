import assert from "node:assert/strict";
import { test } from "node:test";
import { photoOf, photosOf } from "./sceneArt";
import data from "./pokemon-data.json";
import type { PokemonSummary } from "./pokeapi";
import skip from "./scenes-skip.json";

const dex = data as unknown as PokemonSummary[];

test("the official photo comes first, then the anime, then nothing", () => {
  assert.match(photoOf(26)!.url, /0026_EV/);
  assert.equal(photoOf(26)!.x, 12);
  assert.match(photoOf(150)!.url, /Mewtwo/);
  assert.equal(photoOf("no-such-form"), null);
});

test("who has both shows the kind that was chosen, and the other is there if it won't load", () => {
  assert.deepEqual(photosOf(26, "anime").map((p) => p.from), ["anime", "game"]);
  assert.deepEqual(photosOf(26).map((p) => p.from), ["game", "anime"]);
  assert.equal(photoOf(150, "anime")!.url, photoOf(150)!.url);
});

test("every picture has a place to look at", () => {
  for (let id = 1; id <= 1025; id++) for (const p of photosOf(id)) {
    assert.ok(p.x >= 0 && p.x <= 100 && /\.(png|jpe?g|webp)$/i.test(p.url), `${id}`);
  }
});

test("a picture is for one Pokémon only, and none was turned down", () => {
  const used = dex.flatMap((p) => [p.id, ...p.altForms.map((f) => f.slug)]).flatMap((id) => photosOf(id));
  // Two may share one only when each is shown from close by. Both Toxtricity look the same as Gigantamax.
  const views = used.map(({ url, x, y, zoom }) => (zoom ? [url, x, y, zoom].join(" ") : url)), whole = new Set(used.filter((p) => !p.zoom).map((p) => p.url));
  assert.equal(new Set(views).size, views.length - 1);
  assert.ok(!used.some((p) => p.zoom && whole.has(p.url)));
  assert.ok(!used.some(({ url }) => (skip as string[]).some((s) => url.endsWith(s))));
});
