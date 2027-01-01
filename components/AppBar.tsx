"use client";

// The apps that belong to the cards, in the first line of the bar: on a phone they stand at the bottom, within reach of the thumb.
import { useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { playBook } from "@/lib/bookSounds";
import { APPS } from "@/lib/apps";
import { iconOf } from "@/lib/menuIcons";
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
/** Each has its Pokémon, as on the menu. Kecleon keeps the shop, Delibird brings presents, and Togepi brings luck. */
const hostOf = (href: string) => APPS.find((a) => a.href === href)!.host;
// eslint-disable-next-line @next/next/no-img-element
const face = (id: number) => <img src={iconOf(id)} alt="" draggable={false} />;
type App = "cards" | "binder" | "market";
/** `onGift` and `onPulls` are for the page they open on; from the others they lead there. */
export default function AppBar({ at, onGift, onPulls }: { at: App; onGift?: () => void; onPulls?: () => void }) {
  const { coins } = usePrices().mode, mine = Object.keys(useBinder()).length, { packs } = usePulls(), w = useWallet(), today = useToday();
  const waits = !!today && (giftLeft(w, today, "pick") || giftLeft(w, today, "surprise"));
  const page = (app: App, href: string, icon: ReactNode, name: string, many = 0) => <li><Link href={href} aria-current={at === app ? "page" : undefined}>{icon}<span>{name}</span>{many > 0 && <small>{many.toLocaleString("en-US")}</small>}</Link></li>;
  const here = (go: (() => void) | undefined, href: string, inside: ReactNode, name: string) => <li>{go ? <button title={name} onClick={() => { playBook("menu"); go(); }}>{inside}</button> : <Link href={href} title={name}>{inside}</Link>}</li>;
  return (
    <nav data-apps className={styles.apps} aria-label="Card apps">
      <ul>
        {page("cards", "/tcg", face(hostOf("/tcg")), "Cards")}
        {page("binder", "/binder", face(hostOf("/binder")), "Binder", mine)}
        {coins && page("market", "/market", face(352), "Market")}
      </ul>
      {/* These are no pages: what opens over this one stands apart. */}
      {(coins || packs > 0) && <ul className={styles.extra} aria-label="Gifts and pulls">
        {coins && here(onGift, "/tcg#gift", <>{face(225)}<span>Daily gift</span>{waits && <i role="img" aria-label="Something is waiting" />}</>, "Daily gift")}
        {here(onPulls, "/tcg#pulls", <>{face(175)}<span>Your pulls</span></>, "Your pulls")}
      </ul>}
    </nav>
  );
}
