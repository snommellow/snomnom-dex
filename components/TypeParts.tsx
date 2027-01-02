"use client";

// What the apps about types and moves share: the tabs of the types, a choice of a few words, and what is picked kept in the address.
import { useEffect, useRef, useSyncExternalStore, type CSSProperties, type RefObject } from "react";
import { menuIcon } from "@/lib/menuIcons";
import { formatTerm } from "@/lib/pokemonNames";
import { typesIn } from "@/lib/typeChart";
import { TYPE_COLOR } from "@/lib/typeColors";
import { inOrder, RULES } from "@/lib/typeMatch";
import { calm } from "./ready";
import shelf from "./Shelf.module.css";
import styles from "./TypeParts.module.css";

export const TYPES = inOrder(typesIn(RULES[0].gen));

// What is picked stands in the address, so coming back from a book finds it again.
const subscribe = (tell: () => void) => { addEventListener("hashchange", tell); return () => removeEventListener("hashchange", tell); };
export const goHash = (to: string) => { history.replaceState(null, "", `#${to}`); dispatchEvent(new HashChangeEvent("hashchange")); };
export const useHash = () => decodeURIComponent(useSyncExternalStore(subscribe, () => location.hash, () => "").slice(1));

/** Somewhere to choose from a few words, with the yellow sliding under what is on. */
export function Choice<T extends string | number>({ label, list, now, onPick }: { label: string; list: { is: T; name: string; off?: boolean }[]; now: T; onPick: (is: T) => void }) {
  return (
    <div className={styles.choice} role="group" aria-label={label} style={{ "--n": list.length, "--at": list.findIndex((l) => l.is === now) } as CSSProperties}>
      {list.map((l) => <button key={l.is} aria-pressed={l.is === now} disabled={l.off} onClick={() => onPick(l.is)}>{l.name}</button>)}
    </div>
  );
}

/** Keeps the tab that is on in view, without moving the page. */
function useInView(rail: RefObject<HTMLElement | null>, on: string) {
  useEffect(() => {
    const el = rail.current, tab = el?.querySelector<HTMLElement>("[aria-current]");
    if (el && tab) el.scrollTo({ left: tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2, behavior: calm() ? "auto" : "smooth" });
  }, [rail, on]);
}

/** Tabs in the bar, each with a Pokémon that stands for it. */
export function Rail({ label, tabs, now, onPick }: { label: string; tabs: { is: string; name: string; color: string; face: number }[]; now?: string; onPick: (is: string) => void }) {
  const rail = useRef<HTMLElement>(null);
  useInView(rail, now ?? "");
  return (
    <nav data-swipe ref={rail} className={`${shelf.rail} ${styles.rail}`} aria-label={label}>
      {tabs.map((t) => (
        <button key={t.is} style={{ "--r": t.color } as CSSProperties} aria-current={t.is === now || undefined} onClick={() => onPick(t.is)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={menuIcon(t.face)} alt="" />{t.name}
        </button>
      ))}
    </nav>
  );
}

/** Every type. */
export const TypeRail = ({ now, face, onPick }: { now?: string; face: (type: string) => number; onPick: (type: string) => void }) =>
  <Rail label="Types" tabs={TYPES.map((t) => ({ is: t, name: formatTerm(t), color: TYPE_COLOR[t], face: face(t) }))} now={now} onPick={onPick} />;
