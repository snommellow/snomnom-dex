"use client";

// Plays the movie that was made out of a card's own picture (components/movies). It begins where the card lies and ends there, and in between it never cuts. A card that lies face down is
// turned over first. A tap, or any key, goes straight to the end.
import { useEffect, useEffectEvent, useRef } from "react";
import { playBook } from "@/lib/bookSounds";
import { TOUCH } from "@/lib/cardSounds";
import type { ShownCard } from "@/lib/tcgSets";
import { smooth } from "./CardShow";
import { picture, show as glass, warm, type Look3D } from "./glass";
import { LANDS, leanOf, useLent, whenItFlows } from "./lend";
import type { ReadyMovie } from "./movies";
import { mix, type Place } from "./movies/engine";
import { playScore } from "./movies/sound";
import { within } from "./ready";
import { placeOf, shadowOf, twin } from "./twin";
import styles from "./CardShow.module.css";

export interface Playable extends ReadyMovie { card: HTMLImageElement }
export async function readyCard({ card, movie, ms }: { card: ShownCard; movie: ReadyMovie; ms: number }): Promise<Playable | undefined> {
  const [able, img] = await Promise.all([within(warm(), ms), within(picture(card.url || card.thumb), ms)]);
  return able && img ? { ...movie, card: img } : undefined;
}
const between = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
/** How long it takes to turn over, and how long the film is over what turned. */
const TURN = 820, OVER = 160;
const toward = (a: Place, b: Place, p: number): Place => ({ x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), w: mix(a.w, b.w, p), h: mix(a.h, b.h, p) });

export default function CardMovie({ card, play, open = false, place, from, onEnd, onDone }: {
  card: ShownCard; play: Playable; /** Its face is up already. */ open?: boolean; /** What stands there meanwhile. */ place?: () => HTMLElement | null | undefined; /** Where the card is on the screen. */ from: () => DOMRect | undefined;
  /** It is about to land where the card is, which is to lie there face up by then (`LANDS`). */ onEnd?: () => void; onDone: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null), into = useRef<HTMLDivElement>(null), clock = useRef<Animation | null>(null), hush = useRef<(ms?: number) => void>(() => {}), leaving = useRef<{ at: number; /** It came home by itself, and is nearly there. */ home: boolean; /** Where it was, when it was broken off on its way. */ was?: Place; box?: Place; real?: ReturnType<typeof twin> } | null>(null);
  const { movie, stage } = play, PRE = open ? 0 : TURN, ALL = PRE + movie.end * 1000, lent = useLent(place);
  const end = (home = false) => {
    const it = ref.current;
    if (leaving.current || !it) return;
    const at = Number(clock.current?.currentTime ?? 0), box = placeOf(from()), all = { fill: "forwards" as const };
    // In a pile the first picture is that of the card under it: only one that lies open is asked what it shows.
    const real = box && twin((open && place?.()?.querySelector("img")?.currentSrc) || card.url || card.thumb || play.card.src, box, shadowOf(place?.()));
    if (real) into.current!.append(real.img);
    const back = at - PRE > stage.away() * 1000;
    leaving.current = { at, home, was: back ? stage.place((at - PRE) / 1000) : undefined, box, real }; hush.current(back ? 900 : 420);
    if (!box || !clock.current) { lent.current(0); it.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, ...all }).finished.then(onDone, onDone); return; }
    // Broken off, what is there now goes over into the card.
    if (at > PRE && !back) {
      const still = document.createElement("canvas"); still.width = stage.canvas.width; still.height = stage.canvas.height; stage.draw((at - PRE) / 1000, { veil: 1 }); still.getContext("2d")!.drawImage(stage.canvas, 0, 0); still.style.zIndex = "3"; into.current!.append(still);
      still.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: "ease-in-out", ...all });
    }
    clock.current.play();
    onEnd?.();
    lent.current(LANDS);
    playBook("cardLand", 620);
    it.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, delay: 700, ...all }).finished.then(onDone, onDone);
  };
  const ended = useEffectEvent(() => end(true)), origin = useEffectEvent(() => placeOf(from())), shown = useEffectEvent((at: Place) => twin(place?.()?.querySelector("img")?.currentSrc || play.card.src, at, shadowOf(place?.()))), lying = useEffectEvent(() => (open ? 0 : leanOf(place?.())));
  useEffect(() => { const d = ref.current!; d.showModal(); d.focus({ preventScroll: true }); return () => d.close(); }, []);
  useEffect(() => {
    const it = ref.current!, on = into.current!, box = origin(), lean = lying(), front = open ? undefined : glass(on, play.card);
    stage.show(0); stage.into(on);
    const first = open && box ? shown(box) : undefined;
    if (first) on.append(first.img);
    let frame = 0, last = 0, usual = 99, slow = 0, W = 0, H = 0;
    const time = clock.current = it.animate([{ opacity: 1 }, { opacity: 1 }], { duration: ALL + 4000 });
    const paint = (tick: number) => {
      const now = Number(time.currentTime ?? 0), off = leaving.current, t = now - PRE;
      // Once the page's own card covers it, the drawn one goes: its edge is a little wider.
      const covered = off?.box && off.real?.img.complete && off.real.img.naturalWidth;
      stage.show(covered ? 1 - smooth(between(now - off.at, 540, 650)) : t >= 0 || off ? 1 : 0);
      // Turned over it is in the middle, and from there the film goes on.
      if (W !== innerWidth || H !== innerHeight) { W = innerWidth; H = innerHeight; const home = origin(); stage.fit(stage.middle()); stage.fit(open && box ? box : stage.middle(), home); }
      // What is round it goes while the card is on its way home, and is gone when it lies there.
      const middle = stage.middle(), round = (ms: number) => 1 - smooth(between(ms - PRE, stage.away() * 1000 + 500, ALL - PRE - 120)), gone = off && !off.home ? round(off.at) * (1 - smooth(between(now - off.at, 30, 680))) : round(now);
      if (front) {
        const come = smooth(between(now, 0, TURN * .8)), at = box ? toward(box, middle, come) : middle, k: Look3D = { ...at, rx: 0, ry: 180 * (1 - smooth(between(now, 60, TURN))) * Math.PI / 180, rz: lean * (1 - come), reveal: 0, a: 1, foil: 0, f: 0, window: 0, b: 0, l: -1.1, shade: smooth(between(now, 0, 500)) * gone, on: t < OVER && !off ? 1 : 0, light: [1, 1, 1], full: [1, 1, 1], t: now / 1000 };
        front.draw(k);
      }
      if (off?.home && off.box) {
        const s = Math.min(t / 1000, movie.end), is = stage.place(s), end = stage.place(movie.end), p = smooth(between(now - off.at, 0, LANDS - 40)), at = { x: is.x + (off.box.x - end.x) * p, y: is.y + (off.box.y - end.y) * p, w: is.w + (off.box.w - end.w) * p, h: is.h + (off.box.h - end.h) * p };
        // On its way it becomes the page's own card, which is sharper: over there nothing is left to change.
        off.real?.put(at, smooth(between(now - off.at, 60, 560)));
        stage.draw(s, { at, veil: gone });
      } else if (off?.box) {
        const p = smooth(between(now - off.at, 30, 680)), begun = off.at < PRE + 300;
        const lies = toward(off.was ?? (begun && box ? box : middle), off.box, p);
        off.real?.put(lies, smooth(between(now - off.at, 60, 520)));
        stage.draw(movie.end, { at: lies, veil: (begun ? between(off.at - PRE, 0, 300) * (1 - p) : gone) });
      } else if (t >= 0) {
        // Where it takes too long, fewer dots do as well.
        if (last && t < 300) usual = Math.min(usual, tick - last); else if (last && tick - last > usual * 1.6 && tick - last < 200 && ++slow > 14) { stage.slower(); slow = 0; }
        last = tick;
        if (first && box && t < 400) first.put(box, 1 - smooth(between(t, 20, 200)));
        stage.draw(t / 1000, { veil: smooth(between(t, 0, 560)) * gone });
      }
      frame = requestAnimationFrame(paint);
    };
    paint(performance.now());
    let over: ReturnType<typeof setTimeout> | undefined;
    const still = whenItFlows(time, () => {
      if (leaving.current) return;
      if (open) playBook("cardUp"); else playBook("cardTurn", (60 + TURN) / 2 - TOUCH.cardTurn * 1000);
      hush.current = playScore(movie, PRE / 1000);
      over = setTimeout(ended, ALL - LANDS);
    });
    return () => { still(); cancelAnimationFrame(frame); clearTimeout(over); hush.current(120); time.cancel(); front?.done(); first?.img.remove(); stage.out(); };
  }, [play, movie, stage, open, PRE, ALL]);

  return (
    <dialog ref={ref} className={styles.show} data-film="" data-movie="" aria-label={`${card.name}, a short film`} tabIndex={-1}
      onCancel={(e) => { e.preventDefault(); end(); }} onClose={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); end(); }} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}
      onKeyDown={(e) => { e.stopPropagation(); if (e.key !== "Tab" && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat) { e.preventDefault(); end(); } }}
    >
      <div ref={into} className={styles.stage} aria-hidden />
    </dialog>
  );
}
