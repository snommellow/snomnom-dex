"use client";

// The market of Adventure: selling one's cards (MarketSell.tsx), and finding others to buy (MarketBuy.tsx).
import { useDeferredValue, useEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft, Search, X } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { dayNumber } from "@/lib/market";
import { homePicture } from "@/lib/menuIcons";
import { playMode } from "@/lib/playMode";
import { type SetFace, type ShownCard } from "@/lib/tcgSets";
import AppBar from "./AppBar";
import { useEveryCard } from "./BinderCard";
import { flyCard } from "./flyCard";
import HeldCard, { type HeldRef } from "./HeldCard";
import { goOff } from "./leave";
import MarketBuy from "./MarketBuy";
import MarketSell, { type Order } from "./MarketSell";
import ModeStart from "./ModeStart";
import Money from "./Money";
import { MusicButton } from "./Music";
import RegionWall from "./RegionWall";
import { shift } from "./shift";
import { usePricedSets, usePrices } from "./usePrices";
import { useMoney, useWallet } from "./useWallet";
import shelf from "./Shelf.module.css";
import bar from "./CardBar.module.css";
import binderStyles from "./BinderClient.module.css";
import styles from "./MarketClient.module.css";

const wordsOf = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** Whether a card is one of those that were asked for. */
const finder = (words: string) => { const parts = wordsOf(words).split(/\s+/).filter(Boolean); return (c: ShownCard) => !parts.length || ((own: string) => parts.every((x) => own.includes(x)))(wordsOf(`${c.name} ${c.set.name} ${c.number}`)); };
const ORDERS: Record<Order, string> = { best: "Best price first", day: "Popular today first", many: "Most copies first" };

export default function MarketClient({ sets: today, day, forms }: { sets: SetFace[]; day: string; forms: Record<string, number> }) {
  const sets = usePricedSets(today), { mode, shown } = usePrices(), money = useMoney(), w = useWallet(), index = useEveryCard(sets), held = useRef<HeldRef>(null);
  const [tab, setTab] = useState<"sell" | "buy">("sell"), [order, setOrder] = useState<Order>("best"), [view, setView] = useState<ComponentProps<typeof MarketBuy>["view"]>(null), [query, setQuery] = useState(""), [at, setAt] = useState(() => dayNumber());
  const words = useDeferredValue(query), ready = index && index !== "failed" && shown?.cards?.usual ? index : null;
  useEffect(() => { const again = setInterval(() => setAt(dayNumber()), 60_000); return () => clearInterval(again); }, []);
  const fits = useMemo(() => finder(words), [words]), searching = !!words.trim();
  const turn = (next: typeof tab) => { if (next === tab) return; playBook("slide"); goOff(document.querySelector("main"), () => { setTab(next); setView(null); setQuery(""); scrollTo(0, 0); }, `translateX(${next === "buy" ? -9 : 9}vw)`); };
  const look = (cards: ShownCard[], i: number, from: HTMLElement) => { const dialog = () => document.querySelector<HTMLElement>("dialog[open]"); flyCard({ from, host: () => dialog() ?? document.body, big: () => dialog()?.querySelector<HTMLElement>("[data-big] > div > div"), change: () => held.current?.show(cards, i) }); };
  const note = (title: string, text: string, more?: React.ReactNode) => (
    <div className={binderStyles.empty}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={homePicture(52)} alt="" /><h2>{title}</h2><p>{text}</p>{more}
    </div>
  );
  return (
    <div data-room data-market className={`${shelf.room} ${binderStyles.room}`} style={{ "--wall": "#2c5a3c" } as CSSProperties}>
      <RegionWall region="Kanto" />
      <header className={`${shelf.bar} ${bar.bar}`}>
        <div data-lines className={`${shelf.row} ${binderStyles.row}`}><div>
          <Link href="/" className={shelf.back} title="Back to menu" aria-label="Back to menu"><ArrowLeft size={22} aria-hidden /></Link>
          <h1>Market</h1>
          <AppBar at="market" />
          {money !== undefined && <p data-wallet className={styles.purse}><Money of={money} /></p>}
          <MusicButton />
        </div>{mode.coins && <div>
          <nav data-swipe className={styles.kinds} aria-label="Sell or buy" style={{ "--at": tab === "buy" ? 1 : 0 } as CSSProperties}>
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
                  {tab === "sell" && Object.keys(w.stock).length > 1 && <select className={binderStyles.order} value={order} aria-label="Order" onChange={(e) => { const next = e.target.value as Order; shift(() => setOrder(next)); }}>{Object.entries(ORDERS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>}
                </div>
                {!ready ? <p className={styles.say} role="status">Getting the prices…</p>
                  : tab === "sell" ? <MarketSell index={ready} fits={fits} order={order} day={at} onLook={look} none={query ? <p className={styles.say}>No card like that here.</p> : note("Nothing to sell yet", "Every card you pull or buy can be sold here.", <Link href="/tcg#gift">Open today’s gifts</Link>)} />
                    : <MarketBuy index={ready} fits={fits} searching={searching} view={view} onView={setView} onLook={look} none={searching ? <p className={styles.say}>No card like that here.</p> : note("Nothing in reach", "Sell some cards first, or look at everything.")} />}
              </>
            )}
      </main>
      <ModeStart />
      <HeldCard ref={held} day={day} forms={forms} />
    </div>
  );
}
