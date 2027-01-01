"use client";

// Selling: one picks a pile of cards, which waits in a tray below, and sells it all at once.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Expand, Minus, Plus, X } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { FULL } from "@/lib/sellBack";
import { dollars, type ShownCard } from "@/lib/tcgSets";
import { doublesOf, offerFor, rateFor, soldAll, type Ware } from "@/lib/wallet";
import { goodbye } from "./leave";
import Money from "./Money";
import { sellPile, type Sale } from "./sellPile";
import { shift } from "./shift";
import { Small } from "./TcgParts";
import { Mood } from "./Trade";
import { usePrices } from "./usePrices";
import { useRoom } from "./useRoom";
import { useCopies, useWallet, wareOf } from "./useWallet";
import styles from "./MarketClient.module.css";

export type Order = "best" | "day" | "many";
interface Row { key: string; c: ShownCard; it: Ware; sum: number; rate: number; usual: number; /** How many can be sold. */ many: number; /** All there are, also those that came for free. */ copies: number }
const MOST = 60, FAN = 5;
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A small copy of the card goes over to `to`. */
function hop(from: Element | null | undefined, to: Element | null | undefined, src?: string) {
  if (!from || !to || still()) return;
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), it = document.createElement("img"), s = Math.min(1, b.height / a.height);
  it.src = src ?? (from as HTMLImageElement).currentSrc; it.alt = "";
  it.style.cssText = `position:fixed;z-index:60;left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;border-radius:4.5% / 3.2%;pointer-events:none`;
  document.body.append(it);
  const x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2, end = () => it.remove();
  it.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${x * .45}px, ${y * .3 - 30}px) scale(${(1 + s) / 2})`, opacity: 1, offset: .45 }, { transform: `translate(${x}px, ${y}px) scale(${s})`, opacity: .2 }], { duration: 380, easing: "cubic-bezier(.4, 0, .3, 1)" }).finished.then(end, end);
}

export default function MarketSell({ index, fits, order, day, onLook, none }: { index: Map<string, ShownCard>; fits: (c: ShownCard) => boolean; order: Order; day: number; onLook: (cards: ShownCard[], at: number, from: HTMLElement) => void; /** What to say when there is nothing. */ none: React.ReactNode }) {
  const { shown } = usePrices(), w = useWallet(), copies = useCopies(), room = useRoom(210, 2), fan = useRef<HTMLDivElement>(null);
  const [picks, setPicks] = useState<Record<string, number>>({}), [most, setMost] = useState(MOST), [sale, setSale] = useState<Sale | null>(null);
  const all = useMemo(() => new Map(Object.entries(w.stock).flatMap(([key, many]): [string, Row][] => {
    const c = index.get(key), it = c && wareOf(c, shown);
    if (!c || !it) return [];
    const l = shown?.cards?.usual?.[c.set.id]?.[c.number];
    return [[key, { key, c, it, sum: offerFor(w, it, day), rate: rateFor(w, it, day), usual: (typeof l === "number" ? l : l?.[0]) ?? it.price, many, copies: Math.max(many, copies[key] ?? 0) }]];
  })), [index, shown, w, copies, day]);
  const rows = useMemo(() => { const off = (r: Row) => r.it.price / r.usual; return [...all.values()].filter((r) => fits(r.c)).sort(order === "best" ? (a, b) => b.sum - a.sum : order === "day" ? (a, b) => off(b) - off(a) || b.sum - a.sum : (a, b) => b.copies - a.copies || b.sum - a.sum); }, [all, fits, order]);
  const doubles = useMemo(() => Object.fromEntries(Object.entries(doublesOf(w, copies)).filter(([k]) => all.has(k))), [w, copies, all]), over = Object.values(doubles).reduce((a, b) => a + b, 0);
  // What was sold meanwhile, one by one, isn't in the pile any more.
  const pile = Object.entries(picks).flatMap(([key, n]) => { const r = all.get(key), many = Math.min(n, r?.many ?? 0); return r && many > 0 ? [{ r, it: r.it, many }] : []; });
  const { many, sum } = soldAll(w, pile, day), last = pile.filter((p) => p.many >= p.r.copies).length;
  useEffect(() => { if (!sale) return; const off = setTimeout(() => setSale(null), 9000); return () => clearTimeout(off); }, [sale]);
  const put = (key: string, n: number) => { setSale(null); setPicks((was) => { const { [key]: had, ...rest } = was; void had; return n > 0 ? { ...rest, [key]: n } : rest; }); };
  const pick = (r: Row, from: HTMLElement) => {
    const on = !!picks[r.key];
    playBook(on ? "off" : "pick");
    put(r.key, on ? 0 : 1);
    if (!on) { const img = from.querySelector("img"); requestAnimationFrame(() => hop(img, fan.current)); }
  };
  const allDoubles = Object.keys(doubles).length > 0 && Object.entries(doubles).every(([k, n]) => picks[k] === n) && pile.length === Object.keys(doubles).length;
  const sell = () => {
    playBook("deal");
    const purse = document.querySelector("[data-wallet]");
    for (const img of fan.current?.querySelectorAll("img") ?? []) hop(img, purse);
    shift(() => { setSale(sellPile(pile, day)); setPicks({}); });
  };
  const tile = (r: Row, i: number, big: boolean) => {
    const n = Math.min(picks[r.key] ?? 0, r.many);
    return (
      <li key={r.key} data-picked={n > 0 || undefined}>
        <button className={styles.pick} aria-pressed={n > 0} onClick={(e) => pick(r, e.currentTarget)} aria-label={`${r.c.name}, ${r.c.set.name}, ${dollars(r.sum)}${r.copies > 1 ? `, ${r.copies} copies` : ""}`}>
          <span data-face className={styles.face}><Small card={r.c} sharp={big} eager={i < 12} />{r.copies > 1 && <b>×{r.copies}</b>}{n > 0 && <i className={styles.tick}><Check size={22} strokeWidth={4} aria-hidden /></i>}</span>
          <strong>{dollars(r.sum)}</strong>
          <small>{n >= r.copies && n > 0 ? <em>{r.copies > 1 ? "All your copies" : "Your only copy"}</em> : Math.abs(r.it.price / r.usual - 1) >= .04 ? <Mood price={r.it.price} usual={r.usual} /> : r.rate < FULL - .025 ? /* Less than that is not worth a word. */ <em>Pays {Math.round(r.rate * 100)}%</em> : null}</small>
        </button>
        <button className={styles.look} title="Look at it" aria-label={`Look at ${r.c.name}`} onClick={(e) => onLook(rows.slice(0, most).map((x) => x.c), i, e.currentTarget.parentElement!.querySelector<HTMLElement>("[data-face]")!)}><Expand size={19} strokeWidth={2.6} aria-hidden /></button>
        {n > 0 && r.many > 1 && <div className={styles.step}><div role="group" aria-label={`How many of ${r.c.name}`}>
          <button aria-label="One less" onClick={() => { playBook("tick"); put(r.key, n - 1); }}><Minus size={18} strokeWidth={3.4} aria-hidden /></button><output>{n}</output><button aria-label="One more" disabled={n >= r.many} onClick={() => { playBook("tick"); put(r.key, n + 1); }}><Plus size={18} strokeWidth={3.4} aria-hidden /></button>
        </div></div>}
      </li>
    );
  };
  // The dearest ones stand in front, larger, when there are enough others behind them.
  const front = order === "best" && rows.length > room * 2 ? room : 0;
  return (
    <>
      {over > 0 && <div className={styles.lead}><button className={styles.doubles} aria-pressed={allDoubles} title="Keeps one of each" onClick={() => { playBook(allDoubles ? "off" : "pick"); setSale(null); setPicks(allDoubles ? {} : doubles); }}><Copy size={19} strokeWidth={2.6} aria-hidden />{allDoubles ? "Doubles picked" : `Pick ${over.toLocaleString("en-US")} ${over === 1 ? "double" : "doubles"}`}</button></div>}
      {rows.length ? <div data-shifts className={styles.stock} data-tray={pile.length > 0 || undefined}>
        {front > 0 && <ul className={styles.front} style={{ "--n": front } as CSSProperties}>{rows.slice(0, front).map((r, i) => tile(r, i, true))}</ul>}
        <ul className={styles.rest}>{rows.slice(front, most).map((r, i) => tile(r, front + i, false))}</ul>
      </div> : none}
      {rows.length > most && <button className={styles.more} onClick={() => { playBook("tick"); setMost(most + MOST); }}>Show more</button>}
      {/* Over the page, not in it: the page slides away between selling and buying. */}
      {typeof document !== "undefined" && createPortal(
        pile.length ? (
          <section key="tray" ref={goodbye} className={styles.tray} aria-label="Cards to sell">
            <button className={styles.clear} aria-label="Put them all back" title="Put them all back" onClick={() => { playBook("off"); setPicks({}); }}><X size={22} strokeWidth={3} aria-hidden /></button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <div ref={fan} className={styles.fan} aria-hidden>{pile.slice(-FAN).map(({ r }, i, own) => <span key={r.key} style={{ "--i": i - (own.length - 1) / 2 } as CSSProperties}><img src={r.c.thumb} alt="" /></span>)}</div>
            <p aria-live="polite"><b>{many.toLocaleString("en-US")} {many === 1 ? "card" : "cards"}</b>{last > 0 && <span>{last === pile.length && last === 1 ? "No copy left after this" : `No copy left of ${last.toLocaleString("en-US")}`}</span>}</p>
            <button className={styles.sell} onClick={sell}>Sell for <Money of={sum} /></button>
          </section>
        ) : sale?.open() ? (
          <section key="sold" ref={goodbye} className={styles.tray} data-sold role="status">
            <p><b>Sold {sale.many.toLocaleString("en-US")} {sale.many === 1 ? "card" : "cards"} for {dollars(sale.sum)}</b></p>
            <button className={styles.sell} onClick={() => { playBook("unpocket"); shift(() => { sale.undo(); setSale(null); }); }}>Undo</button>
          </section>
        ) : null, document.querySelector(`[data-market]`) ?? document.body)}
    </>
  );
}
