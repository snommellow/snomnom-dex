"use client";

// What one's cards are in, opened right over the bag: a binder to turn the pages of, a new one to make, the sets one has begun, or the whole pull box with its cards in rows.
import { useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type Ref } from "react";
import { Settings, X } from "lucide-react";
import { binders } from "@/lib/binders";
import { playBook } from "@/lib/bookSounds";
import type { SetBook } from "@/lib/setShelf";
import type { World } from "@/lib/shopPlace";
import type { SetFace, TcgSeries } from "@/lib/tcgSets";
import AutoBinder from "./AutoBinder";
import BinderBook from "./BinderBook";
import { leave } from "./leave";
import { Edit, shutOf, useBinders } from "./MyBinders";
import { useBinder } from "./Owned";
import PullBox from "./PullBox";
import SetsTab from "./SetsTab";
import styles from "./BagInside.module.css";

/** The pull box, the sets, a new binder, or which one. */
/** Or none of them: the page itself. */
export type Inside = { main: true; /** As far down as one was. */ stay?: boolean } | { box: true } | { sets: true } | { set: string } | { new: true } | { binder: string; swap?: number };

/** Asks the page for one of these, from wherever one is. */
export const INSIDE = "snomnom-inside";
export const goInside = (of: Inside) => !dispatchEvent(new CustomEvent(INSIDE, { detail: of, cancelable: true }));

export default function BagInside({ of: first, book, series, sets, day, forms, world, begun, onClose }: { /** The sets one has cards of. */ begun: SetBook[]; of: Inside; /** The cover of it in the bag: it grows out of that, and goes back there. */ book?: HTMLElement; series: TcgSeries[]; sets: SetFace[]; day: string; forms: Record<string, number>; world: World; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), [of, setOf] = useState(first), [gone, setGone] = useState(false), /** A book measures itself as it comes: only once there is a window round it. */ [up, setUp] = useState(false), [options, setOptions] = useState(false), cards = useBinder(), made = useBinders(), shut = useMemo(() => shutOf(cards, made), [cards, made]);
  const at = "binder" in of ? shut.findIndex((b) => b.id === of.binder) : -1, room = "box" in of ? "Pull box" : "sets" in of ? "Sets" : undefined;
  // Before what is in it opens a window of its own: the last one opened lies on top.
  useLayoutEffect(() => { const d = ref.current!; d.showModal(); queueMicrotask(() => setUp(true)); return () => d.close(); }, []);
  const away = () => { if (room) { playBook("slide"); leave(ref.current, onClose); } else if (at >= 0) setGone(true); else onClose(); };
  return (
    <dialog ref={ref} className={styles.over} data-inside data-box={room && ""} aria-label={room ?? "Binder"} onCancel={(e) => { if (e.target !== e.currentTarget) return; e.preventDefault(); if ("set" in of || (room && e.currentTarget.querySelector("[role=dialog]"))) return; away(); }}>
      {room && <><header><h2>{room}</h2><button onClick={() => { playBook("menu"); setOptions(true); }} aria-label="Settings" title="Settings"><Settings size={22} aria-hidden /></button><button onClick={away} aria-label="Back to the bag" title="Back to the bag"><X size={24} aria-hidden /></button></header><div className={styles.inside}>{"box" in of ? <PullBox sets={sets} day={day} forms={forms} made={made} onPacks={away} /> : <SetsTab world={world} series={series} sets={sets} day={day} forms={forms} made={made} onPacks={away} />}</div></>}
      {"new" in of && <Edit world={world} onClose={onClose} onDone={(b) => { const id = `b${Date.now().toString(36)}`; binders.set([...made, { id, cards: [], ...b }]); setOf({ binder: id }); }} />}
      {up && "set" in of && <SetsTab only={of.set} begun={begun} from={book} world={world} series={series} sets={sets} day={day} forms={forms} made={made} onPacks={onClose} />}
      {up && "binder" in of && at >= 0 && <BinderBook key={of.binder} it={shut[at]} near={[shut[at - 1], shut[at + 1]]} book={of === first ? book : undefined} swap={of.swap} gone={gone} sets={sets} day={day} forms={forms} world={world} onGoTo={(binder, swap) => setOf({ binder, swap })} onClose={(after) => { onClose(); after?.(); }} />}
      {options && <AutoBinder onClose={() => setOptions(false)} />}
    </dialog>
  );
}

export interface InsideRef { open: (of: Inside, book?: HTMLElement) => void }
/** What is open over the bag. It knows that by itself: the page behind it isn’t drawn again while a book sets off. */
export function InsideHost({ ref, ...rest }: { ref: Ref<InsideRef> } & Omit<ComponentProps<typeof BagInside>, "of" | "book" | "onClose">) {
  const [now, setNow] = useState<{ of: Inside; book?: HTMLElement }>();
  useImperativeHandle(ref, () => ({ open: (of, book) => setNow({ of, book }) }), []);
  return now && <BagInside {...rest} of={now.of} book={now.book} onClose={() => setNow(undefined)} />;
}
