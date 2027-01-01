"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { EVERYTHING, sieving, type Sieve } from "@/lib/setSieve";
import { goodbye } from "./leave";
import ItemPic from "./ItemPic";
import shelf from "./Shelf.module.css";
import styles from "./TcgClient.module.css";

/** Which sets are on the shelves: like the options of the Pokédex. */
export default function TcgFilter({ sieve, found, cards, onSieve }: { sieve: Sieve; /** So many sets are left. */ found: number; /** Or so many cards, where only those are shown. */ cards?: number; onSieve: (s: Sieve) => void }) {
  const [open, setOpen] = useState(false), ref = useRef<HTMLDivElement>(null), on = sieving(sieve);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); }, key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); ref.current?.querySelector("button")?.focus({ preventScroll: true }); } };
    addEventListener("pointerdown", away);
    addEventListener("keydown", key);
    return () => { removeEventListener("pointerdown", away); removeEventListener("keydown", key); };
  }, [open]);
  const pick = <K extends keyof Sieve>(what: K, options: (readonly [Sieve[K], string])[]) => (
    <div className={shelf.which} data-two={options.length === 2 || undefined}>{options.map(([value, label]) => <button key={label} aria-pressed={sieve[what] === value} onClick={() => { if (sieve[what] !== value) onSieve({ ...sieve, [what]: value }); }}>{label}</button>)}</div>
  );
  return (
    <div className={shelf.drop} ref={ref}>
      <button className={shelf.tool} data-on={on > 0 || undefined} onClick={() => { playBook("menu"); setOpen(!open); }} aria-expanded={open} aria-label={`Filter${on ? `, ${on} on` : ""}`}><SlidersHorizontal size={20} aria-hidden /><span>Filter{on > 0 && ` (${on})`}</span></button>
      {open && (
        <div ref={goodbye} className={`${shelf.menu} ${styles.filter}`}>
          <section><h3><ItemPic of="movie" />Cards</h3>{pick("movies", [[false, "All"], [true, "With a movie"]])}</section>
          <section><h3><ItemPic of="packs" />Packs</h3>{pick("packs", [[false, "Every set"], [true, "Can be opened"]])}</section>
          <section><h3><ItemPic of="mine" />My binder</h3>{pick("mine", [[null, "All"], ["have", "Started"], ["none", "Not started"]])}</section>
          <section><h3><ItemPic of="app" />Cards from</h3>{pick("from", [[null, "All"], ["print", "Printed"], ["app", "Pocket app"]])}</section>
          <section><h3><ItemPic of="newest" />Order</h3>{pick("oldest", [[false, "Newest first"], [true, "Oldest first"]])}</section>
          <footer><p role="status">{sieve.movies ? (cards === undefined ? "Looking…" : `${cards} ${cards === 1 ? "card" : "cards"}`) : `${found} ${found === 1 ? "set" : "sets"}`}</p><button disabled={!on} onClick={() => onSieve(EVERYTHING)}><RotateCcw size={18} strokeWidth={2.8} aria-hidden />Reset</button></footer>
        </div>
      )}
    </div>
  );
}
