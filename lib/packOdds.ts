// How often each kind of card turns up in a printed booster pack. None of it is official for these: it is what people counted.
//  - 1999 to 2019, for a box of 36 packs: "The English Pokémon card rarity guide", elitefourum.com/t/39762
//  - Sun & Moon to Shining Fates, in a hundred packs: "Pull Rates in Sun & Moon - Sword & Shield Sets", elitefourum.com/t/25220
//  - from Evolving Skies on, one in so many packs: TCGplayer's openings, set by set
/** Kinds that take the place of the rare one, and those that take the place of the reverse one, in shares of a hundred packs. */
export interface SetOdds { rare?: Record<string, number>; reverse?: Record<string, number>; holo?: number }

const box = (all: Record<string, number>) => Object.fromEntries(Object.entries(all).map(([k, n]) => [k, (n / 36) * 100]));
const old = (holo: number, rare: Record<string, number> = {}, reverse: Record<string, number> = {}): SetOdds => ({ holo: (holo / 36) * 100, rare: box(rare), reverse: box(reverse) });
/** Sun & Moon: a holo, a GX or better in every third pack. */
const sm = (gx: number, full: number, rainbow: number, secret: number, reverse: Record<string, number> = {}): SetOdds => ({ holo: Math.max(5, 100 / 3 - gx - full - rainbow - secret), rare: { "Ultra Rare": gx, "Full Art": full, "Rainbow Rare": rainbow, "Secret Rare": secret }, reverse });
/** Sword & Shield: in two of five. */
const swsh = (v: number, vmax: number, full: number, secret: number, reverse: Record<string, number> = {}): SetOdds => ({ holo: 40 - v - vmax - full - secret, rare: { "Ultra Rare": v, VMAX: vmax, "Full Art": full, "Secret Rare": secret }, reverse });
const later = (reverse: Record<string, number> = {}) => swsh(12.7, 3.8, 3.7, 2.1, reverse);
/** One in so many packs. */
const one = (double: number, ultra: number, illustration: number, special: number, top: Record<string, number> = {}): SetOdds => ({
  rare: { "Double Rare": 100 / double, "Ultra Rare": 100 / ultra },
  reverse: { ...(illustration ? { "Illustration Rare": 100 / illustration } : {}), "Special Illustration Rare": 100 / special, ...Object.fromEntries(Object.entries(top).map(([k, n]) => [k, 100 / n])) },
});
const hyper = (n: number, ace?: number) => ({ "Hyper Rare": n, ...(ace ? { "ACE SPEC Rare": ace } : {}) });

export const ODDS: Record<string, SetOdds> = {
  base5: old(11.3, { "Secret Rare": 0.7 }), neo3: old(10.7, { "Secret Rare": 1.3 }), neo4: old(9, { "Secret Rare": 3 }),
  // As scarce as the holos they were printed among.
  ecard2: old(11, { "Secret Rare": 1 }), ecard3: old(10, { "Secret Rare": 2 }),
  ex1: old(6, { "Ultra Rare": 6 }), ex2: old(6, { "Ultra Rare": 6 }), ex3: old(4.8, { "Ultra Rare": 6, "Secret Rare": 1.2 }),
  ex4: old(9, { "Ultra Rare": 3 }), ex5: old(9, { "Ultra Rare": 3 }), ex6: old(9, { "Ultra Rare": 3 }), ex7: old(8.7, { "Ultra Rare": 2.7, "Gold Star": 0.33 }), ex8: old(9, { "Ultra Rare": 2.7, "Gold Star": 0.33 }),
  ex9: old(9, { "Ultra Rare": 3 }), ex10: old(9, { "Ultra Rare": 2.7, "Gold Star": 0.33 }, { Unown: 7 }), ex11: old(9, { "Ultra Rare": 2.7, "Gold Star": 0.33 }), ex12: old(9, { "Ultra Rare": 2.7, "Gold Star": 0.33 }),
  ex13: old(9, { "Ultra Rare": 2.7, "Gold Star": 0.33 }), ex14: old(8.7, { "Ultra Rare": 3, "Gold Star": 0.25 }), ex15: old(9, { "Ultra Rare": 2.7, "Gold Star": 0.33 }), ex16: old(8.6, { "Ultra Rare": 3, "Gold Star": 0.45 }),
  dp1: old(11, { "Ultra Rare": 1 }), dp2: old(11, { "Ultra Rare": 1 }), dp3: old(11.5, { "Ultra Rare": 0.5 }), dp4: old(11, { "Ultra Rare": 1 }), dp5: old(11, { "Ultra Rare": 1 }), dp6: old(10, { "Ultra Rare": 2 }),
  dp7: old(9, { "Ultra Rare": 2, "Secret Rare": 1 }, { "Shiny Holo Rare": 0.9 }), pl1: old(9, { "Ultra Rare": 2, "Secret Rare": 1 }, { "Shiny Holo Rare": 0.9 }),
  pl2: old(9, { "Ultra Rare": 2, "Secret Rare": 1 }, { Rotom: 2 }), pl3: old(7.5, { "Ultra Rare": 3.5, "Secret Rare": 1 }, { "Shiny Holo Rare": 0.9 }), pl4: old(9, { "Ultra Rare": 3 }, { Arceus: 9, "Shiny Holo Rare": 0.67 }),
  hgss1: old(8.5, { LEGEND: 3, "Alph Lithograph": 0.5 }, { "Ultra Rare": 6 }), hgss2: old(8.8, { LEGEND: 3, "Alph Lithograph": 0.17 }, { "Ultra Rare": 5 }),
  hgss3: old(9.3, { LEGEND: 2.5, "Alph Lithograph": 0.17 }, { "Ultra Rare": 5 }), hgss4: old(9.3, { LEGEND: 2.5, "Alph Lithograph": 0.17 }, { "Ultra Rare": 5 }), col1: old(12, {}, { "Shiny Holo Rare": 2 }),
  bw1: old(9.5, { "Full Art": 2, "Secret Rare": 0.5 }), bw2: old(10, { "Full Art": 2 }), bw3: old(9.5, { "Full Art": 2, "Secret Rare": 0.5 }),
  bw4: old(8.7, { "Ultra Rare": 2, "Full Art": 1, "Secret Rare": 0.33 }), bw5: old(8.7, { "Ultra Rare": 2, "Full Art": 1, "Secret Rare": 0.33 }), bw6: old(8.7, { "Ultra Rare": 2, "Full Art": 1, "Secret Rare": 0.33 }),
  bw7: old(8.2, { "Ultra Rare": 2, "Full Art": 1.5, "Secret Rare": 0.33 }, { "Rare Ace": 2 }), bw8: old(8, { "Ultra Rare": 2.67, "Full Art": 0.83, "Secret Rare": 0.5 }, { "Rare Ace": 1.5 }),
  bw9: old(8.3, { "Ultra Rare": 2, "Full Art": 1.33, "Secret Rare": 0.33 }, { "Rare Ace": 1 }), bw10: old(8.7, { "Ultra Rare": 2, "Full Art": 1, "Secret Rare": 0.32 }, { "Rare Ace": 1.5 }),
  xy1: old(8.4, { "Ultra Rare": 3, "Full Art": 1 }), xy2: old(7.1, { "Ultra Rare": 3.2, "Full Art": 1.4, "Secret Rare": 0.33 }), xy3: old(7.1, { "Ultra Rare": 3.2, "Full Art": 1.4, "Secret Rare": 0.33 }), xy4: old(7, { "Ultra Rare": 3.2, "Full Art": 1.5, "Secret Rare": 0.33 }),
  xy5: old(5.6, { "Ultra Rare": 4, "Full Art": 2.1, "Secret Rare": 0.29 }), xy6: old(5.6, { "Ultra Rare": 4, "Full Art": 2.1, "Secret Rare": 0.29 }), xy7: old(5.6, { "Ultra Rare": 4, "Full Art": 2.1, "Secret Rare": 0.29 }),
  xy8: old(6.4, { "Ultra Rare": 3.2, "Full Art": 2.1, "Secret Rare": 0.3 }, { "Rare BREAK": 2.8 }), xy9: old(6, { "Ultra Rare": 3.6, "Full Art": 2.1, "Secret Rare": 0.3 }, { "Rare BREAK": 2.4 }),
  xy10: old(6, { "Ultra Rare": 3.6, "Full Art": 2.1, "Secret Rare": 0.3 }, { "Rare BREAK": 2.4 }), xy11: old(6, { "Ultra Rare": 3.6, "Full Art": 2.1, "Secret Rare": 0.3 }, { "Rare BREAK": 2.4 }), xy12: old(5.2, { "Ultra Rare": 4.4, "Full Art": 1.8, "Secret Rare": 0.6 }, { "Rare BREAK": 2 }),
  sm1: sm(11.15, 4.22, 1.47, 0.81), sm2: sm(11.11, 3.59, 1.29, 0.81), sm3: sm(10.95, 3.93, 1.59, 0.95), "sm3.5": sm(11.85, 3.97, 1.5, 0.91, { "Shiny Holo Rare": 8.72 }), sm4: sm(8.3, 4.44, 1.11, 1.11),
  sm5: sm(8, 4.3, 1.49, 0.78, { "Prism Rare": 8.72 }), sm6: sm(7.44, 3.56, 1.34, 0.71, { "Prism Rare": 7.91 }), sm7: sm(10.34, 3.78, 1.22, 0.88, { "Prism Rare": 5.47 }), "sm7.5": sm(15.42, 6.94, 2.31, 0.77, { "Prism Rare": 10.8 }),
  sm8: sm(10.28, 4.4, 1.33, 1.02, { "Prism Rare": 12.17 }), sm9: sm(9.29, 4.82, 1.03, 0.69, { "Prism Rare": 5.96 }), sm10: sm(9.88, 4.12, 1.39, 0.9), sm11: sm(12.72, 4.36, 1.44, 0.9),
  sm115: sm(15.06, 4.87, 1.71, 1.77, { "+": 21.2, "+ex": 10.19 }), sm12: { ...sm(11.93, 3.67, 1.5, 0), reverse: { "Secret Rare": 11 } },
  swsh1: swsh(14.2, 2.2, 3.74, 2.14), swsh2: swsh(12.65, 3.4, 3.76, 2.45), swsh3: swsh(12.58, 3.85, 3.85, 2.06), "swsh3.5": swsh(15.73, 3.55, 5.39, 2.89), swsh4: swsh(12.7, 4.29, 3.97, 2.38, { "Amazing Rare": 5.71 }),
  "swsh4.5": swsh(10.84, 5.44, 3.25, 2.1, { "Amazing Rare": 5.76, "+": 22.73, "+ex": 8.96 }), swsh5: later(), swsh6: later(), swsh7: later(), swsh8: later(),
  swsh9: later({ "+": 8.3, "+ex": 4.35 }), swsh10: later({ "Radiant Rare": 5, "+": 8.3, "+ex": 4 }), swsh11: later({ "Radiant Rare": 5, "+": 8.3, "+ex": 4 }), swsh12: later({ "Radiant Rare": 5, "+": 8.3, "+ex": 3.93 }),
  sv01: one(7, 15, 13, 32, hyper(54)), sv02: one(7, 13, 13, 32, hyper(42)), sv03: one(7, 15, 13, 32, hyper(54)), "sv03.5": one(8, 16, 12, 32, hyper(51)), sv04: one(6, 15, 13, 47, hyper(82)),
  "sv04.5": one(6, 15, 14, 58, { "Hyper Rare": 62, "Shiny Rare": 4, "Shiny Ultra Rare": 13 }), sv05: one(6, 15, 13, 86, hyper(139, 20)), sv06: one(6, 15, 13, 86, hyper(146, 20)), sv07: one(6, 15, 13, 90, hyper(137, 20)), sv08: one(6, 15, 13, 87, hyper(188, 20)),
  "sv08.5": one(6, 13, 0, 45, hyper(179, 21)), sv09: one(5, 15, 12, 86, hyper(137)), sv10: one(5, 16, 12, 94, hyper(149)), "sv10.5b": one(4.8, 18, 6, 83, { "Black White Rare": 496 }), "sv10.5w": one(4.8, 18, 6, 83, { "Black White Rare": 496 }),
  me01: one(5, 12, 9, 101, { "Mega Hyper Rare": 1260 }), me02: one(5, 12, 9, 80, { "Mega Hyper Rare": 1260 }), "me02.5": one(5, 21, 9, 70, { "Mega Hyper Rare": 540, "Mega Attack Rare": 29 }),
  me03: one(5, 12, 9, 81, { "Mega Hyper Rare": 1786 }), me04: one(5, 12, 9, 83, { "Mega Hyper Rare": 956 }), me05: one(5, 12, 9, 80, { "Mega Hyper Rare": 1081 }),
};
/** A printed set too new to have been counted, or one nobody did, goes by those round it. */
export const LIKE: Record<string, SetOdds> = {
  "swsh12.5": later({ "Radiant Rare": 5, "+": 12, "+ex": 14 }), "swsh10.5": later({ "Radiant Rare": 5 }),
  sv: one(6, 15, 13, 86, hyper(140, 20)), me: one(5, 12, 9, 82, { "Mega Hyper Rare": 1050, "Mega Attack Rare": 29 }),
};
/** Before 2003 every third pack had a holo; so it goes for what isn't listed here. */
export const PLAIN_ODDS = old(12);
