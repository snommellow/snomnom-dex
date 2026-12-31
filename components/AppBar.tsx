"use client";

// The apps that belong to the cards, in the first line of the bar: on a phone they stand at the bottom, within reach of the thumb.
import { useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { BookOpen, Gift, Layers, PackageOpen, Store } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { giftLeft } from "@/lib/gift";
import { dayName } from "@/lib/market";
import { usePulls } from "./PullBox";
import { useBinder } from "./Owned";
import { usePrices } from "./usePrices";
import { useWallet } from "./useWallet";
import styles from "./AppBar.module.css";

const never = () => () => {}, noDay = () => "";
/** Empty until the page is there: when it was built it was another day. */
export const useToday = () => useSyncExternalStore(never, dayName, noDay);
type App = "cards" | "binder" | "market";
/** `onGift` and `onPulls` are for the page they open on; from the others they lead there. */
export default function AppBar({ at, onGift, onPulls }: { at: App; onGift?: () => void; onPulls?: () => void }) {
  const { coins } = usePrices().mode, mine = Object.keys(useBinder()).length, { packs } = usePulls(), w = useWallet(), today = useToday();
  const waits = !!today && (giftLeft(w, today, "pick") || giftLeft(w, today, "surprise"));
  const page = (app: App, href: string, icon: ReactNode, name: string, many = 0) => <li><Link href={href} aria-current={at === app ? "page" : undefined}>{icon}<span>{name}</span>{many > 0 && <small>{many.toLocaleString("en-US")}</small>}</Link></li>;
  const here = (go: (() => void) | undefined, href: string, inside: ReactNode) => <li>{go ? <button onClick={() => { playBook("menu"); go(); }}>{inside}</button> : <Link href={href}>{inside}</Link>}</li>;
  return (
    <nav data-apps className={styles.apps} aria-label="Card apps">
      <ul>
        {page("cards", "/tcg", <Layers aria-hidden />, "Cards")}
        {page("binder", "/binder", <BookOpen aria-hidden />, "Binder", mine)}
        {coins && page("market", "/market", <Store aria-hidden />, "Market")}
        {coins && here(onGift, "/tcg#gift", <><Gift aria-hidden /><span>Daily gift</span>{waits && <i role="img" aria-label="Something is waiting" />}</>)}
        {(coins || packs > 0) && here(onPulls, "/tcg#pulls", <><PackageOpen aria-hidden /><span>Your pulls</span></>)}
      </ul>
    </nav>
  );
}
