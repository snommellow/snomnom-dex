import assert from "node:assert/strict";
import { test } from "node:test";
import { formPhotosIn, formStill, goArt, photoIn, soloStill, type Found } from "./covers";

const still = (file: string, who: string[], width = 1280, height = 720): Found => ({ file, url: file, width, height, about: [...who.map((w) => `Image de dessin animé représentant ${w}`), "Image de l'épisode 1"] });

test("a cover shows only that Pokémon", () => {
  assert.equal(soloStill([still("LV067 - Goupix.png", ["Goupix", "Sacha", "Pikachu"])], "Goupix"), null);
  assert.equal(soloStill([still("LV067 - Goupix.png", ["Goupix", "Sacha"]), still("LV070 - Goupix.png", ["Goupix"])], "Goupix"), "LV070 - Goupix.png");
  const crowd = still("LV071 - Goupix.png", ["Goupix"]);
  crowd.about.push("Image de personnage mineur de Pokémon, la série");
  assert.equal(soloStill([crowd], "Goupix"), null);
});

test("no screens, quizzes or small pictures, and none that was turned down", () => {
  assert.equal(soloStill(["LV091 - Ningale Pokédex.png", "FR - QECP XY34.png", "Épisode PT03.png", "Ningale - Film 19.png"].map((f) => still(f, ["Ningale"])), "Ningale"), null);
  assert.equal(soloStill([still("a - Ningale.png", ["Ningale"], 320, 240)], "Ningale"), null);
  assert.equal(soloStill([still("a - Ningale.png", ["Ningale"])], "Ningale", ["a - Ningale.png"]), null);
});

test("a sharp picture from a newer series that fills the page goes first", () => {
  const best = (...files: Found[]) => soloStill(files, "Goupix");
  const of = (code: string, width = 1280, height = 720) => still(`${code} - Goupix.png`, ["Goupix"], width, height);
  assert.equal(best(of("DP012"), of("LH106"), of("XY030")), "LH106 - Goupix.png");
  assert.equal(best(of("LH106"), of("ZZ003")), "ZZ003 - Goupix.png");
  assert.equal(best(of("LH106", 640, 360), of("SL030")), "SL030 - Goupix.png");
  assert.equal(best(of("LV020", 960, 720), of("XY030")), "XY030 - Goupix.png");
});

test("photos from a game that isn't out yet, by number", () => {
  const f = (file: string, width = 960, height = 504): Found => ({ file, url: file, width, height, about: [] });
  assert.deepEqual(photoIn([f("Pokédex_1026_VV.png"), f("Pokédex_0025_EV.png"), f("Pokédex_0025_VV.png", 1920, 1008), f("Pokédex_0027_Alola_EVdi.png"), f("Pokédex_0001_Pin.png", 46, 30)]), { 1026: "Pokédex_1026_VV.png", 25: "Pokédex_0025_EV.png" });
});

test("a form gets its own cover, and never the standard form's", () => {
  const photo = (file: string): Found => ({ ...still(file, []), about: [] });
  assert.deepEqual(formPhotosIn([photo("Pokédex 0037 Alola EVdi.png"), photo("Pokédex 0037 EVdi.png")]).map((p) => [p.id, p.called]), [[37, "Alola"]]);
  const alone = still("SL001 - Goupix d'Alola.png", ["Goupix d'Alola"]), both = still("SL002 - Goupix.png", ["Goupix d'Alola", "Goupix"]);
  assert.equal(formStill([both], "Goupix d'Alola", null), null);
  assert.equal(formStill([both, alone], "Goupix d'Alola", null), alone.url);
  assert.equal(formStill([alone], "Goupix d'Alola", null, [alone.url]), null);
  // Without a list of its own, its name has to be in the file's.
  assert.equal(formStill([still("DP001 - Motisma.png", ["Motisma"])], "Motisma", ["lavage"]), null);
  assert.equal(formStill([still("DP001 - Motisma Lavage.png", ["Motisma"])], "Motisma", ["lavage"]), "DP001 - Motisma Lavage.png");
});

test("who has no still gets the official art of an event about nobody else", () => {
  const art = (file: string, who: string[], width = 1920, height = 1080): Found => ({ file, url: file, width, height, about: ["Image promotionnelle de Pokémon GO", ...who.map((w) => `Image de Pokémon représentant ${w}`)] });
  assert.equal(goArt([art("Cerbyllin - GO.png", ["Cerbyllin"])], "Cerbyllin"), "Cerbyllin - GO.png");
  assert.equal(goArt([art("Duo - GO.png", ["Cerbyllin", "Ponyta"]), art("Cerbyllin (stickers) - GO.png", ["Cerbyllin"]), art("Cerbyllin.png", ["Cerbyllin"], 600, 600)], "Cerbyllin"), null);
});
