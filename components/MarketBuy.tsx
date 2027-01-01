"use client";

// Buying: a few shelves for whoever doesn't know yet what to get (lib/marketShelves.ts), each with all there is behind it, and everything for whoever does.
import { useMemo, useState, type CSSProperties } from "react";
import { ArrowLeft } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { LEAST, shelvesOf, type OnSale, type ShelfName } from "@/lib/marketShelves";
import { dollars, type ShownCard } from "@/lib/tcgSets";
import { goOff } from "./leave";
import { shift } from "./shift";
import { Small } from "./TcgParts";
import { usePrices } from "./usePrices";
import { useRoom } from "./useRoom";
import { useCopies, useWallet } from "./useWallet";
import binderStyles from "./BinderClient.module.css";
import styles from "./MarketClient.module.css";

interface Item extends OnSale { c: ShownCard }
type View = ShelfName | "all";
const SHELVES: [ShelfName, string][] = [["low", "Lower today"], ["missing", "Missing from your sets"], ["reach", "You can afford"], ["goal", "Worth saving for"]];
const WAYS = { own: "Best for you first", dear: "Highest price first", cheap: "Lowest price first", low: "Lowest today first" } as const;
type Way = keyof typeof WAYS;
const MOST = 60;

export default function MarketBuy({ index, fits, searching, view, onView, onLook, none }: { index: Map<string, ShownCard>; fits: (c: ShownCard) => boolean; searching: boolean; view: View | null; onView: (view: View | null) => void; onLook: (cards: ShownCard[], at: number, from: HTMLElement) => void; none: React.ReactNode }) {
  const { shown } = usePrices(), { money } = useWallet(), have = useCopies(), cols = useRoom(158, 3), phone = useRoom(158, 0) === 0;
  const [way, setWay] = useState<Way>("own"), [reach, setReach] = useState(false), [most, setMost] = useState(MOST);
  const cards = useMemo(() => [...index].flatMap(([key, c]): Item[] => { if (!c.price) return []; const l = shown?.cards?.usual?.[c.set.id]?.[c.number]; return [{ key, c, set: c.set.id, price: c.price, usual: (typeof l === "number" ? l : l?.[0]) ?? c.price, fame: c.real?.price ?? 0 }]; }), [index, shown]);
  const front = phone ? cols * 2 : cols, shelves = useMemo(() => shelvesOf(cards, money, have, front), [cards, money, have, front]);
  const at: View | null = searching ? "all" : view, ways = at === "all" ? (["dear", "cheap", "low"] as const) : (["own", "dear", "cheap", "low"] as const), by: Way = at === "all" && way === "own" ? "dear" : way;
  const rows = useMemo(() => {
    if (!at) return [];
    const own = (at === "all" ? cards.filter((r) => (searching || r.price >= LEAST) && fits(r.c)) : shelves[at].all).filter((r) => !reach || at === "goal" || r.price <= money);
    return by === "own" ? own : own.toSorted((a, b) => (by === "dear" ? b.price - a.price : by === "cheap" ? a.price - b.price : a.price / a.usual - b.price / b.usual || b.price - a.price));
  }, [at, cards, shelves, fits, searching, reach, money, by]);
  const go = (next: View | null) => { playBook(next ? "menu" : "back"); goOff(document.querySelector("main"), () => { onView(next); setWay("own"); setMost(MOST); scrollTo(0, 0); }); };
  const tile = (r: Item, i: number, list: Item[], of: View) => {
    const off = Math.round((1 - r.price / r.usual) * 100), n = have[r.key] ?? 0, goal = r.price > money;
    return (
      <li key={r.key}><button onClick={(e) => onLook(list.map((x) => x.c), i, e.currentTarget.querySelector<HTMLElement>("[data-face]")!)} aria-label={`${r.c.name}, ${r.c.set.name}, ${dollars(r.price)}`}>
        <span data-face className={styles.face}><Small card={r.c} eager={of !== at} />{off >= 4 && <b data-off>−{off}%</b>}</span>
        <span className={styles.tag}>
          <strong>{dollars(r.price)}</strong>
          {of === "goal" && goal ? <><i className={styles.way} style={{ "--full": money / r.price } as CSSProperties} aria-hidden /><small>{dollars(r.price - money)} to go</small></> : <small>{n > 0 ? `You have ${n}` : r.c.set.name}</small>}
        </span>
      </button></li>
    );
  };
  if (!at) return (
    <div data-shifts className={styles.shop} style={{ "--n": cols } as CSSProperties}>
      {SHELVES.map(([name, title]) => shelves[name].front.length > 0 && (
        <section key={name} aria-label={title}>
          <header><h2>{title}</h2>{shelves[name].all.length > shelves[name].front.length && <button onClick={() => go(name)} aria-label={`${title}: see all`}>See all</button>}</header>
          <ul className={styles.board}>{shelves[name].front.map((r, i) => tile(r, i, shelves[name].front, name))}</ul>
        </section>
      ))}
      <button className={styles.more} onClick={() => go("all")}>See every card</button>
    </div>
  );
  return (
    <div className={styles.shop} style={{ "--n": cols } as CSSProperties}>
      <section aria-label={at === "all" ? "Every card" : SHELVES.find(([n]) => n === at)![1]}>
        <header>
          {!searching && <button data-back onClick={() => go(null)} aria-label="Back to the shelves" title="Back to the shelves"><ArrowLeft size={22} strokeWidth={3} aria-hidden /></button>}
          <h2>{searching ? `${rows.length.toLocaleString("en-US")} ${rows.length === 1 ? "card" : "cards"}` : at === "all" ? "Every card" : SHELVES.find(([n]) => n === at)![1]}</h2>
          <select className={binderStyles.order} value={by} aria-label="Order" onChange={(e) => { const next = e.target.value as Way; shift(() => setWay(next)); }}>{ways.map((k) => <option key={k} value={k}>{WAYS[k]}</option>)}</select>
          {at !== "goal" && <button className={styles.reach} aria-pressed={reach} onClick={() => { playBook("tick"); shift(() => setReach(!reach)); }}>Only what I can pay</button>}
        </header>
        {rows.length ? <ul data-shifts className={styles.board}>{rows.slice(0, most).map((r, i) => tile(r, i, rows.slice(0, most), at))}</ul> : none}
        {rows.length > most && <button className={styles.more} onClick={() => { playBook("tick"); setMost(most + MOST); }}>Show more</button>}
      </section>
    </div>
  );
}
