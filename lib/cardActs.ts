// What every special card of every set does when it turns up (the rules are in lib/cardShow.ts), and who is on it. Read when the site is built.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cardBooks } from "./cardBooks";
import { actOf, type Act, type CardFacts } from "./cardShow";
import { lookNumbers } from "./cast";
import { cardKey } from "./fullArtCards";
import { plainName } from "./mascot";
import { fullArt } from "./sceneryKeys";
import type { TcgPrices } from "./tcgPrices";
import { faceOfSet, pictureAt, rareName, withPicture, type TcgSets } from "./tcgSets";

export interface Someone { id: number; look: number; name: string }
export interface Actor { number: string; name: string; rare: string; act: Act; /** One, or two and more on a tag team. */ who: Someone[]; /** The trainer it is about, as they are named in lib/trainer-pages.json. */ person?: string; /** Its place among the best five of its set, from 0. */ nth?: number }
const BEST = 5;
/** Who goes by another name on some cards. */
const ALIAS: Record<string, string> = { Cassiopeia: "Penny" };
let made: Map<string, Actor[]> | undefined;
export function cardActs(): Map<string, Actor[]> {
  if (made) return made;
  const read = (file: string) => JSON.parse(readFileSync(join(process.cwd(), "lib", file), "utf-8"));
  const { sets } = read("tcg-sets.json") as TcgSets, prices = (read("tcg-prices.json") as TcgPrices).sets, bookOf = cardBooks(), looks = lookNumbers(), full = fullArt();
  const whoOn = (name: string): Someone[] => plainName(name).split(/ & /).flatMap((one) => { const id = bookOf(one); return typeof id === "number" && id ? [{ id, look: looks[one] ?? id, name: one }] : []; });
  const people = read("trainer-pages.json") as Record<string, unknown>;
  const personOn = (name: string) => { const one = name.replace(/['’]s .*$/, "").trim(), own = ALIAS[one] ?? one; return people[own] ? own : undefined; };
  return made = new Map(sets.map((s) => {
    const own = prices[s.id], rare = s.cards.map(([n]) => rareName(own?.rare[n]) ?? own?.rare[n] ?? ""), ranks = faceOfSet(s, own, bookOf).best.slice(0, BEST).map((r) => r[0]), best = new Set(ranks), seen = new Set<string>(), last = rare.findLastIndex((r) => !/ultra|secret|rainbow|hyper/i.test(r));
    const facts = s.cards.map((c, i): CardFacts => {
      const twin = (j: number) => s.cards[j]?.[1] === c[1] && rare[j] === rare[i], url = pictureAt(s, withPicture(c, own, s.id), true), again = seen.has(c[1]) || (last >= 0 && i > last);
      seen.add(c[1]);
      return { number: c[0], name: c[1], rare: rare[i], day: s.day, best: best.has(c[0]), full: !!url && full.has(cardKey(url)), again, second: twin(i - 1), first: twin(i + 1) };
    });
    const acts = facts.map(actOf);
    // None among its best that has a film: then it is the dearest of its illustrations.
    if (!acts.includes("film")) {
      const dearest = facts.map((f, i) => ({ i, price: own?.cards[f.number] ?? 0, act: actOf({ ...f, best: true, spare: true }) })).filter((x) => x.act === "film").sort((a, b) => b.price - a.price || a.i - b.i)[0];
      if (dearest) acts[dearest.i] = "film";
    }
    return [s.id, s.cards.flatMap(([number, name], i) => (acts[i] ? [{ number, name, rare: rare[i], act: acts[i], who: whoOn(name), ...(whoOn(name).length ? {} : { person: personOn(name) }), ...(best.has(number) ? { nth: ranks.indexOf(number) } : {}) }] : []))];
  }));
}
