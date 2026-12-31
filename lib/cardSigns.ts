// Every rarity has its own way to turn up. Which one goes by what is printed on a card: its rarity, and what its name ends in.
// How they look is in components/cardSigns.ts.
export const SIGNS = ["holo", "promo", "shining", "ex", "goldstar", "level", "prime", "legend", "ace", "break", "gx", "prism", "v", "vmax", "vstar", "radiant", "amazing", "double", "silver", "bloom", "gallery", "super", "clash", "bolt", "classic", "beyond", "best", "bigex", "mono", "future", "mega", "shiny", "shinier", "crown", "gold", "rainbow", "lines", "secret"] as const;
export type Sign = (typeof SIGNS)[number];
export interface Printed { name: string; rare?: string; /** When its set came out. */ day: string; /** One of its set's best five. */ best?: boolean }
export function signOf({ name, rare = "", day, best }: Printed): Sign | undefined {
  const is = (re: RegExp) => re.test(rare), ends = (re: RegExp) => re.test(name);
  if (is(/crown/i)) return "crown";
  if (is(/double shiny|shiny ultra/i)) return "shinier";
  if (is(/shiny/i)) return "shiny";
  if (is(/black white/i)) return "mono";
  if (is(/futuristic/i)) return "future";
  if (is(/mega hyper/i)) return "mega";
  if (is(/hyper/i)) return "gold";
  if (is(/rainbow/i)) return "rainbow";
  if (is(/rgb/i)) return "lines";
  if (is(/classic collection/i)) return "classic";
  if (is(/amazing/i)) return "amazing";
  if (is(/mega attack/i)) return "clash";
  if (is(/pikachu/i)) return "bolt";
  if (is(/ace/i)) return "ace";
  if (ends(/ LEGEND$/)) return "legend";
  if (ends(/ LV\.X$/)) return "level";
  if (ends(/ BREAK$/)) return "break";
  if (ends(/ (◇|Prism Star)$/) || is(/prism/i)) return "prism";
  if (ends(/ (☆|★)( δ)?$/)) return "goldstar";
  if (ends(/^Radiant /)) return "radiant";
  if (ends(/^Shining /)) return "shining";
  if (is(/^(Special Illustration|Special Art) Rare$/)) return "gallery";
  if (is(/^(Illustration|Art) Rare$/)) return "bloom";
  // Only the app has these.
  if (is(/^Super Rare$/)) return "super";
  if (is(/^Secret Rare$/)) return "beyond";
  if (ends(/ VMAX$/)) return "vmax";
  if (ends(/ VSTAR$/)) return "vstar";
  if (ends(/ V(-UNION)?$/) && day > "2019-06") return "v";
  if (ends(/[ -]GX$/)) return "gx";
  if (is(/^Ultra Rare$/) && day > "2010-01" && day < "2011-04") return "prime";
  if (is(/^Double Rare$/)) return "double";
  // The first ones were written small, those of Black & White large.
  if (ends(/[ -]EX$/)) return "bigex";
  if (ends(/[ -]ex( δ)?$/)) return "ex";
  if (is(/^Ultra Rare$/)) return "silver";
  if (is(/holo/i)) return "holo";
  if (is(/promo/i)) return best ? "promo" : undefined;
  return best ? "best" : undefined;
}
