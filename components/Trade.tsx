"use client";

// Buying the card in one's hand, and selling it.
import { useEffect, useState, type CSSProperties } from "react";
import { binder } from "@/lib/binder";
import { binders, withCard } from "@/lib/binders";
import { playBook } from "@/lib/bookSounds";
import { dollars, type ShownCard } from "@/lib/tcgSets";
import { dayNumber, moodOf, MOODS, priceAt } from "@/lib/market";
import type { Shown } from "@/lib/priceMode";
import { FULL } from "@/lib/sellBack";
import { bought, copiesOf, offerFor, rateFor, sold, wallet } from "@/lib/wallet";
import { pulls } from "@/lib/pulls";
import { useBinder } from "./Owned";
import { shift } from "./shift";
import { ownedOf } from "./TcgParts";
import { usePrices } from "./usePrices";
import { useWallet, wareOf } from "./useWallet";
import styles from "./Trade.module.css";

const today = () => dayNumber();
const SIGN = { low: "▼", usual: "—", high: "▲" } as const;
/** What it usually costs. */
export const usualFor = (shown: Shown | null, set: string, number: string): number | undefined => { const l = shown?.cards?.usual?.[set]?.[number]; return typeof l === "number" ? l : l?.[0]; };
/** In a word, how it stands today. */
export function Mood({ price, usual }: { price: number; usual: number }) { const mood = moodOf(price, usual); return <span className={styles.mood} data-mood={mood}><i aria-hidden>{SIGN[mood]}</i>{MOODS[mood]}</span>; }
/** For who wants to know more: how it went in the last weeks, against what it usually costs. */
export function Course({ card, moves }: { card: ShownCard; moves?: number[] }) {
  const { shown } = usePrices(), usual = usualFor(shown, card.set.id, card.number);
  if (!usual || !card.price) return null;
  const prices = [...(moves ?? []).slice(0, -1).map((m) => priceAt(usual, m)), card.price], low = Math.min(...prices, usual), high = Math.max(...prices, usual), y = (p: number) => (46 - ((p - low) / Math.max(1, high - low)) * 40).toFixed(1), at = (i: number) => (4 + (i / Math.max(1, prices.length - 1)) * 292).toFixed(1);
  return (
    <div className={styles.course}>
      <p><b>{dollars(card.price)}</b><span>Usually {dollars(usual)}</span></p>
      {high > low && prices.length > 2 && <svg viewBox="0 0 300 52" role="img" aria-label={`In the last ${prices.length} days between ${dollars(Math.min(...prices))} and ${dollars(Math.max(...prices))}, usually ${dollars(usual)}`}><line x1="4" x2="296" y1={y(usual)} y2={y(usual)} /><path d={prices.map((p, n) => `${n ? "L" : "M"}${at(n)} ${y(p)}`).join("")} /><circle cx={at(prices.length - 1)} cy={y(card.price)} r="4.5" /></svg>}
    </div>
  );
}
export default function Trade({ card }: { card: ShownCard }) {
  const { shown } = usePrices(), w = useWallet(), ware = wareOf(card, shown), mine = useBinder(), [sure, setSure] = useState<"buy" | "sell" | null>(null), [day, setDay] = useState(today);
  // Nobody buys or sells by touching it once; and what was meant a while ago isn't any more.
  useEffect(() => { if (!sure) return; const off = setTimeout(() => setSure(null), 4000); return () => clearTimeout(off); }, [sure]);
  if (!ware || card.opening) return null;
  const { key } = ware, have = w.stock[key] ?? 0, short = ware.price > w.money, offer = offerFor(w, ware, day), rate = rateFor(w, ware, day), full = rate > FULL - .005, usual = usualFor(shown, card.set.id, card.number), had = w.held[key];
  const ask = (what: "buy" | "sell") => { setDay(today()); setSure(what); playBook("tick"); };
  const buy = () => {
    setSure(null);
    if (wallet.get().money < ware.price) return;
    wallet.set(bought(wallet.get(), key, ware.price));
    if (!mine[key]) shift(() => binder.toggle(ownedOf(card)));
    playBook("pocket");
  };
  const sell = () => {
    const at = today();
    setDay(at);
    if (have < 2) setSure(null);
    wallet.set(sold(wallet.get(), ware, at));
    playBook("unpocket");
    // The last one is out of the binder as well.
    if (mine[key] && !copiesOf(pulls.get().seen, wallet.get())[key]) shift(() => { binders.set(binders.get().map((b) => (b.cards.includes(key) ? withCard([b], b.id, key)[0] : b))); binder.toggle(ownedOf(card)); });
  };
  return (
    <div className={styles.trade}>
      <p className={styles.now}>{usual ? <Mood price={ware.price} usual={usual} /> : null}{had ? <span>You paid {dollars(Math.round(had[1] / had[0]))}</span> : null}</p>
      <button data-sure={sure === "buy" || undefined} disabled={short} onClick={() => (sure === "buy" ? buy() : ask("buy"))}><small>{sure === "buy" ? "Tap again to buy" : short ? `${dollars(ware.price - w.money)} short` : "Buy for"}</small><b>{dollars(ware.price)}</b></button>
      {have > 0 && <button data-sure={sure === "sell" || undefined} onClick={() => (sure === "sell" ? sell() : ask("sell"))}><small>{sure === "sell" ? "Tap again to sell" : have > 1 ? `Sell 1 of ${have} for` : "Sell for"}</small><b>{dollars(offer)}</b></button>}
      {have > 0 && !full && <div className={styles.rate}><i aria-hidden style={{ "--full": rate / FULL } as CSSProperties} /><p><b>Pays {Math.round(rate * 100)}% now.</b> You sold some of these lately. Open packs to bring it back to {Math.round(FULL * 100)}% fast. Waiting does it slowly.</p></div>}
    </div>
  );
}
