// Which pictures out of the anime can be in the film of a card: the Pokémon by itself, and its attacks. By their names, so that a new
// Pokémon, and a new episode, has its own (scripts/generate-footage.ts).
export interface Shot { url: string; /** The type of the attack that is seen. */ move?: string; /** Of a form that is not the usual one: the first word of its name. */ form?: string }
const FORMS: [RegExp, string][] = [[/M[ée]ga|Mega/, "Mega"], [/Gigamax|G-?Max/i, "Gigamax"], [/Primal|Primo/, "Primal"], [/Alola/, "Alolan"], [/Galar/, "Galarian"], [/Hisui/, "Hisuian"], [/Paldea/, "Paldean"], [/Crowned|Behemoth/, "Crowned"], [/Origin(?!al)/, "Origin"], [/Black_Kyurem|Kyurem_noir/i, "Black"], [/White_Kyurem|Kyurem_blanc/i, "White"], [/Ultra_Necrozma/, "Ultra"], [/Ash-/, "Ash"], [/T[ée]racristal|Terastal/i, "Tera"]];
/** Something else than a scene, or somebody else is in it. */
const NOT = /sheet|logo|banner|poster|SSB|smash|pok[eé]dex|\bEV\b|Pokk[eé]n|unite|TCG|JCC|concept|model|artwork|wallpaper|sprite|title|\bcard|Masters|Sleep|Caf[ée]|\bGO\b|Snap|NPS|manga|adventure|FCAF|LPA|LPZA|Mystery|Duel|Quest|Colosseum|Stadium|Revolution|Rumble|Ranger|Detective|PMD|Who's|Where_Are|Mask|Island|Song|Ballad|Serenade|shrine|Fight|Lab|Cell|Cube|Bike|Eye|Snake|Googles|Puff|smother|revived|turning|Depressed|costume|toy|plush|doll|statue|egg|evol|dream|flashback|baby|silhouette|shadow_of|World|Nega|Dragon_Stone|_vs|NP|_and_|_&_(?!Friends)|, |,_|\bet\b|with_/i;
/** Looked at: somebody else fills it, or there is writing on it. */
const SKIP = new Set(["Jack_Walker_Zapdos.png", "Guzma_Golisopod_Emergency_Exit.png", "Guzma_Golisopod_First_Impression.png", "Guzma_Golisopod_Pin_Missile.png", "Celestial_Guardians_Solgaleo_Lunala.jpg", "Celestial_Guardians_Solgaleo_n_Lunala.jpg", "Lillie_Vulpix_Aurora_Veil.png", "0145Zapdos_AG_anime_2.png", "VP04_-_Pania.png", "Barry_Empoleon_Hydro_Pump.png", "Kukui_Empoleon_Hydro_Pump.png", "Blastoisetwo_Rapid_Spin.png", "Buzzwole_anime.png", "Cauchemar_de_Nouvellune_Darkrai_Méga-Ferox_LPZA.png", "Charizardtwo.png", "Charizardtwo_Flamethrower.png", "Ditto_1_Ditto_2_Hammer_Arm.png", "Ditto_1_Ditto_2_Poison_Jab.png", "Ditto_1_Ditto_2_Pound.png", "Ditto_M21.png", "Ditto_PJ019.png", "Ditto_SM046.png", "Ditto_SM046_Transform.png", "Eevee_XY048.png", "FR_-_QECP_XY31.png", "Film_2_-_Lugia.png", "Giratina_Altered_Forme_Shadow_Force.png", "Glaceon_Ice_Beam.png", "Journée_de_Super_Méga-Raids_Lugulabre_-_GO.png", "Journée_de_Super_Méga-Raids_Mélodelfe_-_GO.png", "Kravarech_de_Dracéna.png", "LH136_-_Méga-Zygarde_chromatique.png", "LV026_-_Ramoloss_Pokédex.png", "Lucario_Aura_Connection.png", "Lunala_Air_Slash.png", "Magikarpenter_Magikarp_Splash.png", "Marshadow_MS020.png", "Mega_Altaria_Trailer_Anime.png", "Mega_Rayquaza_Draco_Meteor.png", "Mega_Rayquaza_Dragon_Ascent.png", "Mega_Rayquaza_Trailer_Anime.png", "Mega_Sharpedo_Trailer_Anime.png", "Mew_Barrier.png", "Mewtwo_Counter.png", "Mewtwo_M22_Counter.png", "Morpeko_de_Rosemary.png", "Méga-Mewtwo_-_GO.png", "Pikachu_Belle_M18.png", "Pikachu_Libre_M18.png", "Pikachu_M18.png", "Pikachu_M18_Thunderbolt.png", "Pikachu_PJ035.png", "Pikachu_PJ035_Iron_Tail.png", "Pikachu_PJ035_Thunderbolt.png", "Pokédex_0199_Galar_EVdi.png", "Primal_Kyogre_anime.png", "Ramoloss_de_Goh.png", "Rotom_BW130_Overheat.png", "Rotom_Dex_Blizzard.png", "Snorlax_Hyper_Beam.png", "Snorlax_M07.png", "Sylveon_Misty_Terrain.png", "Tyranitar_Stone_Edge.png", "Vaporeon_Acid_Armor.png", "Vaporeon_Water_Gun.png", "XY039_-_Bétochef_d'un_Dresseur.png", "Zoroark_Night_Daze.png"]);
const plain = (s: string) => s.replace(/_/g, " ").replace(/\.\w+$/, "").trim();
/** What a picture of `name` is of, going by its file; nothing when it isn't one to show. */
export function shotOf(file: string, name: string, moves: Record<string, string>): Omit<Shot, "url"> | undefined {
  const said = plain(file);
  if (NOT.test(file) || SKIP.has(file.replace(/ /g, "_")) || !said.toLowerCase().includes(name.toLowerCase())) return;
  const form = FORMS.find(([is, called]) => is.test(file) && (called !== "Mega" || /M[ée]ga-/.test(file) || said.includes(`Mega ${name}`)))?.[1], end = said.match(/[A-Z][\w'’-]*(?: [\w'’-]+)*$/)?.[0].split(" ") ?? [];
  let move: string | undefined;
  for (let i = 0; i < end.length && !move; i++) move = moves[end.slice(i).join(" ").toLowerCase()];
  return { ...(move ? { move } : {}), ...(form ? { form } : {}) };
}
/** A picture of a trainer, or of one of their Pokémon: by the names those have in English (Dawn_Piplup_Peck) and in French (LH116 - Roseille). */
export function sceneOf(file: string, english: string, french: string, pokemon: Set<string>, moves: Record<string, string>): Omit<Shot, "url"> | undefined {
  const said = plain(file);
  if (/T[ée]racristal|Terastal|Eyecatch/i.test(file) || SKIP.has(file.replace(/ /g, "_"))) return;
  if (said === `${english} anime` || new RegExp(`(- |\\bde |d['’])${french}$`).test(said)) return NOT.test(file.replace(/^\w+ - /, "")) ? undefined : {};
  if (!said.startsWith(`${english} `)) return;
  const words = said.slice(english.length + 1).replace(/ anime$/, "").split(" "), n = [2, 1].find((k) => pokemon.has(words.slice(0, k).join(" ").toLowerCase()));
  if (!n) return;
  const what = words.slice(n).join(" ").toLowerCase();
  return !what ? {} : moves[what] ? { move: moves[what] } : undefined;
}
/** Newer episodes were drawn sharper and look it. */
export const newness = (file: string) => (/PH\d|LH\d|VP\d|Generations/.test(file) ? 5 : /PJ\d|LV\d|Journeys|de Goh|de Sacha|M2\d/.test(file) ? 4 : /SM\d|SL\d|XY\d|M1\d|_anime/.test(file) ? 3 : /MS0|BW\d|DP\d/.test(file) ? 2 : 1);
/** The same, of a picture that has an address. */
export const skipped = (url: string) => SKIP.has(decodeURIComponent(url.split("/revision")[0].split("/").pop()!).replace(/ /g, "_"));
