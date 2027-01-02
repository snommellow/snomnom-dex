// Which prices the TCG Dex and the binder show: today's, those of back then, or Pokédollars. Remembered on this device.
import { account, MONEY } from "./account";
import { asToday, type DayList } from "./market";
import type { Listed, PriceList } from "./priceLists";
import { money, type Told, type SetFace, type SetRow } from "./tcgSets";

export type When = "now" | "then";
export interface PriceMode { coins: boolean; /** In Creative: the prices of Adventure, or real ones told in Pokédollars. Nothing for dollars. */ told?: Told; cards: When; packs: When }
export const USUAL: PriceMode = { coins: false, cards: "now", packs: "now" };
/** What is shown instead of today's prices, with nothing where those stay. */
export interface Shown { coins: boolean; told?: Told; cards?: DayList; packs?: PriceList }
interface State { mode: PriceMode; shown: Shown | null }

const KEYS = { coins: MONEY, told: "snomnom-price-money", cards: "snomnom-price-cards", packs: "snomnom-price-packs" };
const FIRST: State = { mode: USUAL, shown: null };
const listeners = new Set<() => void>(), lists = new Map<string, Promise<PriceList>>();
let now: State | undefined, asked = 0;
/** Runs before anything is drawn: whoever plays in Adventure never sees the bar of Creative and its dollars first. What they stand in stays empty until `show` (app/globals.css). */
export const WAIT_SCRIPT = `try{if(localStorage.getItem("${MONEY}")==="coins"||localStorage.getItem("snomnom-price-money")==="game")document.documentElement.dataset.waits=""}catch(e){}`;
const ready = () => { if (typeof document !== "undefined") delete document.documentElement.dataset.waits; };
/** The last prices that came are kept here, for a day when they don't. */
const SHELF = "snomnom-prices";
const keep = async (url: string, r: Response) => { try { await (await caches.open(SHELF)).put(url, r); } catch { /* not kept then */ } };
const kept = async (url: string) => { try { return await (await (await caches.open(SHELF)).match(url))?.json() as PriceList | undefined; } catch { return undefined; } };
const listOf = (name: "then" | "coins") => {
  let it = lists.get(name);
  if (!it) {
    const url = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/tcg-sets/${name}.json`;
    it = fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); void keep(url, r.clone()); return r.json() as Promise<PriceList>; }).catch(async (e) => { const last = await kept(url); if (last) return last; throw e; });
    lists.set(name, it);
    it.catch(() => lists.delete(name));
  }
  return it;
};
const toldOf = (s: string | null): Told | undefined => (s === "game" || s === "real" ? s : undefined);
function read(): PriceMode {
  try { const at = (k: string) => (localStorage.getItem(k) === "then" ? "then" : "now"); return { coins: localStorage.getItem(KEYS.coins) === "coins", told: toldOf(localStorage.getItem(KEYS.told)), cards: at(KEYS.cards), packs: at(KEYS.packs) }; } catch { return USUAL; }
}
/** The list for it, once it is there. */
async function shownFor(mode: PriceMode): Promise<Shown | null> {
  if (mode.coins) { const list = asToday(await listOf("coins")); return { coins: true, cards: list, packs: list }; }
  if (mode.told === "game") { const list = asToday(await listOf("coins")); return { coins: false, told: "game", cards: list, packs: list }; }
  const told = mode.told ? { told: mode.told } : {};
  if (mode.cards === "now" && mode.packs === "now") return mode.told ? { coins: false, ...told } : null;
  const list = await listOf("then");
  return { coins: false, ...told, ...(mode.cards === "then" ? { cards: list } : {}), ...(mode.packs === "then" ? { packs: list } : {}) };
}
const show = (state: State) => { now = state; money.coins = !!state.shown?.coins; money.told = state.shown?.told; account.set(state.mode.coins); listeners.forEach((l) => l()); requestAnimationFrame(ready); };
export const priceMode = {
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
  get(): State {
    if (!now) {
      now = { mode: read(), shown: null };
      const { mode } = now, mine = ++asked;
      // Today's until the others are there.
      void shownFor(mode).then((shown) => { if (shown && mine === asked) show({ mode, shown }); else if (!shown) ready(); }, () => { if (mine === asked) show(FIRST); });
    }
    return now;
  },
  first: () => FIRST,
  /** Gets them first: `change` is what makes them appear. False where they didn't load. */
  async set(mode: PriceMode, change: (go: () => void) => void = (go) => go()): Promise<boolean> {
    const mine = ++asked;
    try {
      const shown = await shownFor(mode);
      if (mine !== asked) return true;
      change(() => { if (mine === asked) show({ mode, shown }); });
      try { localStorage.setItem(KEYS.coins, mode.coins ? "coins" : "dollars"); localStorage.setItem(KEYS.told, mode.told ?? "dollars"); localStorage.setItem(KEYS.cards, mode.cards); localStorage.setItem(KEYS.packs, mode.packs); } catch { /* just this once */ }
      return true;
    } catch { return false; }
  },
};

const price = (l: Listed) => (typeof l === "number" ? { price: l } : { price: l[0], guess: 1 as const });
/** The rows of a set with such a price beside today's. */
export const rowsAt = (rows: SetRow[], set: string, shown: Shown | null): SetRow[] => {
  const own = shown?.cards?.cards[set];
  return own ? rows.map((r) => (own[r[0]] === undefined ? r : [r[0], r[1], r[2], r[3] ?? 0, r[4] ?? 0, r[5] ?? 0, own[r[0]]])) : rows;
};
/** A set with them on its packs, its boxes and its best cards. */
export function faceAt(s: SetFace, shown: Shown | null): SetFace {
  if (!shown) return s;
  const { packs, cards } = shown, out: SetFace = { ...s };
  if (packs) {
    const pack = packs.packs[s.id];
    out.real = { ...(s.price ? { price: s.price } : {}), ...(s.guess ? { guess: s.guess } : {}) };
    delete out.price; delete out.guess;
    if (pack !== undefined) Object.assign(out, price(pack));
  }
  if (cards) { out.best = cards.best[s.id] ?? s.best; if (s.art) out.art = rowsAt(s.art, s.id, shown); }
  if (s.boxes) out.boxes = s.boxes.map((b) => {
    const { price: was, guess, ...rest } = b, asks = packs?.boxes[b.id];
    return { ...(asks === undefined ? b : { ...rest, ...price(asks), real: { ...(was ? { price: was } : {}), ...(guess ? { guess } : {}) } }), ...(b.promo && cards ? { promo: b.promo.map((p) => ({ ...p, row: rowsAt([p.row], p.set, shown)[0] })) } : {}) };
  });
  if (s.with) out.with = faceAt(s.with, shown);
  return out;
}
/** The day the old price of a card is from. */
export const dayOfPrice = (shown: Shown | null, set: string, number: string): string | undefined => { const when = shown?.cards?.when?.[set], l = shown?.cards?.cards[set]?.[number]; return when && typeof l === "number" ? when[1]?.[number] ?? when[0] : undefined; };
/** With what it really goes for today: that is what counts in "Your pulls", whatever is shown. */
export function asReal<T extends { price?: number; guess?: true | 1; real?: { price?: number; guess?: true | 1 } }>(it: T): T {
  if (!it.real) return it;
  const { real, ...rest } = it, out = { ...rest } as T;
  delete out.price; delete out.guess;
  return { ...out, ...real };
}
