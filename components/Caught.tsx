"use client";

// The caught tracker: the ball beside an open book, how full a Pokédex is, and marking them on the shelf.
import { useRef, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { Undo2 } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { caughtIn, caughtList, gamesCaught, toggleCaught } from "@/lib/caught";
import { itemIconUrl } from "@/lib/itemIcons";
import { goodbye } from "./leave";
import styles from "./Caught.module.css";

export const useCaught = () => useSyncExternalStore(caughtList.subscribe, caughtList.get, caughtList.none);

/** The ball, or only its outline for someone still to catch. */
export const Ball = ({ full }: { full?: boolean }) => (
  <svg viewBox="0 0 40 40" className={styles.ball} data-full={full || undefined} aria-hidden>
    <circle cx="20" cy="20" r="17" className={styles.lower} />
    <path d="M3 20a17 17 0 0 1 34 0z" className={styles.upper} />
    <path d="M3 20h34" /><circle cx="20" cy="20" r="17" fill="none" />
    <circle cx="20" cy="20" r="5.5" className={styles.lower} />
  </svg>
);

/** Beside the open book, on every page: this one is caught, or not yet. */
export function CaughtButton({ id, name, dex = "" }: { id: number; name: string; dex?: string }) {
  const all = useCaught(), on = caughtIn(all, dex).has(id), ref = useRef<HTMLButtonElement>(null);
  const games = dex ? [] : gamesCaught(all, id).map((d) => d.code);
  function press() {
    const caught = toggleCaught(dex, id), ball = ref.current?.querySelector("svg");
    if (!caught) return playBook("lift");
    playBook("catch");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // It drops, rocks, and clicks shut.
    ball?.animate([
      { transform: "translateY(-26px) rotate(-200deg)", easing: "cubic-bezier(.5, 0, .9, .6)" }, { transform: "none", offset: .3 },
      { transform: "rotate(-24deg)", offset: .46 }, { transform: "rotate(20deg)", offset: .62 }, { transform: "rotate(-9deg)", offset: .76 }, { transform: "none", offset: .86 },
      { transform: "scale(1.18)", offset: .93 }, { transform: "none" },
    ], { duration: 720, easing: "ease-in-out" });
  }
  return (
    <button ref={ref} className={styles.button} aria-pressed={on} aria-label={`${name} is caught`} title={on ? `Caught${games.length ? ` in ${games.join(", ")}` : ""}` : `Mark ${name} as caught`} onClick={(e) => { e.stopPropagation(); press(); }}>
      <Ball full={on} />
      <span>{on ? "Caught" : "Not caught"}{games.length > 0 && <small>{games.length > 2 ? `${games.length} games` : games.join(", ")}</small>}</span>
    </button>
  );
}

/** How many of them are caught, as a road the ball rolls along. Nothing until there is one. */
export function CaughtRoad({ caught, of, what }: { caught: number; of: number; what: string }) {
  if (!caught || !of) return null;
  const done = caught === of;
  return (
    <div className={styles.road} data-done={done || undefined}>
      <p>{done ? `${what} complete` : `Caught ${caught} of ${of}`}</p>
      <div role="progressbar" aria-label={`${what}: caught`} aria-valuenow={caught} aria-valuemin={0} aria-valuemax={of} style={{ "--done": caught / of } as CSSProperties}>
        <i />
        {/* What the games give for a full Pokédex. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {done ? <img src={itemIconUrl("shiny-charm")} alt="" /> : <Ball full />}
      </div>
    </div>
  );
}

/** Along the bottom while books are being marked. */
export function MarkBar({ label, all, undo, onAll, onUndo, onDone }: { label: ReactNode; all: string | null; undo: boolean; onAll: () => void; onUndo: () => void; onDone: () => void }) {
  return (
    <div ref={goodbye} className={styles.bar} role="group" aria-label="Mark who you've caught">
      <Ball full />
      <p>{label}</p>
      <button onClick={onUndo} disabled={!undo} aria-label="Undo"><Undo2 size={19} aria-hidden /><span>Undo</span></button>
      {all && <button onClick={onAll}>{all}</button>}
      <button className={styles.done} onClick={onDone}>Done</button>
    </div>
  );
}
