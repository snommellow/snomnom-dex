// What the market gives for a card. All of it goes by how many packs it takes to pull that very card, never by what its rarity is called, so a rarity nobody has heard of yet needs nothing new.
/** Of what it costs that day, while nobody has sold it of late. */
export const FULL = .75;
/** So much of what is missing is still missing a day later: it comes back by itself, all of it, but slowly. */
const LEFT = .75;
/** … and so much after every card that is pulled. Ten packs bring back nearly all of it, more than five days of waiting: whoever plays on is never made to wait, and earns as much as if nothing had dropped. */
const PULLED = .98;
const upTo = (x: number, from: number, to: number) => from + (to - from) * Math.min(1, Math.max(0, x));
/** 0 for one in every pack, 1 from one in forty packs on. */
const hard = (odds: number) => Math.log10(Math.max(1, odds)) / Math.log10(40);
/** However many of a card are sold, it never brings less than this part: 15% for one in every third pack or more, 30% for one in forty packs. Together with UP (lib/priceLists.ts) even whoever opens nothing but one set for weeks and sells only doubles gets more than the packs cost. */
export const floorOf = (odds: number) => upTo(Math.log(Math.max(1, odds) / 3) / Math.log(40 / 3), .15, .3);
/** The first few doubles hardly change a thing, so that a young collection can pay for its packs. It is the big pile of the same card that brings less and less: each one sold takes the next of it so far towards the least, and the further down it is the faster. */
export const stepOf = (rate: number, odds: number) => Math.min(.7, upTo(hard(odds), .018, .045) + 2 * (FULL - rate) / (FULL - floorOf(odds)));
/** After so many days. */
export const rested = (rate: number, days: number) => FULL - (FULL - rate) * LEFT ** Math.max(0, days);
/** After so many cards were pulled. */
export const played = (rate: number, cards: number) => FULL - (FULL - rate) * PULLED ** cards;
