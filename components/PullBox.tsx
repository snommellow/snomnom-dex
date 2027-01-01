"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import type { Binder, OwnedCard } from "@/lib/binder";
import type { MadeBinder } from "@/lib/binders";
import { cardKey } from "@/lib/fullArtCards";
import { homePicture } from "@/lib/menuIcons";
import { tierOf } from "@/lib/openPack";
import { pulls } from "@/lib/pulls";
import { costs, type SetFace, type ShownCard } from "@/lib/tcgSets";
import BinderCard, { useEveryCard, type BinderCardRef, type SetName } from "./BinderCard";
import { flyCard } from "./flyCard";
import { useBinder } from "./Owned";
import { useCopies } from "./useWallet";
import { shift } from "./shift";
import { Logo, ownedOf, Small } from "./TcgParts";
import shelf from "./Shelf.module.css";
import binderStyles from "./BinderClient.module.css";
import styles from "./PullBox.module.css";

const ORDERS = { set: "By set", rare: "Rarest first", worth: "Highest price first", times: "Most copies first", newest: "Newest first" } as const;
type Order = keyof typeof ORDERS;
interface Pulled { card: ShownCard; times: number; /** The more, the later it was first pulled. */ nth: number }
const total = (list: Pulled[]) => list.reduce((n, c) => n + c.times, 0);
const cardsOf = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "card" : "cards"}`;
/** How many are in the box: all that were pulled, but for those that have a place in the binder. */
export const looseCards = (seen: Record<string, number>, mine: Binder) => Object.entries(seen).reduce((n, [key, times]) => n + (mine[key] ? 0 : times), 0);
export const usePulls = () => useSyncExternalStore(pulls.subscribe, pulls.get, pulls.none);

/** The box with the loose cards: everything that ever came out of a pack here and isn't in the binder, standing in rows behind each other, with a divider for every set. */
export default function PullBox({ sets, day, forms, made, onPacks }: { /** Where the packs are, if not on another page. */ onPacks?: () => void; sets: SetName[]; day: string; forms: Record<string, number>; made: MadeBinder[] }) {
  const seen = useCopies(), mine = useBinder(), index = useEveryCard(sets), held = useRef<BinderCardRef>(null);
  const [order, setOrder] = useState<Order>("set"), [query, setQuery] = useState("");
  const all = useMemo(() => (index && index !== "failed" ? Object.entries(seen).flatMap(([key, times], nth): Pulled[] => { const card = mine[key] ? undefined : index.get(key); return card ? [{ card, times, nth }] : []; }) : []), [index, seen, mine]);
  const parts = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean), found = all.filter(({ card: c }) => words.every((w) => `${c.name} ${c.set.name} ${c.rare ?? ""}`.toLowerCase().includes(w)));
    if (order !== "set") {
      const by: Record<Exclude<Order, "set">, (a: Pulled, b: Pulled) => number> = {
        rare: (a, b) => tierOf(b.card.rare) - tierOf(a.card.rare) || (b.card.price ?? 0) - (a.card.price ?? 0), worth: (a, b) => (b.card.price ?? 0) - (a.card.price ?? 0) || tierOf(b.card.rare) - tierOf(a.card.rare),
        times: (a, b) => b.times - a.times || b.nth - a.nth, newest: (a, b) => b.nth - a.nth,
      };
      return found.length ? [{ set: undefined, list: found.toSorted(by[order]) }] : [];
    }
    const groups = Map.groupBy(found, (c) => c.card.set.id);
    return sets.toReversed().flatMap((set) => { const list = groups.get(set.id); return list ? [{ set, list: list.toSorted((a, b) => a.card.number.localeCompare(b.card.number, "en", { numeric: true })) }] : []; });
  }, [all, order, query, sets]);
  const line = parts.flatMap((p) => p.list), n = looseCards(seen, mine);
  const take = (at: number, from: HTMLElement) => {
    const cards = line.map((c): OwnedCard => ownedOf(c.card)), dialog = () => document.querySelector<HTMLElement>("dialog[open]");
    flyCard({ from, host: () => dialog() ?? document.body, big: () => dialog()?.querySelector<HTMLElement>("[data-big] > div > div"), change: () => held.current?.show(cards, at) });
  };
  if (!n) {
    return (
      <div className={`${binderStyles.empty} ${styles.none}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={homePicture(52)} alt="" />
        <h2>{Object.keys(seen).length ? "No loose cards left" : "The box is empty"}</h2>
        <p>{Object.keys(seen).length ? "Every card you pulled is in your binder." : "Every card you pull goes in here by itself, the common ones too."}</p>
        {onPacks ? <button onClick={onPacks}>Open some packs</button> : <Link href="/tcg">Open some packs</Link>}
      </div>
    );
  }
  const starts = parts.reduce<number[]>((a, p) => [...a, a.at(-1)! + p.list.length], [0]);
  return (
    <div className={styles.whole} data-shifts>
      <div className={styles.top}>
        <p><b>{cardsOf(n)}</b>{all.length > 0 && <span>{all.length.toLocaleString("en-US")} different</span>}</p>
        <div className={shelf.search}>
          <Search size={20} aria-hidden />
          <input type="text" value={query} onChange={(e) => { const words = e.target.value; shift(() => setQuery(words)); }} placeholder="Name, set or rarity" aria-label="Search the box" />
          {query && <button onClick={() => shift(() => setQuery(""))} aria-label="Clear search"><X size={20} aria-hidden /></button>}
        </div>
        <select className={binderStyles.order} value={order} aria-label="Order" onChange={(e) => { const next = e.target.value as Order; shift(() => setOrder(next)); }}>
          {Object.entries(ORDERS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </div>
      <div className={styles.box}>
        {!index && <p className={styles.say} role="status">Getting the cards out…</p>}
        {index === "failed" && <p className={styles.say} role="status">The cards didn’t load. Open this page again to retry.</p>}
        {index && index !== "failed" && !parts.length && <p className={styles.say}>No card like that in the box.</p>}
        {parts.map(({ set, list }, p) => (
          <section key={set?.id ?? "all"} aria-label={set?.name ?? ORDERS[order]}>
            {set && <header><h2><Logo set={set as SetFace}>{set.name}</Logo></h2><p>{cardsOf(total(list))}</p></header>}
            <ul>
              {list.map(({ card, times }, i) => (
                <li key={cardKey(card.url)}>
                  <button onClick={(e) => take(starts[p] + i, e.currentTarget)} title={`${card.name}, ${card.set.name} ${card.number}`} aria-label={`${card.name}, ${card.set.name} ${card.number}${times > 1 ? `, ${times} of them` : ""}`}>
                    <Small card={card} />
                    {times > 1 && <b>×{times}</b>}
                    {order === "worth" && card.price ? <em>{costs(card)}</em> : null}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <BinderCard ref={held} sets={sets} day={day} forms={forms} made={made} />
    </div>
  );
}
