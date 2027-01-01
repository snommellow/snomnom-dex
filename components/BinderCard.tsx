"use client";

import { useEffect, useImperativeHandle, useMemo, useState, useSyncExternalStore, type CSSProperties, type Ref } from "react";
import Link from "next/link";
import { BookOpen, Check, Plus, Trash2 } from "lucide-react";
import { binder, type OwnedCard } from "@/lib/binder";
import { binders, withCard, type MadeBinder } from "@/lib/binders";
import { playBook } from "@/lib/bookSounds";
import { smallCardUrl } from "@/lib/cardImages";
import { cardKey } from "@/lib/fullArtCards";
import { pulls } from "@/lib/pulls";
import { showCard, type SetFace, type SetRow, type ShownCard } from "@/lib/tcgSets";
import { leave } from "./leave";
import { shift } from "./shift";
import { useBinder } from "./Owned";
import { useCopies } from "./useWallet";
import TcgCard from "./TcgCard";
import { rowsAt, type Shown } from "@/lib/priceMode";
import { usePrices } from "./usePrices";
import { load } from "./TcgParts";
import own from "./Collect.module.css";

/** What the binder needs to know of a set. */
export type SetName = Pick<SetFace, "id" | "name" | "series" | "logo">;
export interface BinderCardRef { show: (cards: OwnedCard[], at: number) => void }
const bookOf = (c: OwnedCard) => (c.id ? `/pokedex#${encodeURIComponent(`${c.id} ${c.form ?? ""} card`)}` : c.who ? `/trainers#${encodeURIComponent(`${c.who}|cards`)}` : null);

/** Every card of the TCG Dex by its key: that is how a card in the binder, which may come out of a Pokémon's book, finds its set and its price. */
let known: Promise<Map<string, ShownCard>> | undefined, knownAt: Shown | null = null;
function everyCard(sets: SetName[], shown: Shown | null) {
  if (knownAt !== shown) { known = undefined; knownAt = shown; }
  known ??= load<Record<string, SetRow[]>>("all").then((all) => {
    const map = new Map<string, ShownCard>();
    for (const s of sets) for (const row of rowsAt(all[s.id] ?? [], s.id, shown)) { const c = showCard(s as SetFace, row), key = c.url && cardKey(c.url); if (key && !map.has(key)) map.set(key, c); }
    return map;
  });
  known.catch(() => { known = undefined; });
  return known;
}

/** Null until they are there. */
export function useEveryCard(sets: SetName[], /** Not before they are needed. */ on = true) {
  const { shown } = usePrices();
  const [index, setIndex] = useState<Map<string, ShownCard> | "failed" | null>(null);
  useEffect(() => { if (!on) return; let here = true; const soon = setTimeout(() => everyCard(sets, shown).then((m) => { if (here) setIndex(m); }, () => { if (here) setIndex("failed"); }), 60); return () => { here = false; clearTimeout(soon); }; }, [sets, shown, on]);
  return index;
}

/** A card out of its pocket: all there is to know about it, the binders it is in, and the way out of them. By itself, so that the pages lie still meanwhile. */
export default function BinderCard({ sets, day, forms, made, here, onRemove, ref }: { sets: SetName[]; day: string; forms: Record<string, number>; made: MadeBinder[]; here?: MadeBinder; /** Takes it out of the pages that lie open. Without them it can be put in and out here. */ onRemove?: (card: OwnedCard) => void; ref: Ref<BinderCardRef> }) {
  const [held, setHeld] = useState<{ cards: OwnedCard[]; at: number } | null>(null), index = useEveryCard(sets), mine = useBinder(), copies = useCopies(), { coins } = usePrices().mode, { seen } = useSyncExternalStore(pulls.subscribe, pulls.get, pulls.none);
  useImperativeHandle(ref, () => ({ show: (cards, at) => setHeld({ cards, at }) }), []);
  const cards = useMemo(() => held?.cards.map((c): ShownCard => {
    const it = index && index !== "failed" ? index.get(cardKey(c.url)) : undefined, face = { url: c.url, thumb: smallCardUrl(c.url), name: c.name };
    return it ? { ...it, ...face } : { ...face, set: { id: "", name: c.set, series: "" } as SetFace, number: "" };
  }), [held?.cards, index]);
  if (!held || !cards) return null;
  const card = held.cards[held.at], key = cardKey(card.url), book = bookOf(card), times = seen[key] ?? 0, gone = coins && !copies[key];
  return (
    <TcgCard
      cards={cards} at={held.at} day={day} forms={forms} finding={!index}
      onMove={(at) => { playBook("cardTurn"); setHeld({ ...held, at }); }} onClose={() => setHeld(null)}
      more={{ title: "Binder", page: <div className={own.foot}>
        <p>{mine[key] ? "This card is in your binder." : copies[key] ? "This card is loose in your pull box." : "You don’t have this card any more."}{times > 0 && ` You have pulled it ${times === 1 ? "once" : times === 2 ? "twice" : `${times.toLocaleString("en-US")} times`}.`}</p>
        {!made.length && <p className={own.hint}>Make a binder of your own under Yours, and you can sort this card into it here.</p>}
        {made.length > 0 && (mine[key] || !gone) && <><h3>Keep it in</h3><ul>{made.map((b) => { const on = b.cards.includes(key); return <li key={b.id}><button aria-pressed={on} style={{ "--c": b.color } as CSSProperties} onClick={() => { shift(() => { if (!on && !mine[key]) binder.toggle(card); binders.set(withCard(made, b.id, key)); }); playBook(on ? "unpocket" : "pocket"); }}><i>{on && <Check size={18} strokeWidth={4} aria-hidden />}</i>{b.name || "Binder"}</button></li>; })}</ul></>}
        {here?.cards.includes(key) && <button aria-pressed={here.cover === key} onClick={() => { binders.set(made.map((b) => (b.id === here.id ? { ...b, cover: key } : b))); playBook("land"); }}>{here.cover === key ? "On the cover of this binder" : "Put it on the cover"}</button>}
      </div> }}
      footer={<>
        {book && <Link href={book}><BookOpen size={18} aria-hidden />Open {card.id ? "its" : "their"} book</Link>}
        {!mine[key] && gone ? null : !onRemove || !mine[key] ? <button aria-pressed={!!mine[key]} onClick={() => shift(() => { if (mine[key]) binders.set(made.map((b) => (b.cards.includes(key) ? withCard([b], b.id, key)[0] : b))); playBook(binder.toggle(card) ? "pocket" : "unpocket"); })}>{mine[key] ? <><Check size={19} strokeWidth={3} aria-hidden />In your binder</> : <><Plus size={19} strokeWidth={3} aria-hidden />Put in binder</>}</button> : <button data-bad aria-label="Remove from binder" title="Remove from binder" onClick={(e) => { const window = e.currentTarget.closest("dialog"); playBook("unpocket"); leave(window, () => { setHeld(null); onRemove(card); }, window?.querySelector<HTMLElement>("[data-big]")?.parentElement); }}><Trash2 size={17} aria-hidden />Remove</button>}
      </>}
    />
  );
}
