"use client";

// The market of Adventure: selling one's cards, and finding those that are cheaper today than they usually are.
import { useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft, Search, X } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { dayNumber } from "@/lib/market";
import { homePicture } from "@/lib/menuIcons";
import { playMode } from "@/lib/playMode";
import { FULL } from "@/lib/sellBack";
import { dollars, type SetFace, type ShownCard } from "@/lib/tcgSets";
import { offerFor, rateFor, wallet, withoutDoubles } from "@/lib/wallet";
import AppBar from "./AppBar";
import { useEveryCard } from "./BinderCard";
import { flyCard } from "./flyCard";
import HeldCard, { type HeldRef } from "./HeldCard";
import { goOff } from "./leave";
import ModeStart from "./ModeStart";
import Money from "./Money";
import { MusicButton } from "./Music";
import RegionWall from "./RegionWall";
import { shift } from "./shift";
import { Small } from "./TcgParts";
import { Mood } from "./Trade";
import { usePricedSets, usePrices } from "./usePrices";
import { useCopies, useMoney, useWallet, wareOf } from "./useWallet";
import shelf from "./Shelf.module.css";
import binderStyles from "./BinderClient.module.css";
import styles from "./MarketClient.module.css";

const wordsOf = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const ORDERS = { best: "Best price first", day: "Popular today first", many: "Most copies first" } as const;
const SHELVES = { dear: "Highest price first", cheap: "Lowest price first", low: "Lowest today first" } as const;
type Order = keyof typeof ORDERS;
type Way = keyof typeof SHELVES;
interface Row { c: ShownCard; /** What it brings, or costs. */ sum: number; /** Against what it usually costs. */ off: number; usual: number; /** The part of its price it brings. */ rate: number; many: number }
const MOST = 60;

export default function MarketClient({ sets: today, day, forms }: { sets: SetFace[]; day: string; forms: Record<string, number> }) {
  const sets = usePricedSets(today), { mode, shown } = usePrices(), money = useMoney(), w = useWallet(), copies = useCopies(), index = useEveryCard(sets), held = useRef<HeldRef>(null);
  const [tab, setTab] = useState<"sell" | "buy">("sell"), [order, setOrder] = useState<Order>("best"), [way, setWay] = useState<Way>("dear"), [query, setQuery] = useState(""), [reach, setReach] = useState(true), [most, setMost] = useState(MOST), [at, setAt] = useState(() => dayNumber()), [sure, setSure] = useState(false);
  const words = useDeferredValue(query), usual = shown?.cards?.usual, ready = !!index && index !== "failed" && !!usual;
  useEffect(() => { const again = setInterval(() => setAt(dayNumber()), 60_000); return () => clearInterval(again); }, []);
  useEffect(() => { if (!sure) return; const off = setTimeout(() => setSure(false), 4000); return () => clearTimeout(off); }, [sure]);
  const rows = useMemo((): Row[] => {
    if (!index || index === "failed" || !usual) return [];
    const parts = wordsOf(words).split(/\s+/).filter(Boolean), fits = (c: ShownCard) => !parts.length || (() => { const own = wordsOf(`${c.name} ${c.set.name} ${c.number}`); return parts.every((x) => own.includes(x)); })();
    const offOf = (c: ShownCard) => { const l = usual[c.set.id]?.[c.number], base = typeof l === "number" ? l : l?.[0]; return { usual: base ?? c.price ?? 0, off: base ? (c.price ?? base) / base - 1 : 0 }; };
    if (tab === "buy") return [...index.values()].filter((c) => c.price && c.price >= 500 && (!reach || c.price <= w.money) && fits(c)).map((c) => ({ c, sum: c.price!, ...offOf(c), rate: FULL, many: 1 })).sort((a, b) => (way === "dear" ? b.sum - a.sum : way === "cheap" ? a.sum - b.sum : a.off - b.off || b.sum - a.sum));
    const all = Object.entries(w.stock).flatMap(([key, many]): Row[] => {
      const c = index.get(key), it = c && wareOf(c, shown);
      if (!c || !it || !fits(c)) return [];
      return [{ c, sum: offerFor(w, it, at), rate: rateFor(w, it, at), many: Math.max(many, copies[key] ?? 0), ...offOf(c) }];
    });
    const by: Record<Order, (a: Row, b: Row) => number> = { best: (a, b) => b.sum - a.sum, day: (a, b) => b.off - a.off, many: (a, b) => b.many - a.many || b.sum - a.sum };
    return all.sort(by[order]);
  }, [index, usual, words, tab, reach, w, copies, shown, at, order, way]);
  const doubles = useMemo(() => (ready ? withoutDoubles(w, copies, (key) => { const c = (index as Map<string, ShownCard>).get(key); return c && wareOf(c, shown); }, at) : undefined), [ready, index, w, copies, shown, at]);
  const turn = (next: typeof tab) => { if (next === tab) return; playBook("slide"); goOff(document.querySelector("main"), () => { setTab(next); setMost(MOST); setQuery(""); scrollTo(0, 0); }, `translateX(${next === "buy" ? -9 : 9}vw)`); };
  const take = (i: number, from: HTMLElement) => { const dialog = () => document.querySelector<HTMLElement>("dialog[open]"); flyCard({ from, host: () => dialog() ?? document.body, big: () => dialog()?.querySelector<HTMLElement>("[data-big] > div > div"), change: () => held.current?.show(rows.slice(0, most).map((r) => r.c), i) }); };
  const note = (title: string, text: string, more?: React.ReactNode) => (
    <div className={binderStyles.empty}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={homePicture(52)} alt="" /><h2>{title}</h2><p>{text}</p>{more}
    </div>
  );
  return (
    <div data-room className={`${shelf.room} ${binderStyles.room}`} style={{ "--wall": "#2c5a3c" } as CSSProperties}>
      <RegionWall region="Kanto" />
      <header className={shelf.bar}>
        <div data-lines className={`${shelf.row} ${binderStyles.row}`}><div>
          <Link href="/" className={shelf.back} title="Back to menu" aria-label="Back to menu"><ArrowLeft size={22} aria-hidden /></Link>
          <h1>Market</h1>
          <AppBar at="market" />
          {money !== undefined && <p data-wallet className={styles.purse}><Money of={money} /></p>}
          <MusicButton />
        </div>{mode.coins && <div>
          <nav className={styles.kinds} aria-label="Sell or buy" style={{ "--at": tab === "buy" ? 1 : 0 } as CSSProperties}>
            <button aria-current={tab === "sell" ? "page" : undefined} onClick={() => turn("sell")}>Sell</button>
            <button aria-current={tab === "buy" ? "page" : undefined} onClick={() => turn("buy")}>Buy</button>
          </nav>
        </div>}</div>
      </header>
      <main className={styles.main}>
        {!mode.coins ? note("The market is part of Adventure", "In Creative every card is there to look at, and nothing costs anything.", <button className={styles.go} onClick={() => void playMode.set("adventure", (change) => goOff(document.querySelector("main"), change))}>Play Adventure</button>)
          : index === "failed" ? note("The cards didn’t load", "Open this page again to retry.")
            : (
              <>
                <div className={styles.top}>
                  <div className={shelf.search}><Search size={20} aria-hidden /><input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, set or number" aria-label="Search the market" />{query && <button onClick={() => setQuery("")} aria-label="Clear search"><X size={20} aria-hidden /></button>}</div>
                  {tab === "sell" ? <>
                    <select className={binderStyles.order} value={order} aria-label="Order" onChange={(e) => { const next = e.target.value as Order; shift(() => setOrder(next)); }}>{Object.entries(ORDERS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
                    {!!doubles?.many && <button className={styles.doubles} data-sure={sure || undefined} title="Keeps one of each" onClick={() => { playBook(sure ? "deal" : "tick"); if (sure) shift(() => { wallet.set(doubles.wallet); }); setSure(!sure); }}>{sure ? "Tap again to sell" : `Sell ${doubles.many.toLocaleString("en-US")} ${doubles.many === 1 ? "double" : "doubles"}`}<b>{dollars(doubles.sum)}</b></button>}
                  </> : <><select className={binderStyles.order} value={way} aria-label="Order" onChange={(e) => { const next = e.target.value as Way; shift(() => setWay(next)); }}>{Object.entries(SHELVES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select><button className={styles.reach} aria-pressed={reach} onClick={() => { playBook("tick"); shift(() => setReach(!reach)); }}>Only what I can pay</button></>}
                </div>
                {!ready ? <p className={styles.say} role="status">Getting the prices…</p>
                  : rows.length ? (
                    <>
                      <ul className={styles.rows} data-shifts>{rows.slice(0, most).map((r, i) => (
                        <li key={r.c.url}><button onClick={(e) => take(i, e.currentTarget.querySelector<HTMLElement>("[data-face]")!)} aria-label={`${r.c.name}, ${r.c.set.name}, ${dollars(r.sum)}`}>
                          <span data-face className={styles.face}><Small card={r.c} />{tab === "sell" && r.many > 1 && <b>×{r.many}</b>}</span>
                          <strong>{dollars(r.sum)}</strong>
                          <small><Mood price={r.c.price ?? r.usual} usual={r.usual} />{tab === "sell" && r.rate < FULL - .005 && <em>Pays {Math.round(r.rate * 100)}%</em>}</small>
                        </button></li>
                      ))}</ul>
                      {rows.length > most && <button className={styles.more} onClick={() => { playBook("tick"); setMost(most + MOST); }}>Show more</button>}
                    </>
                  ) : query ? <p className={styles.say}>No card like that here.</p>
                    : tab === "sell" ? note("Nothing to sell yet", "Every card you pull or buy can be sold here.", <Link href="/tcg#gift">Open today’s gifts</Link>)
                      : note("Nothing in reach", "Sell some cards first, or look at everything.")}
              </>
            )}
      </main>
      <ModeStart />
      <HeldCard ref={held} day={day} forms={forms} />
    </div>
  );
}
