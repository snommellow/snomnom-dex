"use client";

// The apps that belong to the cards, in the first line of the bar: on a phone they stand at the bottom, within reach of the thumb.
import { useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { playBook } from "@/lib/bookSounds";
import { APPS } from "@/lib/apps";
import { bag, inBag } from "@/lib/bag";
import { iconOf } from "@/lib/menuIcons";
import { giftLeft } from "@/lib/gift";
import { dayName } from "@/lib/market";
import AccountSwitch from "./AccountSwitch";
import { usePulls } from "./PullBox";
import { usePrices } from "./usePrices";
import { useWallet } from "./useWallet";
import styles from "./AppBar.module.css";

const never = () => () => {}, noDay = () => "";
/** Empty until the page is there: when it was built it was another day. */
export const useToday = () => useSyncExternalStore(never, dayName, noDay);
/** Each has its Pokémon, as on the menu. Kecleon keeps the shop, Delibird brings presents, Togepi brings luck, and Kangaskhan has the pouch. */
const hostOf = (href: string) => APPS.find((a) => a.href === href)!.host;
// eslint-disable-next-line @next/next/no-img-element
const face = (id: number) => <img src={iconOf(id)} alt="" draggable={false} />;
type App = "cards" | "market";
/** `onGift`, `onPulls` and `onBag` are for the page they open on; from the others they lead there. */
export default function AppBar({ at, onGift, onPulls, onBag }: { /** None on the page of the binders, which no button leads to any more: they open in the bag. */ at?: App; onGift?: () => void; onPulls?: () => void; onBag?: () => void }) {
  const { coins } = usePrices().mode, { packs } = usePulls(), w = useWallet(), today = useToday(), inside = inBag(useSyncExternalStore(bag.subscribe, bag.get, bag.none));
  const waits = !!today && (giftLeft(w, today, "pick") || giftLeft(w, today, "surprise"));
  const page = (app: App, href: string, icon: ReactNode, name: string) => <li><Link href={href} aria-current={at === app ? "page" : undefined}>{icon}<span>{name}</span></Link></li>;
  const here = (go: (() => void) | undefined, href: string, inside: ReactNode, name: string) => <li>{go ? <button title={name} onClick={() => { playBook("menu"); go(); }}>{inside}</button> : <Link href={href} title={name}>{inside}</Link>}</li>;
  return (
    <nav data-apps className={styles.apps} aria-label="Card apps">
      <ul>
        {page("cards", "/tcg", face(hostOf("/tcg")), "Cards")}
        {coins && page("market", "/market", face(352), "Market")}
      </ul>
      {/* These are no pages: what opens over this one stands apart. */}
      <ul className={styles.extra} aria-label="Gifts, pulls and bag">
        {coins && here(onGift, "/tcg#gift", <>{face(225)}<span><em>Daily </em>gift</span>{waits && <i role="img" aria-label="Something is waiting" />}</>, "Daily gift")}
        {(coins || packs > 0) && here(onPulls, "/tcg#pulls", <>{face(175)}<span><em>Your </em>pulls</span></>, "Your pulls")}
        {here(onBag, "/tcg#bag", <>{face(115)}<span>Bag</span>{inside > 0 && <small key={inside} aria-label={`${inside} to open`}>{inside.toLocaleString("en-US")}</small>}</>, "Bag")}
      </ul>
      <AccountSwitch />
    </nav>
  );
}
