// Which show each card has (lib/cardShow.ts), for the page to fetch. One with a movie of its own (components/movies) has that instead. Read when the site is built.
import { cardActs } from "./cardActs";
import { SMALL, type Shows } from "./cardShow";

export function cardShows(): Shows {
  return Object.fromEntries([...cardActs()].flatMap(([set, all]) => {
  const own = all.flatMap(({ number, rare, act, who, nth }): [string, Shows[string][string]][] => (!act ? [] : [[number, { kind: act === "film" ? SMALL : act, ...(nth === undefined ? {} : { nth }), ...(who.length ? { who: who.map(({ id, look }) => [id, look]) } : {}), ...(rare ? { rare } : {}) }]]));
  return own.length ? [[set, Object.fromEntries(own)]] : [];
}));
}
