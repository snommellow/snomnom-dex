// Which weather there is where a set is sold, and which one comes with a card. Worked out from the name of the set and from types, so a new set has one too.

export type Sky = "rain" | "storm" | "snow" | "leaves" | "petals" | "sun" | "sand" | "embers" | "mist" | "aurora" | "bubbles";
/** What a Pokémon of that type brings along. */
export const SKY_OF: Record<string, Sky> = {
  water: "bubbles", electric: "storm", ice: "snow", grass: "leaves", bug: "leaves", fairy: "petals", fire: "embers", ground: "sand", rock: "sand", ghost: "mist", dark: "mist", poison: "mist", psychic: "aurora", dragon: "aurora", steel: "aurora", flying: "sun", normal: "sun", fighting: "sand",
};
/** The same out in the open, where nobody stands under water. */
const outside = (sky: Sky): Sky => (sky === "bubbles" ? "rain" : sky);
/** Names that say it themselves, the clearest first. */
const SAID: [RegExp, Sky][] = [
  [/sandstorm/i, "sand"],
  [/storm|thunder|spark|lightning|surg|voltage|electr/i, "storm"], [/frost|\bice\b|icy|glaci|snow|chill|winter|freez|blizzard/i, "snow"], [/flame|\bfire|blaz|inferno|burn|magma|ember|obsidian|heat|scorch/i, "embers"], [/ocean|\bsea|tide|\bwater|aqua(?!polis)|\brain|splash/i, "rain"],
  [/sand|desert|dust|fossil|ruin|ancient|primal/i, "sand"], [/jungle|forest|leaf|verdant|emerald|wild|island|grove/i, "leaves"], [/dark|shadow|phantom|ghost|night|fog|haunt|lost|rocket|masquerade|unseen|forbidden/i, "mist"],
  [/cosmic|cosmos|(?<!black )\bstar(?!ter)|celest|galac|astral|space|aurora|lunala|moon|solar|dream|legend|\bneo\b|prism|destin|mirage/i, "aurora"], [/\bheart|love|blossom|flower|spring|fairy|garden|festiv|celebrat|anniversar|first partner/i, "petals"],
];
/** Fits the name of the set; else the first type its mascot has; else the sun shines. */
export function skyOfSet(name: string, types: string[] = []): Sky {
  return SAID.find(([says]) => says.test(name))?.[1] ?? outside(types.map((t) => SKY_OF[t]).find(Boolean) ?? "sun");
}
/** What breaks loose with a card: what its Pokémon is made of. Normal and Flying only count when there is nothing else. */
export function skyOfCard(types: string[] = []): Sky {
  const clear = types.filter((t) => t !== "normal" && t !== "flying");
  return SKY_OF[clear[0] ?? types[0]] ?? "sun";
}
/** How hard it breaks loose, by how good the card is. */
export const gustOf = (tier: number) => [0, .5, .8, 1][Math.max(0, Math.min(3, tier))];
