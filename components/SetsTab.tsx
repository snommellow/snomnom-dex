"use client";

import { useCallback, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { MadeBinder } from "@/lib/binders";
import type { Binder, OwnedCard } from "@/lib/binder";
import { homePicture } from "@/lib/menuIcons";
import { shelvesOf, started, type SetBook } from "@/lib/setShelf";
import type { World } from "@/lib/shopPlace";
import type { SetFace, ShownCard, TcgSeries } from "@/lib/tcgSets";
import BinderCard, { useEveryCard, type BinderCardRef } from "./BinderCard";
import { flyCard } from "./flyCard";
import { useBinder } from "./Owned";
import { useCopies } from "./useWallet";
import TcgBook, { type Part } from "./TcgBook";
import { TcgSlot, type OpenSet } from "./TcgCover";
import { AllSets, ownedOf } from "./TcgParts";
import binderStyles from "./BinderClient.module.css";
import box from "./PullBox.module.css";
import shelf from "./Shelf.module.css";
import styles from "./SetsTab.module.css";

/** One's own cards of a set, in the order they are printed. */
const MINE: Part = { show: "mine", order: "number" };

/** Every set one owns or has pulled a card of, and how much of it. A set opens on the cards one has. */
export default function SetsTab({ world, series, sets, forms, day, made, onPacks, only, from, begun }: { /** With `only`: the sets there are, already counted. */ begun?: SetBook[]; /** This one alone, open at once; `onPacks` is what comes after it. */ only?: string; /** And its cover, which it comes out of. */ from?: HTMLElement; /** Where the packs are, if not on another page. */ onPacks?: () => void; world: World; series: TcgSeries[]; sets: SetFace[]; forms: Record<string, number>; day: string; made: MadeBinder[] }) {
  const owned = useBinder(), seen = useCopies(), index = useEveryCard(sets), held = useRef<BinderCardRef>(null);
  const [open, setOpen] = useState<{ item: SetBook; book?: HTMLElement; swap?: number; part: Part; again?: boolean; shop?: true } | null>(() => { const item = only && begun?.find((b) => b.key === only); return item ? { item, book: from, part: MINE } : null; });
  // In the binder, or loose in the pull box: either way it is there.
  const mine = useMemo((): Binder => ({ ...Object.fromEntries(Object.keys(seen).map((key) => [key, { url: "", name: "", set: "" }])), ...owned }), [seen, owned]);
  // One set alone is open at once: the rest isn’t sorted until somebody asks for it.
  const all = useMemo(() => (begun ? [] : shelvesOf(series, sets)), [begun, series, sets]), find = (key: string) => begun?.find((b) => b.key === key) ?? shelvesOf(series, sets).flatMap((x) => x.own).find((b) => b.key === key);
  const shelves = useMemo(() => (!begun && index && index !== "failed" ? started(all, Object.keys(mine), (key) => index.get(key)) : []), [all, begun, mine, index]), books = begun ?? shelves.flatMap((x) => x.own), at = open ? books.findIndex((b) => b.key === open.item.key) : -1;
  const openSet: OpenSet = useCallback(({ item, book }) => setOpen({ item, book, part: MINE }), []);
  const take = (cards: ShownCard[], nth: number, from: HTMLElement) => {
    const list = cards.map((c): OwnedCard => ownedOf(c)), dialog = () => document.querySelector<HTMLElement>("dialog[open]");
    flyCard({ from, host: () => dialog() ?? document.body, big: () => dialog()?.querySelector<HTMLElement>("[data-big] > div > div"), change: () => held.current?.show(list, nth) });
  };
  if (!Object.keys(mine).length) {
    return (
      <div className={`${binderStyles.empty} ${box.none}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={homePicture(133)} alt="" />
        <h2>No sets yet</h2>
        <p>Own or pull a card, and a binder for its set stands here.</p>
        {onPacks ? <button onClick={onPacks}>Open some packs</button> : <Link href="/tcg">Go to the sets</Link>}
      </div>
    );
  }
  return (
    <div className={styles.whole}>
      {!only && !shelves.length && <p className={styles.say} role="status">{!index ? "Sorting your cards by set…" : index === "failed" ? "The sets didn’t load. Open this page again to retry." : "None of your cards are from a set we know."}</p>}
      {!only && shelves.map(({ s, color, own }) => (
        <section key={s.id} aria-label={s.name} style={{ "--c": color, "--n": own.length } as CSSProperties}>
          <h2>{s.name}</h2>
          <div className={shelf.shelf}>{own.map((item) => <div key={item.key} className={shelf.place} data-shelf={item.key}><TcgSlot item={item} eager onOpen={openSet} /></div>)}</div>
        </section>
      ))}
      {/* Out of the page, or the bar would lie over it. */}
      {open && createPortal(
        <AllSets value={sets}><TcgBook
          key={`${open.item.key} ${open.part.show} ${open.shop ?? ""}`} shop={open.shop} onShop={(id, swap) => { const item = find(id); if (item) setOpen({ item, swap, part: MINE, shop: true }); }} part={open.part} again={open.again} item={(begun ?? all.flatMap((x) => x.own)).find((b) => b.key === open.item.key) ?? open.item} book={open.book} swap={open.swap} forms={forms} world={world} mine={mine} onPick={take} onClose={() => (only ? onPacks?.() : setOpen(null))}
          nearby={at < 0 ? [] : [books[at - 1], books[at + 1]]} onGoTo={(item, swap, part) => setOpen({ item, swap, part: part ?? MINE, again: !!part })}
        /></AllSets>, (document.querySelector("dialog[data-inside]") ?? document.querySelector("[data-room]"))!,
      )}
      <BinderCard ref={held} sets={sets} day={day} forms={forms} made={made} />
    </div>
  );
}
