"use client";

import type { CSSProperties } from "react";
import { useSyncExternalStore } from "react";
import { costs, type ShownCard } from "@/lib/tcgSets";
import { Corner } from "./Owned";
import { Small, Worth } from "./TcgParts";
import styles from "./TcgBook.module.css";

/** One of two ways to look at the pages, remembered for every binder. */
function remembered<A, B>(KEY: string, usual: A, other: B) {
  let now: A | B | undefined;
  const listeners = new Set<() => void>();
  return {
    subscribe: (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; },
    get: () => { if (now === undefined) try { now = localStorage.getItem(KEY) === String(other) ? other : usual; } catch { /* private browsing */ } return now ??= usual; },
    first: (): A | B => usual,
    set: (n: A | B) => { now = n; try { localStorage.setItem(KEY, String(n)); } catch { /* just this once */ } listeners.forEach((l) => l()); },
  };
}
/** How many pockets there are across a page. */
const pockets = remembered("snomnom-pockets", 3 as const, 4 as const), gaps = remembered("snomnom-gaps", false as const, true as const);
/** Whether those one doesn't have lie among one's own, in gray. */
export const useGaps = () => [useSyncExternalStore(gaps.subscribe, gaps.get, gaps.first), gaps.set] as const;
export const usePockets = () => [useSyncExternalStore(pockets.subscribe, pockets.get, pockets.first), pockets.set] as const;

export const wordsFor = (c: ShownCard) => `${c.name}, ${c.set.name} ${c.number}${c.price ? `, ${costs(c)}` : c.rare ? `, ${c.rare}` : ""}`;

/** A page of clear pockets. */
export default function TcgSheet({ cards, across, number, left, live = true, gray, onPick }: { cards: (ShownCard | null)[]; across: number; /** Of the page. */ number?: number; /** With its holes on the right. */ left?: boolean; live?: boolean; /** One that isn't there: it is only shown in gray. */ gray?: (c: ShownCard) => boolean; onPick: (at: number, from: HTMLElement) => void }) {
  return (
    <div className={styles.sheet} data-pockets data-left={left || undefined} data-small={across > 3 || undefined} style={{ "--across": across } as CSSProperties}>
      <ul aria-label={number ? `Page ${number}` : undefined}>
        {Array.from({ length: across * across }, (_, n) => {
          const c = cards[n];
          return (
            <li key={n} data-full={c ? "" : undefined} data-gray={(c && gray?.(c)) || undefined} style={{ "--i": n } as CSSProperties}>
              {c && <button data-key={c.number} tabIndex={live ? undefined : -1} onClick={(e) => onPick(n, e.currentTarget)} title={`${c.name}, ${c.set.name} ${c.number}`} aria-label={wordsFor(c)}><Small card={c} eager /><Corner url={c.url}><Worth card={c} marks /></Corner></button>}
            </li>
          );
        })}
      </ul>
      <p>{number}</p>
    </div>
  );
}
