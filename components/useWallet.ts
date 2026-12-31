"use client";
// The wallet, and what one has got, for whoever shows it. Without Pokédollars nothing costs anything.
import { useMemo, useSyncExternalStore } from "react";
import { cardKey } from "@/lib/fullArtCards";
import type { Shown } from "@/lib/priceMode";
import { pulls } from "@/lib/pulls";
import type { ShownCard } from "@/lib/tcgSets";
import { copiesOf, paid, wallet, withStock, type Ware } from "@/lib/wallet";
import { usePrices } from "./usePrices";

export const useWallet = () => useSyncExternalStore(wallet.subscribe, wallet.get, wallet.none);
/** How many there are of each card. */
export function useCopies(): Record<string, number> {
  const { seen } = useSyncExternalStore(pulls.subscribe, pulls.get, pulls.none), w = useWallet(), { coins } = usePrices().mode;
  return useMemo(() => (coins ? copiesOf(seen, w) : seen), [seen, w, coins]);
}
/** What is in the wallet, or undefined where nothing is paid for. */
export function useMoney(): number | undefined { const { shown } = usePrices(), { money } = useWallet(); return shown?.coins ? money : undefined; }
/** The card as something to buy and sell. */
export const wareOf = (c: ShownCard, shown: Shown | null): Ware | undefined => {
  const odds = shown?.coins ? shown.cards?.odds : undefined;
  return odds && c.url && c.price ? { key: cardKey(c.url), set: c.set.id, price: c.price, odds: odds[c.set.id]?.[c.number] ?? 1 } : undefined;
};
export const pay = (cost: number) => { const w = wallet.get(); wallet.set(paid(w, cost) ?? { ...w, money: 0, spent: w.spent + w.money }); };
/** Those just paid for can be sold from now on. */
export function gain(cards: { url: string }[], bought = false) {
  wallet.set(withStock(wallet.get(), cards.filter((c) => c.url).map((c) => cardKey(c.url)), bought));
}
