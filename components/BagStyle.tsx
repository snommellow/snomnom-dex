"use client";

// The bag looks like the one of whichever game one likes best, or by itself like that of the game its packs are from. Each key in here looks like its game.
import { useId, useRef, useSyncExternalStore } from "react";
import { Check } from "lucide-react";
import { pocketPicture } from "@/lib/pocketItems";
import { BAGS } from "@/lib/shopGame";
import { dots } from "./dots";
import { wordStore } from "./shelfMoves";
import looks from "./GameLook.module.css";
import styles from "./BagStyle.module.css";

const store = wordStore("snomnom-bag-style", ["auto", ...BAGS.map((l) => l.look)], "auto");
/** The one that was picked, if any. */
export const useBagStyle = () => { const now = useSyncExternalStore(store.subscribe, store.get, store.first); return BAGS.find((l) => l.look === now); };

export default function BagStyle({ look, reveal }: { /** The one there is now. */ look: string; /** What changes opens up from the key. */ reveal: (from: HTMLElement, change: () => void) => void }) {
  const id = useId(), now = useBagStyle(), key = useRef<HTMLButtonElement>(null), menu = useRef<HTMLDivElement>(null);
  const pick = (look: string) => { menu.current?.hidePopover(); if (look !== (now?.look ?? "auto") && key.current) reveal(key.current, () => store.set(look)); };
  return <>
    <button ref={key} className={styles.key} data-press="swap" popoverTarget={id} title="Bag style" aria-label={`Bag style: ${now?.name ?? "Automatic"}`}>{/* eslint-disable-next-line @next/next/no-img-element */}
      <img data-item={look === "POKO" ? undefined : ""} src={pocketPicture(look, "bag")} alt="" draggable={false} /><span>Bag style</span></button>
    <div ref={menu} id={id} popover="auto" className={styles.menu} role="group" aria-label="Bag style">
      <button className={styles.auto} data-press="swap" aria-pressed={!now} onClick={() => pick("auto")}><span>Automatic<small>Like the game your packs are from</small></span>{!now && <Check size={20} strokeWidth={3.4} aria-hidden />}</button>
      <ul className={styles.games}>{BAGS.map((l) => <li key={l.look} className={`${looks.look} ${dots.variable}`} data-look={l.look} data-dots={l.era === "now" ? undefined : l.era}><button data-press="swap" aria-pressed={now?.look === l.look} onClick={() => pick(l.look)}><span>{l.name}</span>{now?.look === l.look && <Check size={18} strokeWidth={3.4} aria-hidden />}</button></li>)}</ul>
    </div>
  </>;
}
