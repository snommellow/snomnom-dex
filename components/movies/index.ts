// The cards that have a movie made out of their own picture. The others have the film of lib/film.ts, if they are among the best of their set.
import { cardKey } from "@/lib/fullArtCards";
import type { ShownCard } from "@/lib/tcgSets";
import { calm, within } from "../ready";
import { stage, type Movie, type Stage } from "./engine";
import { fetchVoices } from "./sound";

const MADE: Record<string, () => Promise<Movie>> = {
  "me1-178": () => import("./megaGardevoir").then((m) => m.megaGardevoir),
  "sv6pt5-70": () => import("./dusknoir").then((m) => m.dusknoir),
  "rsv10pt5-105": () => import("./oshawott").then((m) => m.oshawott),
  "sv2-222": () => import("./tyranitar").then((m) => m.tyranitar),
  "me4-119": () => import("./cinccinoEx").then((m) => m.cinccinoEx),
  "sv3-199": () => import("./ninetales").then((m) => m.ninetales),
  "sv1-210": () => import("./drowzeeFair").then((m) => m.drowzeeFair),
  "sv2-211": () => import("./raichuNap").then((m) => m.raichuNap),
  "sv2-226": () => import("./mausholdNest").then((m) => m.mausholdNest),
  "sv1-204": () => import("./slowpokeDay").then((m) => m.slowpokeDay),
  "sv10-229": () => import("./rocketMoltres").then((m) => m.rocketMoltres),
  "sv1-244": () => import("./miraidonNight").then((m) => m.miraidonNight),
  "sv1-247": () => import("./koraidonCry").then((m) => m.koraidonCry),
  "sv2-259": () => import("./chiyuLight").then((m) => m.chiyuLight),
  "sv3pt5-202": () => import("./zapdosRace").then((m) => m.zapdosRace),
  "sv3pt5-201": () => import("./alakazamTime").then((m) => m.alakazamTime),
  "sv4-253": () => import("./altariaCloud").then((m) => m.altariaCloud),
  "sv9-183": () => import("./bellibolt").then((m) => m.bellibolt),
  "sv1-243": () => import("./spidops").then((m) => m.spidops),
  "sv8-237": () => import("./milotic").then((m) => m.milotic),
  "sv5-183": () => import("./cinccino").then((m) => m.cinccino),
  "sv5-166": () => import("./sawsbuck").then((m) => m.sawsbuck),
  "me5-116": () => import("./megaDarkrai").then((m) => m.megaDarkrai),
  "me5-115": () => import("./megaChandelure").then((m) => m.megaChandelure),
  "me55-152": () => import("./mewTree").then((m) => m.mewTree),
  "sv9-184": () => import("./lillieClefairy").then((m) => m.lillieClefairy),
  "sv10-232": () => import("./cynthiaGarchomp").then((m) => m.cynthiaGarchomp),
  "me4-116": () => import("./megaGreninja").then((m) => m.megaGreninja),
  "me1-177": () => import("./megaVenusaur").then((m) => m.megaVenusaur),
  "me1-179": () => import("./megaLucario").then((m) => m.megaLucario),
  "me2pt5-290": () => import("./megaDragonite").then((m) => m.megaDragonite),
  "me2pt5-284": () => import("./megaGengar").then((m) => m.megaGengar),
  "sv5-168": () => import("./snomBranch").then((m) => m.snomBranch),
  "pocket-b3a-75": () => import("./snomTrails").then((m) => m.snomTrails),
  "sv2-196": () => import("./sprigatito2").then((m) => m.sprigatito2),
  "sv2-197": () => import("./floragato2").then((m) => m.floragato2),
  "sv2-201": () => import("./fuecoco2").then((m) => m.fuecoco2),
  "sv2-202": () => import("./crocalor2").then((m) => m.crocalor2),
  "sv2-206": () => import("./quaxly2").then((m) => m.quaxly2),
  "sv2-207": () => import("./quaxwell2").then((m) => m.quaxwell2),
  "sv2-216": () => import("./tinkatink2").then((m) => m.tinkatink2),
  "sv2-217": () => import("./tinkatuff2").then((m) => m.tinkatuff2),
  "sv1-211": () => import("./ralts2").then((m) => m.ralts2),
  "sv1-212": () => import("./kirlia2").then((m) => m.kirlia2),
  "sv1-199": () => import("./tarountula2").then((m) => m.tarountula2),
  "sv8-198": () => import("./feebas2").then((m) => m.feebas2),
  "sv5-182": () => import("./minccino2").then((m) => m.minccino2),
  "sv5-165": () => import("./deerling2").then((m) => m.deerling2),
  "me1-133": () => import("./bulbasaur133").then((m) => m.bulbasaur133),
  "me1-134": () => import("./ivysaur134").then((m) => m.ivysaur134),
  "me4-88": () => import("./froakie2").then((m) => m.froakie2),
  "me4-89": () => import("./frogadier2").then((m) => m.frogadier2),
  "sv6pt5-68": () => import("./duskull2").then((m) => m.duskull2),
  "sv6pt5-69": () => import("./dusclops2").then((m) => m.dusclops2),
  "sv3-207": () => import("./pidgey207").then((m) => m.pidgey207),
  "sv3-208": () => import("./pidgeotto208").then((m) => m.pidgeotto208),
  "sv1-246": () => import("./greatTusk").then((m) => m.greatTusk),
  "sv1-248": () => import("./ironTreads").then((m) => m.ironTreads),
  "sv2-261": () => import("./chienPao").then((m) => m.chienPao),
  "sv2-263": () => import("./tingLu").then((m) => m.tingLu),
  "sv2-264": () => import("./squawkabilly").then((m) => m.squawkabilly),
  "sv3-222": () => import("./eiscue").then((m) => m.eiscue),
  "sv3-224": () => import("./revavroom").then((m) => m.revavroom),
  "sv4-199": () => import("./groudon").then((m) => m.groudon),
  "sv4-198": () => import("./gimmighoul198").then((m) => m.gimmighoul198),
  "sv3pt5-166": () => import("./bulbasaur151").then((m) => m.bulbasaur151),
  "sv3pt5-167": () => import("./ivysaur151").then((m) => m.ivysaur151),
  "sv3pt5-168": () => import("./charmander151").then((m) => m.charmander151),
  "sv3pt5-169": () => import("./charmeleon151").then((m) => m.charmeleon151),
  "sv3pt5-170": () => import("./squirtle151").then((m) => m.squirtle151),
  "sv3pt5-171": () => import("./wartortle151").then((m) => m.wartortle151),
  "sv3pt5-198": () => import("./venusaurEx").then((m) => m.venusaurEx),
  "sv3pt5-199": () => import("./charizard").then((m) => m.charizard),
  "sv3pt5-200": () => import("./blastoise").then((m) => m.blastoise),
  "swsh7-192": () => import("./dragoniteV").then((m) => m.dragoniteV),
  "sv10-231": () => import("./rocketMewtwo").then((m) => m.rocketMewtwo),
  "sm9-161": () => import("./magikarpWailord").then((m) => m.magikarpWailord),
  "swsh7-189": () => import("./umbreonV").then((m) => m.umbreonV),
  "me2pt5-276": () => import("./pikachuTree").then((m) => m.pikachuTree),
  "sv4pt5-233": () => import("./gardevoirLake").then((m) => m.gardevoirLake),
  "zsv10pt5-166": () => import("./zekromEx").then((m) => m.zekromEx),
  "pocket-c2-116": () => import("./lugiaDeep").then((m) => m.lugiaDeep),
  "pocket-a1-283": () => import("./mewHills").then((m) => m.mewHills),
  "swsh7-215": () => import("./umbreon").then((m) => m.umbreon),
  "swsh7-218": () => import("./rayquaza").then((m) => m.rayquaza),
  "sv1-245": () => import("./gardevoirEx").then((m) => m.gardevoirEx), "sv8-239": () => import("./latiasEx").then((m) => m.latiasEx), "me2-125": () => import("./megaCharizardX").then((m) => m.megaCharizardX), "sv4pt5-234": () => import("./charizardTera").then((m) => m.charizardTera), "sv10-230": () => import("./ho-oh").then((m) => m.hoOh),
  "swsh11-186": () => import("./giratina").then((m) => m.giratina),
  "swsh12-186": () => import("./lugia").then((m) => m.lugia),
  "swsh11tg-tg06": () => import("./gengar").then((m) => m.gengar),
  "sv8-238": () => import("./pikachuEx").then((m) => m.pikachuEx),
  "sv8pt5-161": () => import("./umbreonEx").then((m) => m.umbreonEx),
  "sv8pt5-144": () => import("./leafeonEx").then((m) => m.leafeonEx),
  "sv8pt5-146": () => import("./flareonEx").then((m) => m.flareonEx),
  "sv8pt5-149": () => import("./vaporeonEx").then((m) => m.vaporeonEx),
  "sv8pt5-150": () => import("./glaceonEx").then((m) => m.glaceonEx),
  "sv8pt5-153": () => import("./jolteonEx").then((m) => m.jolteonEx),
  "sv8pt5-155": () => import("./espeonEx").then((m) => m.espeonEx),
  "sv8pt5-156": () => import("./sylveonEx").then((m) => m.sylveonEx),
  "sv8pt5-167": () => import("./eeveeEx").then((m) => m.eeveeEx),
  "sv4pt5-232": () => import("./mew").then((m) => m.mew),
  "sv2-203": () => import("./magikarp").then((m) => m.magikarp),
  "sv2-256": () => import("./meowscaradaEx").then((m) => m.meowscaradaEx),
  "sv2-258": () => import("./skeledirgeEx").then((m) => m.skeledirgeEx),
  "sv2-260": () => import("./quaquavalEx").then((m) => m.quaquavalEx),
  "sv2-262": () => import("./tinkatonEx").then((m) => m.tinkatonEx),
  "sv3-223": () => import("./charizardCrystal").then((m) => m.charizardCrystal),
  "sv3-225": () => import("./pidgeot").then((m) => m.pidgeot),
  "sv4-193": () => import("./cheer").then((m) => m.plusle),
  "sv4-194": () => import("./cheer").then((m) => m.minun),
  "sv4-252": () => import("./gholdengo").then((m) => m.gholdengo),
  "sv6-181": () => import("./photo").then((m) => m.growlithe),
  "sv6-220": () => import("./photo").then((m) => m.perrin),
  "sv8-236": () => import("./durant").then((m) => m.durant),
  "rsv10pt5-166": () => import("./reshiramEx").then((m) => m.reshiramEx),
};
export interface ReadyMovie { movie: Movie; stage: Stage }
const keyOf = (card: ShownCard) => { const url = card.url || card.thumb; return url ? cardKey(url) : ""; };
export const hasMovie = (card: ShownCard) => Object.hasOwn(MADE, keyOf(card));
const picture = (url: string) => new Promise<HTMLImageElement>((done, no) => { const i = new Image(); i.onload = () => i.decode().then(() => done(i), () => done(i)); i.onerror = () => no(new Error(url)); i.src = url; });
const made = new Map<string, Promise<ReadyMovie | undefined>>();
async function make(key: string): Promise<ReadyMovie | undefined> {
  const movie = await MADE[key](), images = Object.fromEntries(await Promise.all(Object.keys(movie.files).map(async (f) => [f, await picture(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/movies/${key}/${f}.webp`)] as const)));
  const on = stage(movie, images);
  return on && { movie, stage: on };
}
/** Has everything come, within `ms`. Nothing when one wants no motion. */
export async function readyMovie(card: ShownCard, ms: number): Promise<ReadyMovie | undefined> {
  const key = keyOf(card);
  if (!hasMovie(card) || calm()) return;
  const again = () => { const m = make(key).catch(() => undefined).then((r) => { if (!r) made.delete(key); return r; }); made.set(key, m); return m; };
  const got = await within(made.get(key) ?? again(), ms), it = got?.stage.lost() ? await within(again(), ms) : got;
  if (it) fetchVoices(it.movie);
  return it;
}
