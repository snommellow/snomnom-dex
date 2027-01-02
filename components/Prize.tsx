"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, type CSSProperties } from "react";
import { hush, playBook } from "@/lib/bookSounds";
import { dearOf, RUNS } from "@/lib/cardSounds";
import { tierOf } from "@/lib/openPack";
import { rareMarks } from "@/lib/rareMarks";
import { costs, shortly, type ShownCard } from "@/lib/tcgSets";
import RareMarks from "./RareMarks";
import styles from "./TcgPack.module.css";

const tight: typeof costs = (c, n = c.price ?? 0) => (matchMedia("(max-width: 760px)").matches ? shortly({ ...c, price: n }) : costs(c, n));

/** How rare it is and what it goes for, as it is turned: the marks land one after the other, each with its sound, and then the figure runs up. */
export default function Prize({ card, after = 0, quiet, fresh, among }: { /** Side by side with others, where there is little room on a phone. */ among?: boolean; /** It never came before. */ fresh?: boolean; card: ShownCard; /** Milliseconds until it can be seen. */ after?: number; quiet?: boolean }) {
  const row = useRef<HTMLSpanElement>(null), sum = useRef<HTMLElement>(null), { price, guess, rare } = card, really = card.real?.price ?? price, tier = tierOf(rare), marks = useMemo(() => rareMarks({ rare, set: card.set }), [rare, card.set]), times = marks.length, told = among ? tight : costs;
  const gap = tier ? 230 : 120, named = after + (tier ? times * gap + 170 : 120), shown = named;
  // A long price takes what room there is and no more: all of the line gets smaller with it, never over the next card or off the screen.
  useLayoutEffect(() => {
    const fit = () => {
      const line = row.current, el = sum.current;
      if (!line || !el) return;
      const said = el.textContent, { position, flexWrap, columnGap } = getComputedStyle(line), among = position === "absolute", it = among && flexWrap !== "nowrap" ? el : line, parts = [...line.children].filter((c) => getComputedStyle(c).position !== "absolute") as HTMLElement[];
      line.style.zoom = el.style.zoom = "";
      const room = among ? line.clientWidth : Math.min(innerWidth, line.closest("[data-stage]")?.clientWidth ?? innerWidth) - 24;
      el.textContent = told({ price, guess });
      const wide = it === el ? el.offsetWidth : getComputedStyle(line).display === "flex" ? parts.reduce((n, c) => n + c.offsetWidth, 0) + (parts.length - 1) * (parseFloat(columnGap) || 0) : line.offsetWidth;
      el.textContent = said;
      if (room > 0 && wide > room) it.style.zoom = String(Math.floor((room / wide) * 100) / 100);
    };
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [price, guess, rare, fresh, told]);
  useEffect(() => {
    // Bells for the good ones, a wooden note for the others: each shape has its own, and each is a little higher than the one before.
    if (!quiet) for (let i = 0; i < times; i++) playBook(tier ? `star${Math.min(3, i + 1 + (times === 1 && tier > 1 ? 1 : 0))}` as "star1" : marks[i].shape === "circle" ? "dot" : marks[i].shape === "star" ? "spark" : `mark${Math.min(4, i + 1)}` as "mark1", after + i * gap + (tier ? 290 : 200));
    const el = sum.current;
    if (!el || !price) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = told({ price, guess }); return; }
    // Two dollars are there at once and without a sound; two hundred climb, and all of it ends in a blow.
    const dear = dearOf(really ?? 0), long = RUNS[dear], climb = dear > 1 ? `climb${dear}` as "climb2" : undefined;
    let frame = 0, began = 0, climbs = false;
    const run = (now: number) => {
      began ||= now + shown;
      const t = Math.max(0, Math.min(1, (now - began) / long));
      if (climb && !quiet && !climbs && now >= began) { climbs = true; playBook(climb); }
      el.textContent = told({ price, guess }, price * (dear > 1 ? t ** 1.8 : 1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(run);
      else if (dear) { climbs = false; el.dataset.big = String(dear); if (!quiet) playBook(`priced${dear}` as "priced1"); }
    };
    frame = requestAnimationFrame(run);
    // Thrown aside on the way up, it is silent.
    return () => { cancelAnimationFrame(frame); if (climb && climbs) hush(climb); };
  }, [price, really, guess, tier, marks, times, gap, after, shown, quiet, told]);
  return (
    <span ref={row} className={styles.prize} data-tier={tier}>
      {times > 0 && <RareMarks marks={marks} title={rare} after={after} gap={gap} big={tier > 0} />}
      <span className={styles.said}>
        {/* The marks say it, and what they are called when one points at them. */}
        {rare && !times && <span className={styles.rare} style={{ "--late": `${named}ms` } as CSSProperties}>{rare}</span>}
        {price && <b ref={sum} className={styles.sum} style={{ "--late": `${shown - 40}ms` } as CSSProperties} aria-label={costs(card)}>{costs({ guess }, 0)}</b>}
      </span>
      {fresh && <b className={styles.fresh} style={{ "--late": `${quiet && !after ? 0 : shown + 160}ms` } as CSSProperties}>New</b>}
    </span>
  );
}
