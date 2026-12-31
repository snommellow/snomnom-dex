import assert from "node:assert/strict";
import { test } from "node:test";
import broken from "./broken-models.json";
import cardForms from "./card-forms.json";
import fullArt from "./full-art-cards.json";
import { cardKey, relatedCards, type FullArtCard } from "./fullArtCards";
import models from "./models.json";
import { armBone } from "./modelStage";
import { matchModels, type Model } from "./models";
import { oneEach } from "./pokedexDetails";
import { printKey, sortRegular, worthOf, type RegularCards, type TcgdexPrint } from "./regularCards";
import type { PokemonSummary } from "./pokeapi";
import data from "./pokemon-data.json";
import regular from "./regular-cards.json";

const pokemon = data as unknown as PokemonSummary[], cards = fullArt as unknown as Record<string, FullArtCard[]>, MODELS = models as unknown as Record<string, Model>;

test("a model goes with its own Pokémon or form, new ones too", () => {
  const files = new Map(["regular/9001", "shiny/9001", "regular/521-M", "regular/521-F", "alolan/26", "x/26", "sx/26", "multiform/9001", "multiform/NewmonSkyForm", "paldean/9001", "regular/9999"].map((f) => [f, 5]));
  const p = (id: number, name: string, ...slugs: string[]) => ({ id, name, altForms: slugs.map((slug) => ({ slug })) });
  const found = matchModels(files, [p(9001, "newmon", "newmon-sky", "newmon-paldea"), p(521, "unfezant"), p(26, "raichu", "raichu-alola", "raichu-mega-x")]);
  assert.deepEqual(Object.fromEntries(Object.entries(found).map(([k, v]) => [k, Object.values(v).map(([path]) => path)])), {
    "9001": ["regular/9001", "shiny/9001"], "521": ["regular/521-M", "regular/521-F"], "raichu-alola": ["alolan/26"], "raichu-mega-x": ["x/26", "sx/26"], "newmon-sky": ["multiform/NewmonSkyForm"], "newmon-paldea": ["paldean/9001"],
  });
});

test("the list has whom it should, none of them broken", () => {
  const known = new Set(pokemon.flatMap((p) => [String(p.id), ...p.altForms.map((f) => f.slug)]));
  assert.ok(Object.keys(MODELS).length > 1000);
  assert.deepEqual(Object.keys(MODELS).filter((k) => !known.has(k)), []);
  for (const [who, m] of Object.entries(MODELS)) for (const [path, bytes] of Object.values(m)) assert.ok(!(path in broken) && bytes > 0, `${who}: ${path}`);
  const used = Object.values(MODELS).map((m) => m.is[0]);
  assert.equal(new Set(used).size, used.length, "one model for two");
  assert.equal(MODELS["718"].is[0], "multiform/718_2");
});

test("arms are found by any of their names", () => {
  for (const name of ["LArm", "038_LArm", "LArm_12", "L_UpperArm", "ValveBipedBip01_L_Upperarm_7", "left_arm_01_35", "arm_l_upperarm_3", "Left_arm_9"]) assert.deepEqual(armBone(name), { side: "L", part: "arm" }, name);
  for (const name of ["RForeArm", "R_Forearm", "right_arm_02_1", "Right_elbow_4"]) assert.deepEqual(armBone(name), { side: "R", part: "fore" }, name);
  for (const name of ["LForeArmSub_2", "EndLHand_1", "left_arm_01_roll", "Armature", "LShoulder", "Tail1"]) assert.equal(armBone(name), null, name);
});

test("a card looked at by eye is only under the form it shows", () => {
  for (const [id, forms] of Object.entries(cardForms as Record<string, Record<string, string[]>>)) for (const [form, keys] of Object.entries(forms)) for (const key of keys) {
    const card = cards[id]?.find((c) => cardKey(c.url) === key.toLowerCase());
    if (card) assert.deepEqual(card.forms ?? [""], [form], `${id} ${key}`);
  }
});

test("no cover shows another form's card", () => {
  const wrong = pokemon.flatMap((p) => oneEach(p, cards[p.id]).filter((f) => {
    const card = f.tcgUrl && cards[p.id]?.find((c) => cardKey(c.url) === cardKey(f.tcgUrl!));
    return card && !card.forms?.includes(f.slug);
  }).map((f) => f.slug));
  assert.deepEqual(wrong, []);
});

test("the cards that aren't full art: none that is somewhere else already", () => {
  const { cards: all, sets } = regular as unknown as RegularCards, full = new Set(Object.values(cards).flat().map((c) => cardKey(c.url)));
  for (const [who, own] of Object.entries(all)) {
    assert.equal(new Set(own.map(([path]) => path)).size, own.length, who);
    own.forEach(([path]) => {
      assert.ok(sets[path.split("/")[1]], path);
      assert.ok(!full.has(printKey(`https://assets.tcgdex.net/en/${path}`)), path);
    });
  }
  assert.ok(all["25"].length > 60);
  assert.deepEqual(all["386"].map(([, name]) => name), ["Deoxys Normal Forme"]);
  assert.ok(all["386?"].length > 20 && all["479"].length > 10 && !all["479?"]);
  assert.ok(all["6"].some(([path]) => path === "base/base1/4"));
  assert.ok(all["vulpix-alola"].every(([, name]) => /Alola/.test(name)));
});

test("the most sought after comes first, and sets go by one name", () => {
  const worth = (pricing: TcgdexPrint["pricing"]) => worthOf({ pricing });
  assert.equal(worth({ tcgplayer: { unit: "USD", "reverse-holofoil": { marketPrice: 9 }, normal: { marketPrice: 0.17 } } }), 0.17);
  assert.equal(worth({ tcgplayer: { holofoil: { marketPrice: null, midPrice: 12 } }, cardmarket: { trend: 3.5 } }), 3.5);
  assert.equal(worth({ tcgplayer: { holofoil: { marketPrice: null, midPrice: 12 } } }), 12);
  assert.equal(worth(null), 0);
  const print = (n: number, marketPrice: number, name = "Snom"): TcgdexPrint => ({ id: `x-${n}`, name, image: `https://assets.tcgdex.net/en/x/x1/${n}`, rarity: n === 9 ? "Illustration rare" : "Common", set: { id: "x1", name: "X" }, pricing: { tcgplayer: { normal: { marketPrice } } } });
  const snom = pokemon.filter((p) => p.id === 872);
  assert.deepEqual(sortRegular([print(1, 2), print(2, 5), print(9, 90), print(3, 3, "Misty's Snom")], snom, {}, {}).cards["872"].map(([path]) => path), ["x/x1/2", "x/x1/3", "x/x1/1"]);
  assert.equal(printKey("https://assets.tcgdex.net/en/swsh/swsh4.5/073"), "swsh45-73");
  assert.equal(printKey("https://assets.tcgdex.net/en/swsh/swsh11/TG03"), "swsh11tg-tg03");
});

test("every Cards page has more than one card, or there is no other", () => {
  const have = (regular as unknown as RegularCards).cards, families = Map.groupBy(pokemon, (p) => p.familyId), lonely: string[] = [];
  for (const p of pokemon) for (const slug of [undefined, ...p.altForms.map((f) => f.slug)]) {
    const own = (cards[p.id] ?? []).filter((c) => (slug ? c.forms?.includes(slug) : !c.forms)), count = own.length + (have[slug ?? p.id]?.length ?? 0) + (slug ? 0 : have[`${p.id}?`]?.length ?? 0);
    const related = relatedCards(own, cards[p.id] ?? [], slug, p, families.get(p.familyId) ?? []);
    assert.equal(new Set([...own, ...related].map((c) => cardKey(c.url))).size, own.length + related.length);
    if (count + related.length < 2) lonely.push(slug ?? p.name);
  }
  assert.ok(lonely.length <= 12, lonely.join(" "));
});
