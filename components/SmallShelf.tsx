"use client";

import { memo } from "react";
import { worldOf } from "@/lib/typeWorlds";
import { useDexNumber } from "./DexNumber";
import { TypeBar } from "./TypeBar";
import styles from "./SmallShelf.module.css";
import type { CSSProperties } from "react";

/** What there is to say about a book in a row. */
export interface SmallBook { id?: number; name: string; tag?: string; note?: string; image?: string; person?: boolean; types: string[] }
interface Props<T> {
  as: "list" | "icons";
  shelves: { key: number; items: T[] }[];
  // Whether the shelves are kept apart, like families.
  apart?: boolean;
  // These stay the same, so that only new books are drawn.
  face: (book: T) => SmallBook;
  onOpen: (book: T) => void;
  onNear?: (book: T) => void;
  marked?: (book: T) => boolean;
}

const Small = memo(function Small<T extends { key: string }>({ as, book, face, marked, onOpen, onNear }: Omit<Props<T>, "shelves" | "marked"> & { book: T; marked?: boolean }) {
  const { id, name, tag, note, image, person, types } = face(book), numberOf = useDexNumber(), world = worldOf(types[0] ?? "normal"), number = id && `No. ${String(numberOf(id)).padStart(3, "0")}`;
  return (
    <button
      className={as === "list" ? styles.row : styles.cell} data-shelf={book.key} data-caught={marked || undefined} style={{ "--deep": world.deep, "--bright": world.bright } as CSSProperties}
      onClick={() => onOpen(book)} onPointerEnter={onNear && (() => onNear(book))}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <span className={styles.face} data-spot={book.key} data-person={person || undefined}>{image && <img src={image} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />}{!image && as === "icons" && <b aria-hidden>{name}</b>}</span>
      {as === "icons" ? <span className={styles.tip}>{number && <small>{number}</small>}{name}{tag && !person && <small>{tag}</small>}</span> : <>
        <span className={styles.who}><small>{[number, note].filter(Boolean).join("  ")}</small><b>{name}{tag && <i>{tag}</i>}</b></span>
        <span className={styles.types}>{types.map((t) => <TypeBar key={t} type={t} />)}</span>
      </>}
    </button>
  );
}) as <T extends { key: string }>(props: Omit<Props<T>, "shelves" | "marked"> & { book: T; marked?: boolean }) => React.ReactNode;

/** Everyone in rows, or only as icons, like the boxes in the games. */
export default function SmallShelf<T extends { key: string }>({ as, shelves, apart, marked, ...rest }: Props<T>) {
  return (
    <div className={as === "list" ? styles.list : styles.icons} data-apart={apart || undefined}>
      {shelves.map(({ key, items }) => (
        <div key={key} className={styles.group}>{items.map((book) => <Small key={book.key} as={as} book={book} marked={marked?.(book)} {...rest} />)}</div>
      ))}
    </div>
  );
}
