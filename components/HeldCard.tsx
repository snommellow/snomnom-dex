"use client";

import { useImperativeHandle, useState, type Ref } from "react";
import { playBook } from "@/lib/bookSounds";
import type { ShownCard } from "@/lib/tcgSets";
import TcgCard from "./TcgCard";

export interface HeldRef { show: (cards: ShownCard[], at: number) => void }
/** The card that is held up, if there is one. It is by itself, so that picking one up or putting it back disturbs nothing else: with every shelf and the open binder drawn anew each time, both would hang for a moment. */
export default function HeldCard({ day, forms, ref }: { day: string; forms: Record<string, number>; ref: Ref<HeldRef> }) {
  const [held, setHeld] = useState<{ cards: ShownCard[]; at: number } | null>(null);
  useImperativeHandle(ref, () => ({ show: (cards, at) => setHeld({ cards, at }) }), []);
  if (!held) return null;
  return <TcgCard {...held} day={day} forms={forms} onMove={(at) => { playBook("cardTurn"); setHeld({ ...held, at }); }} onClose={() => { setHeld(null); /* the keys go back to the open binder, or to the pack in the hand */ requestAnimationFrame(() => (document.querySelector<HTMLElement>("dialog[open] [data-pile]") ?? document.querySelector<HTMLElement>("[role=dialog]"))?.focus({ preventScroll: true })); }} />;
}
