"use client";

// Getting about on the shelves. Shared by the Pokédex and the Trainers page.
import { flushSync } from "react-dom";
import { OPENS, playMode } from "@/lib/playMode";
import { goOff } from "./leave";
import { morphShelf } from "./morphShelf";
import { turnShelf } from "./turnShelf";

// Rolls along the shelves to it and settles there. A long way off, it skips the middle while it is going fastest.
export function glideTo(target: Element) {
  const goal = () => Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, scrollY + target.getBoundingClientRect().top - parseFloat(getComputedStyle(target).scrollMarginTop)));
  const from = scrollY, way = goal() - from;
  if (Math.abs(way) < 4 || matchMedia("(prefers-reduced-motion: reduce)").matches) return holdInView(target);
  const seen = Math.sign(way) * Math.min(Math.abs(way), innerHeight * 5), length = 480 + 420 * Math.min(1, Math.abs(seen) / (innerHeight * 5));
  const start = performance.now(), stop = new AbortController();
  for (const event of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(event, () => stop.abort(), { signal: stop.signal, passive: true });
  const step = (now: number) => {
    if (stop.signal.aborted) return;
    const t = Math.min(1, Math.max(0, (now - start) / length)), gone = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
    scrollTo(0, t < .5 ? from + seen * gone : goal() - seen * (1 - gone));
    if (t < 1) return void requestAnimationFrame(step);
    stop.abort();
    holdInView(target);
  };
  requestAnimationFrame(step);
}

// Covers that load on the way can move it, so stay on it for a moment, unless the reader scrolls on.
export function holdInView(target: Element) {
  const until = performance.now() + 900, stop = new AbortController();
  for (const event of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(event, () => stop.abort(), { signal: stop.signal, passive: true });
  const hold = () => {
    if (stop.signal.aborted) return;
    target.scrollIntoView();
    if (performance.now() < until) requestAnimationFrame(hold);
    else stop.abort();
  };
  hold();
}

// How the shelf shows everyone, remembered for the next visit.
export const VIEWS = ["covers", "spines", "list", "icons"] as const;
export type ShelfView = (typeof VIEWS)[number] | "shop";
export interface ViewStore { views: readonly ShelfView[]; subscribe: (listener: () => void) => () => void; get: () => ShelfView; first: () => ShelfView; set: (view: ShelfView) => void }
/** One of a few words, kept on this computer. */
export const wordStore = <T extends string>(key: string, views: readonly T[], first: T, /** What it is as long as nobody chose one. */ unset: () => T = () => first) => {
  let now: T | undefined;
  const listeners = new Set<() => void>();
  return {
    views,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    get: () => {
      if (now === undefined) try { now = views.find((v) => v === localStorage.getItem(key)); } catch { /* private browsing */ }
      return now ??= unset();
    },
    first: () => first,
    set: (view: T) => {
      now = view;
      try { localStorage.setItem(key, view); } catch { /* private browsing: just this once */ }
      listeners.forEach((l) => l());
    },
  };
};
const viewStore: (key: string, views: readonly ShelfView[], first: ShelfView, unset?: () => ShelfView) => ViewStore = wordStore;
export const shelfView = viewStore("snomnom-shelf-view", VIEWS, "covers");
/** The sets of cards: the packs with their best cards, or each as a book, or the packs alone, to buy. */
export const tcgView = viewStore("snomnom-tcg-view", ["list", "shop", "covers", "spines"], "list", () => { const play = playMode.chosen(); return play ? OPENS[play] : "list"; });
playMode.follow((play) => tcgView.set(OPENS[play]));

/** Shows the shelf another way, staying at the same book. */
export function showAs(room: HTMLElement, view: ShelfView, store = shelfView) {
  const was = store.get();
  if (view === was) return;
  const bar = room.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
  const books = () => [...room.querySelectorAll<HTMLElement>("[data-shelf]")];
  const first = books().find((el) => el.getBoundingClientRect().bottom > bar + 60);
  const key = first && first.getBoundingClientRect().top < innerHeight * 0.4 ? first.dataset.shelf : undefined;
  // Packs with their cards are nothing that a book could turn or shrink into: they make way for the shelves.
  if (!store.views.includes("icons") && (was === "list" || view === "list")) return goOff(room.querySelector("main"), () => {
    store.set(view);
    requestAnimationFrame(() => { const main = room.querySelector("main"); if (!matchMedia("(prefers-reduced-motion: reduce)").matches) main?.animate([{ opacity: 0, transform: "translateY(3vh)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.2, .8, .3, 1)" }); });
  });
  const small = (v: ShelfView) => v === "list" || v === "icons";
  void (small(view) || small(was) ? morphShelf : turnShelf)(room, () => {
    flushSync(() => store.set(view));
    const target = key && books().find((el) => el.dataset.shelf === key);
    if (target) holdInView(target);
  });
}
