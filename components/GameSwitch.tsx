"use client";

import { useId, useRef, type CSSProperties } from "react";
import { ChevronDown } from "lucide-react";
import { GAMES, gameOf } from "@/lib/games";
import styles from "./GameSwitch.module.css";

const GENS = [...new Set(GAMES.map((g) => g.gen))];

/** Picks the game the pages are about, by generation. The games this Pokémon isn't in can't be picked. */
export default function GameSwitch({ game, available, reset, inPage, leaving, onPick, onClosed }: {
  // None for every game together.
  game?: string;
  available: Set<string>;
  // What to call the choice of no game in particular, where there is one.
  reset?: string;
  // Among the text of a page, where there is no room above the book.
  inPage?: boolean;
  leaving?: boolean;
  onPick: (code: string | null) => void;
  // A tap beside the menu only closes the menu.
  onClosed: () => void;
}) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null), menu = useRef<HTMLDivElement>(null);
  const now = gameOf(game);
  const choose = (code: string | null) => { menu.current?.hidePopover(); button.current?.focus({ preventScroll: true }); onPick(code); };

  return (
    <div className={styles.wrap} data-in-page={inPage || undefined} data-leaving={leaving || undefined} data-holds>
      <button ref={button} className={styles.button} popoverTarget={id} aria-label={`Game: ${now ? `Generation ${now.gen}, ${now.name}` : reset}. Change`} title="Change game">
        {now ? <><b>Gen {now.gen}</b><span>{now.name}</span></> : <span>{reset}</span>}
        <ChevronDown size={19} strokeWidth={3} aria-hidden />
      </button>
      <div
        ref={menu} id={id} popover="auto" className={styles.menu} role="group" aria-label="Game"
        onClick={(e) => e.stopPropagation()}
        onBeforeToggle={(e) => {
          if (e.newState !== "open") return onClosed();
          // Right under the button, or as low as it still fits.
          const at = button.current!.getBoundingClientRect(), style = e.currentTarget.style;
          style.setProperty("--x", `${at.left}px`);
          style.setProperty("--y", `${at.bottom + 6}px`);
        }}
      >
        {reset && <button className={styles.all} aria-pressed={!now} onClick={() => choose(null)}>{reset}</button>}
        {GENS.map((gen) => (
          <div key={gen} className={styles.gen} role="group" aria-label={`Generation ${gen}`}>
            <b aria-hidden>Gen {gen}</b>
            {GAMES.filter((g) => g.gen === gen).map((g) => (
              <button key={g.code} aria-pressed={g === now} disabled={!available.has(g.code)} style={{ "--n": g.name.length } as CSSProperties} onClick={() => choose(g.code)}>{g.name}</button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
