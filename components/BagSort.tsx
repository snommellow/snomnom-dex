"use client";

// The order of what is in the bag, on a key in the bar at the bottom, where the games say which key sorts. Each press goes on to the next.
import { useSyncExternalStore } from "react";
import { ArrowDownWideNarrow } from "lucide-react";
import { wordStore } from "./shelfMoves";
import styles from "./BagSort.module.css";

const ORDERS = { new: "Newest", kind: "Type", name: "A to Z", many: "Most" } as const;
export type BagOrder = keyof typeof ORDERS;
const ALL = Object.keys(ORDERS) as BagOrder[], store = wordStore("snomnom-bag-sort", ALL, "new");
export const useBagOrder = () => useSyncExternalStore(store.subscribe, store.get, store.first);

export default function BagSort({ className }: { className: string }) {
  const now = useBagOrder();
  return (
    <button className={`${className} ${styles.key}`} data-press="swap" title="Sort by" aria-label={`Sort by: ${ORDERS[now]}`} onClick={() => store.set(ALL[(ALL.indexOf(now) + 1) % ALL.length])}>
      <ArrowDownWideNarrow size={20} strokeWidth={2.6} aria-hidden /><em>Sort:</em>
      {/* All of them lie here, so that the key is as wide as the longest. */}
      <span>{ALL.map((o) => <span key={o} data-on={o === now || undefined}>{ORDERS[o]}</span>)}</span>
    </button>
  );
}
