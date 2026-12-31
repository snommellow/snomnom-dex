// What is said of a Pokémon when you touch it in alive mode, in the manner of the one that walks behind you in the games.
import type { Nature } from "./characters";

export const NATURE_NAME: Record<Nature, string> = {
  sleepy: "Sleepy", shy: "Shy", fierce: "Fierce", proud: "Proud", gentle: "Gentle", playful: "Playful", hungry: "Always hungry", naughty: "Mischievous", calm: "Calm",
};
const STRANGER: Record<Nature, string[]> = {
  sleepy: ["{n} can barely keep its eyes open.", "{n} looks at you, and yawns."], shy: ["{n} jumps back. Go easy on it.", "{n} isn’t sure about you yet."],
  fierce: ["{n} doesn’t like being touched!", "{n} is showing off how strong it is."], proud: ["{n} looks the other way.", "{n} acts as if it didn’t notice."],
  gentle: ["{n} is happy to see you.", "{n} leans into your hand."], playful: ["{n} wants to play!", "{n} can’t stand still."],
  hungry: ["{n} checks your hand for berries.", "{n} would like a snack."], naughty: ["{n} is up to something.", "{n} is trying not to laugh."], calm: ["{n} looks at you quietly.", "{n} seems deep in thought."],
};
const FRIEND: Record<Nature, string> = {
  sleepy: "{n} dozes better with you around.", shy: "{n} has stopped hiding from you!", fierce: "{n} pretends not to like it. It does.", proud: "{n} lets you pet it. That is an honor.",
  gentle: "{n} won’t leave your side.", playful: "{n} is jumping for joy!", hungry: "{n} likes you even more than berries. Almost.", naughty: "{n} saves its best tricks for you.", calm: "{n} is at peace next to you.",
};
/** `fond` grows with every pat and every berry. */
export function lineFor(name: string, nature: Nature, fond: number, slept: boolean, turn = 0): string {
  const line = slept ? "{n} was fast asleep." : fond >= 3 ? FRIEND[nature] : STRANGER[nature][turn % STRANGER[nature].length];
  return line.replace("{n}", name);
}
