// Now and then a pack gives itself away as its cards are pulled out: a small spark on its edge, a soft sound, or both. Only when something
// good is in it that was a long time coming, or one of the very best.
import type { Pulls } from "./pulls";

export interface Sign { /** 3 for one of the very best. */ tier: 2 | 3; spark: boolean; sound: boolean }
/** So many good cards should have come by now, on average, before it counts as bad luck: three in ten people wait that long. */
const LONG = 1.2;
/** Even without a wait, one of the very best shows now and then. */
const ANYWAY = .4;
export function signOf({ best, was, random = Math.random }: { /** The best tier in the pack. */ best: number; /** How it went before it. */ was: Pick<Pulls, "owed" | "owedTop">; random?: () => number }): Sign | undefined {
  const top = best > 2, waited = Math.max(was.owed, top ? was.owedTop : 0);
  if (best < 2 || (!top && waited < LONG)) return;
  // The longer the wait, the likelier. Never certain: no spark doesn't mean there is nothing.
  if (random() >= Math.min(top ? .9 : .75, ANYWAY + Math.max(0, waited - LONG) * .2)) return;
  const how = random();
  return { tier: top ? 3 : 2, spark: how < .82, sound: how < .6 || how >= .82 };
}

/** One for each of the packs that are torn together, as the wait goes on from one to the next. */
export function signsOf({ bests, hope, hopeTop, was, random }: { bests: readonly number[]; /** Good cards a pack has on average, and of the very best. */ hope: number; hopeTop: number; was: Pick<Pulls, "owed" | "owedTop">; random?: () => number }): (Sign | undefined)[] {
  let { owed, owedTop } = was;
  return bests.map((best) => {
    const sign = signOf({ best, was: { owed, owedTop }, random });
    owed = best > 1 ? 0 : owed + hope;
    owedTop = best > 2 ? 0 : owedTop + hopeTop;
    return sign;
  });
}
