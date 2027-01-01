"use client";

// A card with a movie is held down to go into it, as with the immersive cards of TCG Pocket: it comes closer under the finger, and from there its movie goes on.
import { useEffect, useRef, useState, type PointerEvent, type ReactNode, type RefObject } from "react";
import type { ShownCard } from "@/lib/tcgSets";
import CardPlay, { readyPlay, type Play } from "./CardPlay";
import { hasMovie } from "./movies";
import { calm } from "./ready";

/** So long it is held until its movie begins, and so far the finger may stray meanwhile. */
const HOLD = 520, STRAY = 12;
/** A press shorter than this is a tap. */
const TAP = 260;

interface Press { from: number; x: number; y: number; moves: Animation[]; timer: ReturnType<typeof setTimeout> }
interface Hold { film: ReactNode; /** It can be held, and something comes of it. */ can: boolean; /** What was pressed just now was a hold: its click counts for nothing. */ held: () => boolean; on: { onPointerDown: (e: PointerEvent) => void; onPointerMove: (e: PointerEvent) => void; onPointerUp: () => void; onPointerCancel: () => void; onContextMenu: (e: React.MouseEvent) => void } }
export function useHold(card: ShownCard, place: RefObject<HTMLElement | null>, onStart: () => void): Hold {
  const [film, setFilm] = useState<{ card: ShownCard; play: Play } | null>(null), can = !!card.set.id && hasMovie(card), now = useRef<Press | null>(null), long = useRef(false), last = useRef("");
  /** Meanwhile it lies level, as it does when its movie begins (Tilt). */
  const level = (on: boolean) => { place.current?.toggleAttribute("data-level", on); };
  const drop = () => {
    const h = now.current;
    now.current = null;
    if (!h) return;
    clearTimeout(h.timer);
    level(false);
    long.current = performance.now() - h.from > TAP;
    // Let go too soon, it goes back the way it came.
    for (const a of h.moves) { a.updatePlaybackRate(-2.4); a.play(); a.finished.then(() => a.cancel(), () => {}); }
  };
  useEffect(() => () => { const h = now.current; now.current = null; if (h) { clearTimeout(h.timer); h.moves.forEach((a) => a.cancel()); } }, [card]);
  /** The finger is still down when the movie begins: letting go is no tap, neither on the movie nor beside the card. */
  const deaf = () => {
    const stop = (e: Event) => { e.stopPropagation(); e.preventDefault(); }, off = () => { removeEventListener("pointerup", up, true); removeEventListener("pointercancel", up, true); setTimeout(() => removeEventListener("click", stop, true), 300); }, up = () => off();
    addEventListener("click", stop, true); addEventListener("pointerup", up, true); addEventListener("pointercancel", up, true);
  };
  const begin = (e: PointerEvent) => {
    long.current = false; last.current = e.pointerType;
    const it = place.current;
    if (!can || !it || film || now.current || !e.isPrimary || e.button || calm()) return;
    const coming = readyPlay(card, 8000).catch(() => undefined);
    const info = it.closest("dialog")?.querySelector<HTMLElement>("[data-info]"), timing = { duration: HOLD - 90, delay: 90, easing: "cubic-bezier(.35, 0, .4, 1)", fill: "both" as const };
    const moves = [it.animate([{ scale: "1" }, { scale: "1.07" }], timing), ...(info ? [info.animate([{ filter: "brightness(1)" }, { filter: "brightness(.4)" }], timing)] : [])];
    const mine: Press = { from: performance.now(), x: e.clientX, y: e.clientY, moves, timer: setTimeout(() => {
      // Held until all of it has come: then it begins, unless one let go meanwhile.
      void coming.then((play) => {
        if (now.current !== mine) return;
        if (!play) { drop(); return; }
        now.current = null; long.current = true;
        deaf(); onStart(); navigator.vibrate?.(12);
        setFilm({ card, play });
        // The movie has taken the card over by then, just as large as it was.
        setTimeout(() => { moves.forEach((a) => a.cancel()); level(false); }, 900);
      });
    }, HOLD) };
    now.current = mine; level(true);
  };
  return {
    can, held: () => long.current,
    film: film && <CardPlay open card={film.card} play={film.play} place={() => place.current} from={() => place.current?.getBoundingClientRect()} onDone={() => { setFilm(null); place.current?.focus({ preventScroll: true }); }} />,
    on: {
      onPointerDown: begin,
      onPointerMove: (e) => { const h = now.current; if (h && Math.hypot(e.clientX - h.x, e.clientY - h.y) > STRAY) drop(); },
      onPointerUp: drop, onPointerCancel: drop,
      // A phone would offer to save the picture.
      onContextMenu: (e) => { if (can && last.current !== "mouse") e.preventDefault(); },
    },
  };
}
