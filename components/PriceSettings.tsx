"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import Link from "next/link";
import { Save, Settings } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { playMode, PLAYS } from "@/lib/playMode";
import { priceMode, type PriceMode, type When } from "@/lib/priceMode";
import { RATE, type Told } from "@/lib/tcgSets";
import { goodbye, goOff } from "./leave";
import { usePrices } from "./usePrices";
import shelf from "./Shelf.module.css";
import styles from "./TcgClient.module.css";

/** The settings of the TCG Dex: which prices it shows. */
export default function PriceSettings({ room }: { room: RefObject<HTMLElement | null> }) {
  const [open, setOpen] = useState(false), [failed, setFailed] = useState(false), ref = useRef<HTMLDivElement>(null), { mode } = usePrices(), [picked, setPicked] = useState<PriceMode | null>(null), at = picked ?? mode;
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); }, key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); ref.current?.querySelector("button")?.focus({ preventScroll: true }); } };
    addEventListener("pointerdown", away);
    addEventListener("keydown", key);
    return () => { removeEventListener("pointerdown", away); removeEventListener("keydown", key); };
  }, [open]);
  const set = async (next: Partial<PriceMode>) => {
    const to = { ...at, ...next }, main = () => room.current?.querySelector("main");
    playBook("tick");
    setPicked(to);
    setFailed(false);
    const go = (go: () => void) => goOff(main(), () => { go(); requestAnimationFrame(() => { if (!matchMedia("(prefers-reduced-motion: reduce)").matches) main()?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" }); }); }, "none"), fine = next.coins === undefined ? await priceMode.set(to, go) : await playMode.set(next.coins ? "adventure" : "creative", go);
    if (!fine) setFailed(true);
    setPicked(null);
  };
  const pick = <T,>(name: string, value: T, options: readonly (readonly [T, string])[], on: (v: T) => void) => <section role="group" aria-label={name}><h3>{name}</h3><div className={shelf.which} data-two={options.length === 2 || undefined}>{options.map(([v, label]) => <button key={label} aria-pressed={value === v} onClick={() => { if (value !== v) on(v); }}>{label}</button>)}</div></section>;
  const WHEN = [["now", "Today"], ["then", "Back then"]] as const, old = at.cards === "then" || at.packs === "then";
  return (
    <div className={shelf.drop} ref={ref}>
      <button className={shelf.tool} data-on={(!at.coins && (old || at.told)) || undefined} onClick={() => { playBook("menu"); setOpen(!open); }} aria-expanded={open} title="Settings" aria-label="Settings"><Settings size={20} aria-hidden /></button>
      {open && (
        <div ref={goodbye} className={`${shelf.menu} ${styles.filter} ${styles.prices}`}>
          {pick("Mode", at.coins, [[true, PLAYS.adventure.name], [false, PLAYS.creative.name]], (coins) => void set({ coins }))}
          <div className={styles.when} data-shut={at.coins || undefined} inert={at.coins}><div>
            {pick<Told | undefined>("Prices in", at.told, [[undefined, "Dollars"], ["real", "Converted"], ["game", "Pokédollars"]], (told) => void set({ told }))}
            <div className={styles.when} data-shut={at.told === "game" || undefined} inert={at.told === "game"}><div>{pick<When>("Cards", at.cards, WHEN, (cards) => void set({ cards }))}
            {pick<When>("Packs and boxes", at.packs, WHEN, (packs) => void set({ packs }))}</div></div>
          </div></div>
          <p role="status">{failed ? "Those prices didn’t load. Try again." : at.coins ? "You pay for packs, boxes and cards with Pokédollars, and can sell what you got that way." : at.told === "game" ? "Just look through the cards. Prices are the ones of Adventure, and still nothing costs anything." : old ? "Cards at their oldest known price, packs at what shops asked when they were new. A * is an estimate." : "Just look through the cards. Prices are what they really sell for now, and a * is an estimate."}{!failed && !at.coins && at.told === "real" && ` $1 makes ₽${RATE}.`}</p>
          <Link href="/settings" className={styles.saves} onClick={() => playBook("tick")}><Save size={19} strokeWidth={2.5} aria-hidden />Save or reset</Link>
        </div>
      )}
    </div>
  );
}
