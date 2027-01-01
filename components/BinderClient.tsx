"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { ArrowLeft, Settings } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { MusicButton } from "./Music";
import { usePricedSets } from "./usePrices";
import AutoBinder from "./AutoBinder";
import { goOff, leave } from "./leave";
import SetsTab from "./SetsTab";
import type { World } from "@/lib/shopPlace";
import type { SetFace, TcgSeries } from "@/lib/tcgSets";
import MyBinders, { shutOf, useBinders } from "./MyBinders";
import BinderBook from "./BinderBook";
import { placeOf } from "./BinderCover";
import { binders } from "@/lib/binders";
import { useBinder } from "./Owned";
import AccountSwitch from "./AccountSwitch";
import AppBar from "./AppBar";
import WalletButton from "./WalletButton";
import { useCopies } from "./useWallet";
import RegionWall from "./RegionWall";
import PullBox, { looseCards } from "./PullBox";
import ItemPic from "./ItemPic";
import shelf from "./Shelf.module.css";
import bar from "./CardBar.module.css";
import styles from "./Collect.module.css";

const TABS = ["yours", "sets", "box"] as const;
type Tab = (typeof TABS)[number];

/** The binders on their shelf, and the one that lies open. The address says which, so the way back closes it. */
export default function BinderClient({ world, series, sets: today, day, forms }: { world: World; series: TcgSeries[]; sets: SetFace[]; day: string; forms: Record<string, number> }) {
  const sets = usePricedSets(today);
  const [open, setOpen] = useState<string | null>(null), cards = useBinder(), made = useBinders(), seen = useCopies(), pulled = looseCards(seen, cards), [options, setOptions] = useState(false), [from, setFrom] = useState<"left" | "right">();
  const tab: Tab = open === "box" || open === "sets" ? open : "yours", shut = useMemo(() => shutOf(cards, made), [cards, made]);
  // The binder that lies open, over the shelf it came from.
  const [lying, setLying] = useState<{ id: string; book?: HTMLElement; swap?: number } | null>(null), at = lying ? shut.findIndex((b) => b.id === lying.id) : -1;
  useEffect(() => {
    const read = () => { const id = decodeURIComponent(location.hash.slice(1)) || null; setOpen(id); if (id && (id === "all" || binders.get().some((b) => b.id === id))) setLying((was) => (was?.id === id ? was : { id })); }, soon = setTimeout(read);
    addEventListener("popstate", read);
    return () => { clearTimeout(soon); removeEventListener("popstate", read); };
  }, []);
  const goTo = (id: string | null) => { history.pushState(null, "", id ? `#${encodeURIComponent(id)}` : location.pathname); flushSync(() => setOpen(id)); };
  const lift = (id: string, book?: HTMLElement, swap?: number) => { setLying({ id, book, swap }); goTo(id); };
  const putBack = (after?: () => void) => {
    const id = lying?.id;
    setLying(null);
    if (open === id) goTo(null);
    // Deleted: it stands there once more, and then sinks away.
    if (after) requestAnimationFrame(() => leave(document.querySelector<HTMLElement>(`[data-shelf="${CSS.escape(placeOf(id!))}"]`), after));
  };
  const show = (next: Tab) => { if (next === tab) return; const on = TABS.indexOf(next) > TABS.indexOf(tab); playBook("slide"); goOff(document.querySelector("main"), () => { setFrom(on ? "right" : "left"); goTo(next === "yours" ? null : next); scrollTo(0, 0); }, `translateX(${on ? -9 : 9}vw)`); };
  return (
    <div data-room className={`${shelf.room} ${styles.room}`} style={{ "--wall": "#6b2a2f" } as CSSProperties}>
      <RegionWall region="Kanto" />
      <header className={`${shelf.bar} ${bar.bar}`}>
        <div data-lines className={`${shelf.row} ${styles.row}`}><div>
          <Link href="/" className={shelf.back} title="Back to menu" aria-label="Back to menu"><ArrowLeft size={22} aria-hidden /></Link>
          <h1>Binder</h1>
          <AppBar at="binder" />
          <WalletButton />
          <button className={shelf.tool} title="Settings" aria-label="Settings" onClick={() => { playBook("menu"); setOptions(true); }}><Settings size={20} aria-hidden /></button>
          <MusicButton />
        </div><div>
          <nav className={styles.kinds} aria-label="Your cards" style={{ "--at": TABS.indexOf(tab) } as CSSProperties}>
            <button aria-current={tab === "yours" ? "page" : undefined} onClick={() => show("yours")}><ItemPic of="mine" />Yours</button>
            <button aria-current={tab === "sets" ? "page" : undefined} onClick={() => show("sets")}><ItemPic of="sets" />Sets</button>
            <button aria-current={tab === "box" ? "page" : undefined} onClick={() => show("box")}><ItemPic of="packs" />Pull box{pulled > 0 && <small>{pulled.toLocaleString("en-US")}</small>}</button>
          </nav>
          <AccountSwitch />
        </div></div>
      </header>
      <main key={tab} className={styles.main} data-from={from}>{tab === "sets" ? <SetsTab world={world} series={series} sets={sets} day={day} forms={forms} made={made} /> : tab === "box" ? <PullBox sets={sets} day={day} forms={forms} made={made} /> : <MyBinders world={world} shut={shut} made={made} onOpen={lift} />}</main>
      {lying && at >= 0 && <BinderBook key={lying.id} it={shut[at]} near={[shut[at - 1], shut[at + 1]]} book={lying.book} swap={lying.swap} gone={open !== lying.id} sets={sets} day={day} forms={forms} world={world} onGoTo={(id, swap) => lift(id, undefined, swap)} onClose={putBack} />}
      {options && <AutoBinder onClose={() => setOptions(false)} />}
    </div>
  );
}
