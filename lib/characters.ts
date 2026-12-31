// What a Pokémon is like, told from its own Pokédex texts: how it carries itself, who it can't stand, who it is fond of.
// Made by scripts/generate-characters.ts, so new Pokémon get theirs with the next refresh.

export const NATURES = ["sleepy", "shy", "fierce", "proud", "gentle", "playful", "hungry", "naughty", "calm"] as const;
export type Nature = (typeof NATURES)[number];
export type Gait = "walk" | "trot" | "hop" | "slither" | "flop" | "float";
export const SKILLS = ["sing", "dance", "dig", "vanish", "spin"] as const;
export type Skill = (typeof SKILLS)[number];

export interface Character {
  /** Most like it first. */
  natures: Nature[];
  gait: Gait;
  heightM: number;
  weightKg: number;
  /** Base Speed, and all six stats together. */
  speed: number;
  might: number;
  family: number;
  /** What the Pokédex says that shows it. */
  says: string;
  skills?: Skill[];
  /** Others its texts name: sworn enemies, what it hunts, and company it keeps. */
  rivals?: number[];
  hunts?: number[];
  likes?: number[];
  baby?: true;
}

const WORDS: Record<Nature, RegExp> = {
  sleepy: /\b(sleeps?|asleep|sleeping|naps?|napping|laz(y|ily)|slothful|doz(es?|ing)|yawn|drows|slumber|hibernat|loaf|sluggish)/i,
  shy: /\b(timid|shy|coward|skittish|flees?|fled|runs? away|hid(es?|ing)|startle|wary|cautious|nervous|scared|frighten(ed)? (easily|by)|lonely|weep|cr(ies|ying)|vigilant|sensitive)/i,
  fierce: /\b(feroci|fierce|violen|temper|aggressi|vicious|savage|rampag|anger|angry|furious|fury|brutal|merciless|destroy|rage|enrag|short-tempered|hostile|ruthless|berserk)/i,
  proud: /\b(proud|pride|noble|elegan|dignif|majest|haughty|regal|royal|beaut(y|iful)|vain|confiden|leader|king|queen|graceful|chivalr|honor)/i,
  gentle: /\b(gentle|kind(ly|-hearted|hearted)?\b(?! of)|friendly|peace|affection|caring|loyal|heal|comfort|docile|sooth|protects?|love[sd]? (its|people|humans)|devot|compassion|cares? for|good-natured|trust)/i,
  playful: /\b(playful|plays?|playing|games?|fun|curious|curiosity|cheerful|danc|frolic|energetic|lively|lov(es|ing) to|enjoys?|happ(y|ily)|amus|jump|bounc|romp|inquisitive|innocent)/i,
  hungry: /\b(appetite|glutton|devour|hungry|hunger|voracious|gobbl|eats?|eating|feasts?|food|berries|nectar|honey|swallows?|gorg|nibbl|munch|snack)/i,
  naughty: /\b(mischie|prank|tricks?|trickster|steals?|stole|thie[fv]|cunning|sly|scar(es?|ing) (people|humans|children)|deceiv|taunt|naughty|spooks?|startling|laugh|malicious|sinister|curse|teas(es?|ing)|snicker)/i,
  calm: /\b(calm|wise|wisdom|intelligen|meditat|quiet|motionless|stands? still|sits? still|patien|ancient|serene|silent|thought|contemplat|knowledge|never moves|rarely moves|tranquil|aloof)/i,
};
// "Puts its foes to sleep" says nothing about how it sleeps itself.
const ABOUT_OTHERS = /\b(to sleep|become sleepy|(seen|only) in sleep|make a sleeping|fall asleep|falls? asleep (to|when|if)|anyone|those who|its? (foes?|opponents?|enem(y|ies)|prey|victims?).{0,40}(asleep|sleep|drows)|sleeping (prey|people|children|foes|pokémon)|prey (to|is|falls?)|foes? (to|is|falls?)|puts? .{0,24}asleep|not (eat|sleep)|without (eating|sleeping)|never (sleeps?|eats?))/i;
const DOES: Record<Skill, RegExp> = {
  sing: /\b(sings?|singing|songs?|melod|lullab|chirps? (a|its)|music)/i,
  dance: /\b(danc(es?|ing|er)|rhythm)/i,
  dig: /\b(digs?|digging|burrow(s|ing)?|tunnels?|underground)\b/i,
  vanish: /\b(teleport|vanish|disappear|invisible|melts? into|slips? through|warps?)/i,
  spin: /\b(spin(s|ning)?|twirl|whirl)/i,
};
const ENMITY = /\b(rival|feud|enem(y|ies)|nemes|hostile|fight|fought|battle|clash|quarrel|squabbl|hate|grudge|war|turf|struggl|dispute|attack)/i;
const HUNT = /\b(prey|hunt|eats?|eating|feeds? on|devour|diet|favorite food|meal|gobbl|swallow|snatch|suck|nibbl|target)/i;
/** Named in passing, with nothing between the two of them. */
const PASSING = /\b(evol(ve|ution)|said to be|resembl|looks? like|similar|related|ancestor|than (a|an|the)\b|mistake|disguis|imitat|mimic|modeled|unlike|compare|called|named|same|variant|fossil|artificial)/i;

export const sentencesOf = (texts: string[]) => [...new Set(texts.flatMap((t) => t.replace(/\s+/g, " ").match(/[^.!?]+[.!?]+/g) ?? [t]).map((s) => s.trim()))].filter(Boolean);

/** How much each nature is in what is written about it. A word in many games' texts counts more, but not as many times over. */
export function readNatures(sentences: string[]): { nature: Nature; score: number; from: string }[] {
  return NATURES.map((nature) => {
    const said = sentences.filter((s) => WORDS[nature].test(s) && !((nature === "sleepy" || nature === "hungry") && ABOUT_OTHERS.test(s)));
    return { nature, score: Math.sqrt(said.length), from: said.sort((a, b) => a.length - b.length).find((s) => s.length > 34) ?? said[0] ?? "" };
  });
}
export const readSkills = (sentences: string[]): Skill[] => SKILLS.filter((skill) => sentences.some((s) => DOES[skill].test(s)));

/** What is between it and another Pokémon that is named in one of its sentences. */
export function readTie(sentence: string): "rivals" | "hunts" | "likes" | null {
  if (ENMITY.test(sentence)) return "rivals";
  if (HUNT.test(sentence)) return "hunts";
  return PASSING.test(sentence) ? null : "likes";
}

const GAITS: Record<string, Gait> = { ball: "hop", blob: "hop", heads: "hop", squiggle: "slither", fish: "flop", quadruped: "trot", armor: "walk", wings: "walk", "bug-wings": "float" };
export const gaitOf = (shape: string | undefined): Gait => GAITS[shape ?? ""] ?? "walk";

/** The flavour its kind of nature goes for, as with the natures in the games: the bold like it sour, the jolly sweet. */
export const BERRIES = { cheri: "spicy", chesto: "dry", pecha: "sweet", rawst: "bitter", aspear: "sour" } as const;
export type Berry = keyof typeof BERRIES;
const TASTE: Record<Nature, { loves: Berry; leaves: Berry }> = {
  fierce: { loves: "cheri", leaves: "rawst" }, naughty: { loves: "cheri", leaves: "aspear" }, calm: { loves: "chesto", leaves: "pecha" },
  sleepy: { loves: "chesto", leaves: "cheri" }, playful: { loves: "pecha", leaves: "chesto" }, shy: { loves: "pecha", leaves: "cheri" },
  gentle: { loves: "rawst", leaves: "aspear" }, proud: { loves: "aspear", leaves: "pecha" }, hungry: { loves: "aspear", leaves: "chesto" },
};
/** The hungry eat anything. */
export const tasteOf = (nature: Nature, berry: Berry): "loves" | "likes" | "leaves" =>
  TASTE[nature].loves === berry || nature === "hungry" ? "loves" : TASTE[nature].leaves === berry ? "leaves" : "likes";
