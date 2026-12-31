// What fills the air around an open book: something of the Pokémon's own, along with its types' element.
import { worldOf, type Shape } from "./typeWorlds";

// By number, where the species name doesn't say it.
const OWN: [Shape, number[]][] = [
  ["coin", [52, 53, 863, 999, 1000]],
  ["bone", [104, 105, 228, 229, 971, 972]],
  ["moon", [35, 36, 173, 164, 197, 337, 488, 491, 517, 518, 789, 792, 861, 901]],
  ["star", [120, 121, 338, 385, 790, 791, 890]],
  ["heart", [113, 242, 440, 370, 175, 176, 468, 300, 301, 311, 312, 594, 869]],
  ["note", [39, 40, 174, 122, 327, 401, 402, 441, 433, 358, 293, 294, 295, 648, 714, 715, 730, 741, 810, 811, 812, 848, 849, 909, 910, 911]],
  ["petal", [1, 2, 3, 43, 44, 45, 182, 315, 406, 407, 413, 420, 421, 492, 546, 547, 548, 549, 585, 586, 669, 670, 671, 742, 743, 753, 754, 763, 764, 787, 906, 907, 908, 1017]],
  ["paw", [58, 59, 133, 209, 210, 216, 217, 261, 262, 359, 431, 432, 506, 507, 508, 509, 510, 667, 668, 674, 675, 677, 678, 725, 726, 727, 744, 745, 759, 760, 835, 836, 888, 889, 891, 892, 926, 927, 942, 943, 1014]],
  ["ball", [813, 814, 815]],
  ["apple", [840, 841, 842, 1011, 1019, 143, 446]],
  ["gear", [81, 82, 462, 137, 233, 474, 599, 600, 601, 374, 375, 376, 476, 649, 801, 808, 809, 965, 966, 990, 991, 992, 993, 994, 995, 1006, 1008, 1010, 1023, 1022]],
  ["crystal", [302, 524, 525, 526, 703, 719, 800, 874, 969, 970, 1024, 377, 378, 379, 482, 481, 480, 483, 484]],
  ["seed", [417, 580, 877]],
  ["puff", [179, 180, 181, 187, 188, 189, 333, 334, 351, 831, 832, 710, 711, 760, 924, 925]],
];

// By the species name ("Drummer Pokémon").
const BY_GENUS: [Shape, RegExp][] = [
  ["note", /drum|\bbeat|melod|music|\bsinger|solo|pop star|cricket|sound|voice|dancer|punk|bell|chime/i],
  ["feather", /bird|pigeon|swallow|robin|owl|raven|eagle|gull|parrot|ostrich|duck|vulture|chick|fowl|penguin|starling|woodpecker|beak|frigate|petrel|quill/i],
  ["petal", /blossom|flower|bloom|bouquet|cherry|posy|fragrance|perfume|gratitude/i],
  ["puff", /cotton|\bwool\b|sheep|cloud|weather/i],
  ["spore", /mushroom|moth|butterfly|scatterdust|mold/i],
  ["seed", /seed|acorn|nut\b|bulb|coconut|olive/i],
  ["apple", /apple|fruit|berry|pepper|big eater|gulp|greedy/i],
  ["gear", /gear|magnet|robot|automaton|iron ball|battery|plasma|metal|bronze/i],
  ["crystal", /jewel|crystal|\bore\b|prism|rock salt|ice chunk|iceberg/i],
  ["star", /star|meteor|nebula|wish|lunar|sunne/i],
  ["slash", /blade|sword|claw|mantis|sickle|scratch|axe|fang|ninja|warrior/i],
  ["impact", /boxing|punch|kick|karate|judo|wrestl|muscular|superpower|fight|martial|wushu|strong arm|guts|hammer|headbutt|jujitsu/i],
  ["paw", /\bcat\b|kitten|catty|dog|puppy|poodle|(?<!sea )lion|tiger|bear|wolf|\bfox|ferret|weasel|raccoon/i],
];

export const signatureOf = (id: number, genus: string): Shape | undefined =>
  OWN.find(([, ids]) => ids.includes(id))?.[0] ?? BY_GENUS.find(([, words]) => words.test(genus))?.[0];

// Its own shape counts double.
export function airOf(id: number, genus: string, types: string[]): Shape[] {
  const own = signatureOf(id, genus);
  const element = types.map((t) => worldOf(t).shape);
  return own ? [own, own, ...element] : element;
}
