// Which Pokémon keep themselves in the air. Types and abilities settle most of them, so new Pokémon
// need no upkeep; the two lists are the ones that rule gets wrong.
const ON_FOOT = new Set(["doduo", "dodrio", "gyarados", "delibird", "archen", "vullaby", "hawlucha", "rowlet", "rookidee", "carnivine", "eelektross"]);
const AFLOAT = new Set([
  "beedrill", "venomoth", "magnemite", "magneton", "magnezone", "mewtwo", "mew", "porygon-z", "celebi", "jirachi", "beldum", "metang",
  "volbeat", "illumise", "shuppet", "banette", "deoxys-normal", "giratina-altered", "darkrai", "yamask", "klink", "klang", "klinklang",
  "solosis", "duosion", "reuniclus", "chandelure", "volcarona", "reshiram", "zekrom", "honedge", "doublade", "aegislash-shield",
  "spritzee", "klefki", "hoopa", "cutiefly", "ribombee", "comfey", "cosmog", "cosmoem", "lunala", "nihilego", "poipole", "naganadel",
  "tapu-koko", "tapu-lele", "tapu-bulu", "tapu-fini", "frosmoth", "dreepy", "drakloak", "dragapult", "sinistea", "polteageist",
  "eternatus", "flutter-mane", "iron-moth",
]);

export function canFly(p: { name: string; types: string[]; abilities?: { name: string }[] }): boolean {
  if (ON_FOOT.has(p.name)) return false;
  return AFLOAT.has(p.name) || p.types.includes("flying") || !!p.abilities?.some((a) => a.name === "levitate");
}
