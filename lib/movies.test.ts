import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { blastoise } from "../components/movies/blastoise";
import { gengar } from "../components/movies/gengar";
import { giratina } from "../components/movies/giratina";
import { lugia } from "../components/movies/lugia";
import { gardevoirEx } from "../components/movies/gardevoirEx";
import { latiasEx } from "../components/movies/latiasEx";
import { megaCharizardX } from "../components/movies/megaCharizardX";
import { charizardTera } from "../components/movies/charizardTera";
import { hoOh } from "../components/movies/ho-oh";
import { rayquaza } from "../components/movies/rayquaza";
import { umbreon } from "../components/movies/umbreon";
import { charizard } from "../components/movies/charizard";
import { path, type Movie } from "../components/movies/engine";
import { magikarp } from "../components/movies/magikarp";
import { mew } from "../components/movies/mew";
import { pikachuEx } from "../components/movies/pikachuEx";
import { umbreonEx } from "../components/movies/umbreonEx";
import { leafeonEx } from "../components/movies/leafeonEx";
import { flareonEx } from "../components/movies/flareonEx";
import { vaporeonEx } from "../components/movies/vaporeonEx";
import { glaceonEx } from "../components/movies/glaceonEx";
import { jolteonEx } from "../components/movies/jolteonEx";
import { espeonEx } from "../components/movies/espeonEx";
import { sylveonEx } from "../components/movies/sylveonEx";
import { venusaurEx } from "../components/movies/venusaurEx";
import { eeveeEx } from "../components/movies/eeveeEx";
import { dragoniteV } from "../components/movies/dragoniteV";
import { magikarpWailord } from "../components/movies/magikarpWailord";
import { rocketMewtwo } from "../components/movies/rocketMewtwo";
import { umbreonV } from "../components/movies/umbreonV";
import { pikachuTree } from "../components/movies/pikachuTree";
import { gardevoirLake } from "../components/movies/gardevoirLake";
import { zekromEx } from "../components/movies/zekromEx";
import { lugiaDeep } from "../components/movies/lugiaDeep";
import { mewHills } from "../components/movies/mewHills";
import { megaGardevoir } from "../components/movies/megaGardevoir";
import { cynthiaGarchomp } from "../components/movies/cynthiaGarchomp";
import { lillieClefairy } from "../components/movies/lillieClefairy";
import { mewTree } from "../components/movies/mewTree";
import { megaDarkrai } from "../components/movies/megaDarkrai";
import { megaChandelure } from "../components/movies/megaChandelure";
import { megaGreninja } from "../components/movies/megaGreninja";
import { megaVenusaur } from "../components/movies/megaVenusaur";
import { megaLucario } from "../components/movies/megaLucario";
import { megaDragonite } from "../components/movies/megaDragonite";
import { megaGengar } from "../components/movies/megaGengar";
import { snomBranch } from "../components/movies/snomBranch";
import { snomTrails } from "../components/movies/snomTrails";
import { meowscaradaEx } from "../components/movies/meowscaradaEx";
import { skeledirgeEx } from "../components/movies/skeledirgeEx";
import { quaquavalEx } from "../components/movies/quaquavalEx";
import { tinkatonEx } from "../components/movies/tinkatonEx";
import { charizardCrystal } from "../components/movies/charizardCrystal";
import { reshiramEx } from "../components/movies/reshiramEx";
import { cardKey } from "./fullArtCards";

const all: [string, Movie, string][] = [["sv10-232", cynthiaGarchomp, "https://assets.tcgdex.net/en/sv/sv10/232/high.webp"], ["sv9-184", lillieClefairy, "https://assets.tcgdex.net/en/sv/sv09/184/high.webp"], ["me55-152", mewTree, "https://assets.tcgdex.net/en/me/30th/152/high.webp"], ["me5-116", megaDarkrai, "https://assets.tcgdex.net/en/me/me05/116/high.webp"], ["me5-115", megaChandelure, "https://assets.tcgdex.net/en/me/me05/115/high.webp"], ["me4-116", megaGreninja, "https://assets.tcgdex.net/en/me/me04/116/high.webp"], ["me1-177", megaVenusaur, "https://assets.tcgdex.net/en/me/me01/177/high.webp"], ["pocket-a1-283", mewHills, "https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/pocket/A1/A1_283_EN_SM.webp"], ["pocket-c2-116", lugiaDeep, "https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/pocket/C2/C2_116_EN_SM.webp"], ["zsv10pt5-166", zekromEx, "https://assets.tcgdex.net/en/sv/sv10.5b/166/high.webp"], ["sv4pt5-233", gardevoirLake, "https://assets.tcgdex.net/en/sv/sv04.5/233/high.webp"], ["me2pt5-276", pikachuTree, "https://assets.tcgdex.net/en/me/me02.5/276/high.webp"], ["swsh7-189", umbreonV, "https://assets.tcgdex.net/en/swsh/swsh7/189/high.webp"], ["swsh7-192", dragoniteV, "https://assets.tcgdex.net/en/swsh/swsh7/192/high.webp"], ["sv10-231", rocketMewtwo, "https://assets.tcgdex.net/en/sv/sv10/231/high.webp"], ["sm9-161", magikarpWailord, "https://assets.tcgdex.net/en/sm/sm9/161/high.webp"], ["me1-178", megaGardevoir, "https://assets.tcgdex.net/en/me/me01/178/high.webp"], ["me1-179", megaLucario, "https://assets.tcgdex.net/en/me/me01/179/high.webp"], ["me2pt5-290", megaDragonite, "https://assets.tcgdex.net/en/me/me02.5/290/high.webp"], ["me2pt5-284", megaGengar, "https://assets.tcgdex.net/en/me/me02.5/284/high.webp"], ["sv5-168", snomBranch, "https://assets.tcgdex.net/en/sv/sv05/168/high.webp"], ["pocket-b3a-75", snomTrails, "https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/pocket/B3a/B3a_075_EN_SM.webp"], ["sv1-245", gardevoirEx, "https://assets.tcgdex.net/en/sv/sv01/245/high.webp"], ["sv8-239", latiasEx, "https://assets.tcgdex.net/en/sv/sv08/239/high.webp"], ["me2-125", megaCharizardX, "https://assets.tcgdex.net/en/me/me02/125/high.webp"], ["sv4pt5-234", charizardTera, "https://assets.tcgdex.net/en/sv/sv04.5/234/high.webp"], ["sv3pt5-198", venusaurEx, "https://assets.tcgdex.net/en/sv/sv03.5/198/high.webp"], ["sv3pt5-199", charizard, "https://assets.tcgdex.net/en/sv/sv03.5/199/high.webp"], ["sv2-203", magikarp, "https://assets.tcgdex.net/en/sv/sv02/203/high.webp"], ["sv3pt5-200", blastoise, "https://assets.tcgdex.net/en/sv/sv03.5/200/high.webp"], ["swsh7-215", umbreon, "https://assets.tcgdex.net/en/swsh/swsh7/215/high.webp"], ["swsh7-218", rayquaza, "https://assets.tcgdex.net/en/swsh/swsh7/218/high.webp"], ["swsh11-186", giratina, "https://assets.tcgdex.net/en/swsh/swsh11/186/high.webp"], ["swsh12-186", lugia, "https://assets.tcgdex.net/en/swsh/swsh12/186/high.webp"], ["swsh11tg-tg06", gengar, "https://images.pokemontcg.io/swsh11tg/TG06_hires.png"], ["sv8-238", pikachuEx, "https://assets.tcgdex.net/en/sv/sv08/238/high.webp"], ["sv8pt5-161", umbreonEx, "https://assets.tcgdex.net/en/sv/sv08.5/161/high.webp"], ["sv8pt5-144", leafeonEx, "https://assets.tcgdex.net/en/sv/sv08.5/144/high.webp"], ["sv8pt5-146", flareonEx, "https://assets.tcgdex.net/en/sv/sv08.5/146/high.webp"], ["sv8pt5-149", vaporeonEx, "https://assets.tcgdex.net/en/sv/sv08.5/149/high.webp"], ["sv8pt5-150", glaceonEx, "https://assets.tcgdex.net/en/sv/sv08.5/150/high.webp"], ["sv8pt5-153", jolteonEx, "https://assets.tcgdex.net/en/sv/sv08.5/153/high.webp"], ["sv8pt5-155", espeonEx, "https://assets.tcgdex.net/en/sv/sv08.5/155/high.webp"], ["sv8pt5-156", sylveonEx, "https://assets.tcgdex.net/en/sv/sv08.5/156/high.webp"], ["sv8pt5-167", eeveeEx, "https://assets.tcgdex.net/en/sv/sv08.5/167/high.webp"], ["sv4pt5-232", mew, "https://assets.tcgdex.net/en/sv/sv04.5/232/high.webp"], ["sv10-230", hoOh, "https://assets.tcgdex.net/en/sv/sv10/230/high.webp"], ["sv2-256", meowscaradaEx, "https://assets.tcgdex.net/en/sv/sv02/256/high.webp"], ["sv2-258", skeledirgeEx, "https://assets.tcgdex.net/en/sv/sv02/258/high.webp"], ["sv2-260", quaquavalEx, "https://assets.tcgdex.net/en/sv/sv02/260/high.webp"], ["sv2-262", tinkatonEx, "https://assets.tcgdex.net/en/sv/sv02/262/high.webp"], ["sv3-223", charizardCrystal, "https://assets.tcgdex.net/en/sv/sv03/223/high.webp"], ["rsv10pt5-166", reshiramEx, "https://assets.tcgdex.net/en/sv/sv10.5w/166/high.webp"]];
test("a movie has all its pictures, and is found by its card", () => {
  for (const [key, movie, url] of all) { assert.equal(cardKey(url), key); for (const f of Object.keys(movie.files)) assert.ok(existsSync(`public/movies/${key}/${f}.webp`), `${key} ${f}`); }
});
test("the camera goes on in time, and has time to go home", () => {
  for (const [key, movie] of all) for (const wide of [.46, 1.78]) { const at = movie.shots(wide).map(([t]) => t); at.forEach((t, i) => assert.ok(t > (at[i - 1] ?? .12), `${key} ${t}`)); assert.ok(movie.end - at.at(-1)! > 1.4, key); }
});
test("a path goes through its points and never past one", () => {
  const p = path([[0, 0], [1, 10], [2, 10], [3, 4]]);
  for (let t = 0; t <= 3; t += .05) { const [v] = p(t); assert.ok(v >= 0 && v <= 10.0001); }
  assert.deepEqual([p(0)[0], p(1)[0], p(3)[0], p(9)[0]], [0, 10, 4, 4]);
});
