"use client";

import type { ReactNode } from "react";
import { iconOf } from "@/lib/menuIcons";
import type { OwnedCard } from "@/lib/binder";
import BookCover from "./BookCover";
import { BACK } from "./flyCard";
import { Side } from "./SpineFace";
import { grainStyle, ownGrain } from "@/lib/grain";
import { Fan, tonesOf } from "./TcgCover";
import face from "./TcgCover.module.css";
import styles from "./BinderBook.module.css";

/** A binder as a book on the shelf: its name, its colour, and the card on its cover. */
export interface Shut { id: string; name: string; color: string; front?: OwnedCard; /** Two more, behind that one. */ more: OwnedCard[]; /** A place behind them. */ view?: string; /** Or a card out of focus. */ blur?: string; count: number }
/** What its place on the shelf is called. */
export const placeOf = (id: string) => `binder-${id}`;
export const cardsOf = (n: number) => (n ? `${n.toLocaleString("en-US")} ${n === 1 ? "card" : "cards"}` : "Empty");

/** What it is made of. */
export const madeOf = (it: { id: string; name: string }) => grainStyle(ownGrain(it.id, it.name), it.id);

export function BinderSide({ it, className }: { it: Shut; className?: string }) {
  const { deep, bright } = tonesOf(it.color);
  return <Side name={it.name} image={it.front?.id ? iconOf(it.front.id) : undefined} foot={it.count || ""} deep={deep} band={bright} className={className} grain={madeOf(it)} />;
}

export default function BinderCover({ it, onOpen }: { it: Shut; onOpen?: (book?: HTMLElement) => void }) {
  const pill = (text: ReactNode) => <span className={face.pill}>{text}</span>;
  return (
    <BookCover
      id={placeOf(it.id)} color={it.color} spine={(className) => <BinderSide it={it} className={className} />} onOpen={onOpen}
      plain grain={madeOf(it)} masthead="BINDER" corner={null} name={null}
      art={<Fan urls={[it.front?.url ?? BACK, ...it.more.map((c) => c.url)]} view={it.view} blur={it.blur}><div className={face.title}><b className={styles.name} data-long={it.name.length > 16 || undefined}>{it.name}</b></div></Fan>}
      pills={pill(cardsOf(it.count))}
    />
  );
}
