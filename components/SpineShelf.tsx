"use client";

import { memo, useEffect, useRef, useState, type FocusEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import styles from "./SpineShelf.module.css";

interface ShelfBook { key: string }

const Spine = memo(function Spine<T extends ShelfBook>({ book, face, last, marked }: { book: T; face: (book: T) => ReactNode; last: boolean; marked?: boolean }) {
  return <button className={styles.spine} data-shelf={book.key} data-book={book.key} data-last={last || undefined} data-caught={marked || undefined}>{face(book)}</button>;
}) as <T extends ShelfBook>(props: { book: T; face: (book: T) => ReactNode; last: boolean; marked?: boolean }) => ReactNode;

let tapped: HTMLElement | undefined;
/** The side of the book that was tapped last: the one that is opening. */
export const tappedSpine = () => tapped;

const COVER = { w: 158, h: 226 };

// Books standing side by side. The one under the pointer slides up and shows its cover, and opens from there.
export default function SpineShelf<T extends ShelfBook>({ shelves, face, cover, opened, marked }: {
  shelves: T[][];
  // The side of a book: a function that stays the same, so that only new books are drawn.
  face: (book: T) => ReactNode;
  // Its cover, which opens it, from tappedSpine().
  cover: (book: T) => ReactNode;
  opened: boolean;
  // Whether it has a mark on the board under it.
  marked?: (book: T) => boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [out, setOut] = useState<{ book: T; x: number; y: number; below: boolean; opening?: boolean } | null>(null);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  // An open book keeps its cover in place, to return to.
  const busy = useRef(opened);
  useEffect(() => {
    if (busy.current && !opened) setOut(null);
    busy.current = opened;
  }, [opened]);
  useEffect(() => () => clearTimeout(wait.current), []);

  const spineOf = (e: { target: EventTarget }) => (e.target as HTMLElement).closest<HTMLElement>("[data-shelf]");
  function pull(el: HTMLElement, opening?: boolean) {
    const shelf = ref.current!, at = el.getBoundingClientRect(), box = shelf.getBoundingClientRect();
    const book = shelves.flat().find((b) => b.key === el.dataset.shelf);
    if (!book) return;
    const bar = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
    const below = at.top - COVER.h - 14 < bar;
    const left = Math.max(8, Math.min(innerWidth - COVER.w - 16, at.left + at.width / 2 - COVER.w / 2));
    setOut({ book, x: left - box.left, y: (below ? at.bottom + 14 : at.top - COVER.h - 14) - box.top, below, opening });
  }
  function over(e: PointerEvent | FocusEvent) {
    const el = spineOf(e);
    // By mouse, or going over them with the keys: not when a book that was tapped goes back.
    if (busy.current || !el || ("pointerType" in e ? e.pointerType !== "mouse" : !el.matches(":focus-visible"))) return;
    clearTimeout(wait.current);
    // Not for every book the pointer only passes.
    wait.current = setTimeout(() => { if (!busy.current) pull(el); }, 70);
  }
  function away() {
    clearTimeout(wait.current);
    if (!busy.current) setOut(null);
  }
  function open(e: MouseEvent) {
    const el = spineOf(e);
    if (!el || busy.current) return;
    clearTimeout(wait.current);
    // The side book itself opens. Its cover is only read from here, to be put on it.
    flushSync(() => pull(el, true));
    tapped = el;
    busy.current = true;
    ref.current?.querySelector<HTMLElement>(`.${styles.cover} article`)?.click();
  }

  return (
    <div ref={ref} className={styles.shelf} onPointerOver={over} onPointerLeave={away} onFocus={over} onBlur={away} onClick={open}>
      {shelves.map((books) => books.map((book, i) => <Spine key={book.key} book={book} face={face} last={i === books.length - 1} marked={marked?.(book)} />))}
      {out && (
        <div key={out.book.key} className={styles.cover} data-below={out.below || undefined} data-opening={out.opening || undefined} style={{ left: out.x, top: out.y, width: COVER.w, height: COVER.h }} inert onClick={(e) => e.stopPropagation()}>
          {cover(out.book)}
        </div>
      )}
    </div>
  );
}
