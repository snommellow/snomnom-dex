// Item pictures from the games, for the tabs, stats and evolutions of an opened book.
export const itemIconUrl = (item: string) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${item}.png`;

// A Potion for HP, and for the rest the vitamin that raises that stat in the games.
export const STAT_ITEM: Record<string, string> = {
  "HP": "potion", "Attack": "protein", "Defense": "iron", "Sp. Atk": "calcium", "Special": "calcium", "Sp. Def": "zinc", "Speed": "carbos",
};

const EVOLUTION_ITEMS = [
  "thunder-stone", "moon-stone", "fire-stone", "leaf-stone", "sun-stone", "water-stone", "ice-stone", "shiny-stone", "dusk-stone",
  "dawn-stone", "oval-stone", "metal-coat", "protector", "dragon-scale", "black-augurite", "electirizer", "magmarizer", "dubious-disc",
  "razor-fang", "razor-claw", "peat-block", "prism-scale", "reaper-cloth", "deep-sea-tooth", "deep-sea-scale", "sachet",
  "whipped-dream", "tart-apple", "sweet-apple", "syrupy-apple", "cracked-pot", "chipped-pot", "metal-alloy", "scroll-of-darkness",
  "scroll-of-waters", "auspicious-armor", "malicious-armor", "gimmighoul-coin", "unremarkable-teacup", "masterpiece-teacup", "meltan-candy",
];
// Where the method doesn't spell the item the way its picture is named, or names none.
const EVOLUTION_HINTS: [RegExp, string][] = [
  [/king's rock/i, "kings-rock"], [/upgrade/i, "up-grade"], [/leader's crest/i, "leaders-crest"], [/a sweet\b/i, "strawberry-sweet"],
  [/poké ball/i, "poke-ball"], [/friendship/i, "soothe-bell"], [/^trade\b/i, "linking-cord"], [/^level (up|\d)/i, "rare-candy"],
];

// The items to show beside "Use Fire Stone", "Trade holding Metal Coat", "Level 36"…
export function evolutionItems(method: string): string[] {
  const text = method.toLowerCase();
  const named = EVOLUTION_ITEMS.filter((item) => text.includes(item.replaceAll("-", " ")));
  if (named.length) return named;
  const hint = EVOLUTION_HINTS.find(([words]) => words.test(method));
  return hint ? [hint[1]] : [];
}
