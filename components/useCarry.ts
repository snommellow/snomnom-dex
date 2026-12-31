"use client";

// A card of one's own binder is taken out of its pocket and carried to another one. With a mouse it comes along at once, with a finger
// after a short press, so that a swipe still turns the page. Held at the edge of the book, the page turns under it.
import { useEffect, useEffectEvent, useRef, useState, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { playBook } from "@/lib/bookSounds";
import styles from "./BinderBook.module.css";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const PRESS = 320, WAIT = 620, EDGE = 20;
interface Way { id: number; key: string; from: number; button: HTMLElement; x: number; y: number; dx: number; dy: number; touch: boolean; timer?: ReturnType<typeof setTimeout>; ghost?: HTMLElement; box?: DOMRect; over?: HTMLElement; edge?: number; turning?: ReturnType<typeof setInterval> }

/** The pocket that lies there, on the pages in sight. */
const pocketAt = (book: HTMLElement, x: number, y: number) => {
  const li = document.elementsFromPoint(x, y).map((el) => el.closest<HTMLElement>("li[data-at]")).find((el) => el && book.contains(el) && !el.closest("[inert], [hidden]"));
  return li ?? undefined;
};
const pocketOf = (book: HTMLElement, at: number) => [...book.querySelectorAll<HTMLElement>(`li[data-at="${at}"]`)].find((el) => !el.closest("[inert], [hidden]"));

export function useCarry({ book, onMove, onTurn, onTake }: {
  book: () => HTMLElement | null;
  /** It was let go over another pocket. */
  onMove: (from: number, to: number) => void;
  /** Held at an edge: the next page that way. */
  onTurn: (way: 1 | -1) => void;
  /** It is out of its pocket now: nothing else follows the hand any more. */
  onTake: () => void;
}) {
  const [carried, setCarried] = useState<string | null>(null), way = useRef<Way | null>(null);

  const mark = (w: Way, li?: HTMLElement) => {
    if (w.over === li) return;
    w.over?.removeAttribute("data-over");
    li?.setAttribute("data-over", "");
    w.over = li;
  };
  const clear = (w: Way) => { clearTimeout(w.timer); clearInterval(w.turning); mark(w); };

  const lift = (w: Way) => {
    const box = w.button.getBoundingClientRect(), ghost = document.createElement("div"), img = w.button.querySelector("img")?.cloneNode(true) as HTMLImageElement | undefined;
    ghost.className = styles.carried;
    Object.assign(ghost.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
    if (img) { img.loading = "eager"; img.decoding = "sync"; ghost.append(img); }
    document.body.append(ghost);
    Object.assign(w, { ghost, box });
    onTake();
    playBook("unpocket");
    getSelection()?.removeAllRanges();
    if (w.touch) navigator.vibrate?.(12);
    setCarried(w.key);
  };
  const follow = (w: Way, tilt = 0) => { w.ghost!.style.transform = `translate(${w.dx}px, ${w.dy}px) rotate(${tilt}deg) scale(1.07)`; };

  const turn = useEffectEvent((w: Way) => { mark(w); onTurn(w.edge as 1 | -1); });
  const move = useEffectEvent((e: globalThis.PointerEvent) => {
    const w = way.current;
    if (!w || e.pointerId !== w.id) return;
    const was = w.dx;
    w.dx = e.clientX - w.x; w.dy = e.clientY - w.y;
    if (!w.ghost) {
      if (Math.hypot(w.dx, w.dy) < (w.touch ? 9 : 6)) return;
      if (w.touch) { clear(w); way.current = null; return; }
      lift(w);
    }
    follow(w, Math.max(-9, Math.min(9, (w.dx - was) * .7)));
    const lying = book();
    if (!lying) return;
    const { left, right } = lying.getBoundingClientRect(), edge = e.clientX < left + EDGE ? -1 : e.clientX > right - EDGE ? 1 : 0;
    if (edge !== (w.edge ?? 0)) { clearInterval(w.turning); w.edge = edge; if (edge) w.turning = setInterval(() => turn(w), WAIT); }
    mark(w, pocketAt(lying, e.clientX, e.clientY));
  });
  const drop = useEffectEvent((e: globalThis.PointerEvent | null) => {
    const w = way.current;
    if (!w || (e && e.pointerId !== w.id)) return;
    way.current = null;
    const over = w.over, lying = book();
    clear(w);
    if (!w.ghost) return;
    // The click that comes with letting go is not one.
    const hush = (c: Event) => { c.stopPropagation(); c.preventDefault(); };
    addEventListener("click", hush, { capture: true, once: true });
    setTimeout(() => removeEventListener("click", hush, true), 60);
    const to = e?.type === "pointerup" && over ? Number(over.dataset.at) : w.from, other = to !== w.from ? over?.querySelector<HTMLElement>("button[data-key]") : null, there = other?.getBoundingClientRect(), otherKey = other?.dataset.key;
    if (to !== w.from) flushSync(() => onMove(w.from, to));
    playBook("pocket");
    const { ghost, box } = w, done = () => { ghost.remove(); setCarried((k) => (k === w.key ? null : k)); };
    if (still() || !lying) return done();
    // What was in there goes the other way.
    const swapped = there && otherKey ? lying.querySelector<HTMLElement>(`li[data-at="${w.from}"] button[data-key="${CSS.escape(otherKey)}"]`) : null;
    if (swapped && there) {
      const now = swapped.getBoundingClientRect();
      swapped.animate([{ transform: `translate(${there.left - now.left}px, ${there.top - now.top}px)`, zIndex: 3 }, { transform: "none", zIndex: 3 }], { duration: 300, easing: "cubic-bezier(.3, 0, .2, 1)" });
    }
    const li = pocketOf(lying, to), home = (li?.querySelector("button") ?? li)?.getBoundingClientRect(), from = ghost.style.transform;
    const end = home ? { transform: `translate(${home.left - box!.left}px, ${home.top - box!.top}px) scale(${home.width / box!.width})` } : { transform: `${from} scale(.7)`, opacity: 0 };
    ghost.animate([{ transform: from }, end], { duration: 210, easing: "cubic-bezier(.2, .8, .3, 1)", fill: "forwards" }).finished.then(done, done);
  });

  useEffect(() => {
    const cancel = (e: KeyboardEvent) => { if (e.key === "Escape" && way.current?.ghost) { e.stopPropagation(); e.preventDefault(); drop(null); } };
    // Once a card is in the hand the page under it doesn't scroll.
    const hold = (e: TouchEvent) => { if (way.current?.ghost && e.cancelable) e.preventDefault(); };
    const menu = (e: Event) => { if (way.current?.touch) e.preventDefault(); };
    const onPointer = (e: globalThis.PointerEvent) => move(e), onEnd = (e: globalThis.PointerEvent) => drop(e);
    addEventListener("pointermove", onPointer);
    addEventListener("pointerup", onEnd);
    addEventListener("pointercancel", onEnd);
    addEventListener("keydown", cancel, true);
    addEventListener("touchmove", hold, { passive: false });
    addEventListener("contextmenu", menu);
    return () => {
      removeEventListener("pointermove", onPointer);
      removeEventListener("pointerup", onEnd);
      removeEventListener("pointercancel", onEnd);
      removeEventListener("keydown", cancel, true);
      removeEventListener("touchmove", hold);
      removeEventListener("contextmenu", menu);
      const w = way.current;
      if (w) { clearTimeout(w.timer); clearInterval(w.turning); w.ghost?.remove(); way.current = null; }
    };
  }, []);

  /** On the card in pocket `from`. */
  const take = (e: PointerEvent<HTMLElement>, key: string, from: number) => {
    if (e.button !== 0 || !e.isPrimary || way.current || carried) return;
    const touch = e.pointerType !== "mouse", w: Way = { id: e.pointerId, key, from, button: e.currentTarget, x: e.clientX, y: e.clientY, dx: 0, dy: 0, touch };
    way.current = w;
    // A page is turned beside the cards, or by a swipe over them.
    if (!touch) e.stopPropagation();
    else w.timer = setTimeout(() => { if (way.current === w && !w.ghost) { lift(w); follow(w); } }, PRESS);
  };
  return { carried, take };
}
