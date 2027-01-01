// What the till would like to have on top, in Creative: struck out, for everything is free there. Each time another few of them.

/** What it is for, and how much: so many dollars, or this part of what the packs come to. */
export interface Fee { name: string; flat?: number; part?: number }
const flat = (flat: number, ...names: string[]): Fee[] => names.map((name) => ({ name, flat }));
const part = (part: number, ...names: string[]): Fee[] => names.map((name) => ({ name, part }));
export const FEES: Fee[] = [
  // Those who would take it.
  ...part(.25, "Team Rocket fee", "Team Skull “protection”", "Giovanni’s cut"),
  ...part(.1, "Meowth’s handling fee", "Gholdengo’s gold tax", "Devon Corporation tax", "Silph Co. licence"),
  ...flat(19.99, "Team Rocket’s balloon repair", "Jessie’s hair spray", "James’s bottle cap fund", "Team Magma land tax", "Team Aqua water bill", "Team Galactic space fee", "Team Plasma donation", "Team Flare stylist", "Team Star membership", "Team Yell noise fee"),
  ...flat(9.99, "Prepare-for-trouble fee", "Make-it-double fee", "Blasting-off-again insurance"),
  // Getting it here.
  ...flat(4.99, "Delivery by Delibird", "Pelipper airmail", "Dragonite express", "Rotom Bike rental", "Lapras ferry ticket", "Corviknight taxi", "Abra teleport fee", "Magnet Train ticket", "Repel for the cave", "Flash for the dark tunnel"),
  ...flat(12.5, "Waking the Snorlax on the road", "Removing a Sudowoodo", "Cutting down one small tree", "Pushing a boulder back", "Zubat encounters, 47 of them", "Detour around Mt. Moon", "A lemonade for the guard", "Moving the truck by the S.S. Anne", "Bike voucher, never used"),
  // What went wrong.
  ...flat(7.77, "Pikachu chewed the cables", "Charizard burned the receipt", "Gengar hid the change", "Psyduck’s headache pills", "Jigglypuff drew on the box", "Voltorb mistaken for a ball", "Electrode damage", "Mimikyu costume repair", "Slowpoke, paid by the hour", "Ditto posed as the cashier", "Sableye ate the gems", "Trubbish clean-up", "Muk on the counter", "Snorlax ate the lunch", "Spinda wrapped it crooked", "Wobbuffet insisted", "Gulpin swallowed the coupon", "Morpeko is hungry again", "Bidoof gnawed on the shelf", "Yamper fetched the wrong bag", "Koffing air freshener", "Loudred shouted the price"),
  // Services.
  ...flat(3.5, "Machamp carried it", "Chansey packed it with care", "Kangaskhan’s pouch rental", "Porygon computer time", "Smeargle painted the bag", "Alakazam did the maths", "Ludicolo’s dance", "Chatot read out the total", "Klefki held the keys", "Rotom ran the till", "Minccino dusted the packs", "Comfey gift ribbon", "Spinarak tied the string", "Audino listened to you"),
  ...flat(2.25, "Oak’s words of advice", "Nurse Joy’s smile", "Officer Jenny’s parking ticket", "Brock’s jelly doughnuts", "Youngster Joey’s phone bill", "Mom’s savings plan", "Bill’s PC storage", "Move Tutor’s Heart Scale", "Name Rater’s opinion", "Day Care, one step", "Fan Club chairman’s story", "Your rival smelled you later"),
  // Out of reach.
  ...flat(500, "The Magikarp salesman", "Premier Ball, just the one", "Shiny Charm polish", "Old Amber appraisal", "Nugget Bridge toll"),
  ...flat(9999.99, "One bicycle", "Master Ball insurance", "Arceus’s blessing", "Mewtwo’s silence", "Space-time repair by Dialga"),
];
/** So many different ones, out of the whole list. */
export function someFees(n: number, random: () => number = Math.random): Fee[] {
  const left = [...FEES];
  return Array.from({ length: Math.min(n, left.length) }, () => left.splice(Math.floor(random() * left.length), 1)[0]);
}
/** What it comes to with packs for so much. */
export const feeOf = (fee: Fee, sum: number, /** So much is a dollar. */ rate = 1) => Math.round((fee.flat !== undefined ? fee.flat * rate : sum * (fee.part ?? 0)) * 100) / 100;
