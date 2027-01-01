"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { bestFirst, facesIn, wordsOf } from "@/lib/cardSearch";
import { DEX_REGIONS } from "@/lib/dexRegions";
import { homePicture } from "@/lib/menuIcons";
import { playBook } from "@/lib/bookSounds";
import { cardKey } from "@/lib/fullArtCards";
import { rowsAt } from "@/lib/priceMode";
import { inSetOrder, raritiesOf } from "@/lib/setBinder";
import type { SetBook } from "@/lib/setShelf";
import { showCard, type SetRow, type ShownCard } from "@/lib/tcgSets";
import { Land } from "./Land";
import { goOff } from "./leave";
import ItemPic from "./ItemPic";
import { Corner, useBinder } from "./Owned";
import { TcgSlot, type OpenSet } from "./TcgCover";
import { Small, Worth, type PickCard } from "./TcgParts";
import { usePockets, wordsFor } from "./TcgSheet";
import { usePrices } from "./usePrices";
import shelf from "./Shelf.module.css";
import styles from "./CardSearch.module.css";

const ORDERS = { best: "Best match", rare: "Rarity", worth: "Price", newest: "Newest" } as const;
/** Which of them: all, those in the binder, or the others; and what is on them. */
const SHOWS = { all: "All", mine: "Yours", rest: "Missing" } as const, KINDS = { all: "Every card", pokemon: "Pokémon", other: "Trainers and Energy" } as const;
interface Sift { show: keyof typeof SHOWS; kind: keyof typeof KINDS; rare: string }
const NONE: Sift = { show: "all", kind: "all", rare: "" };
type Order = keyof typeof ORDERS;
/** So many cards at a time: the next ones come before one gets to the end. */
const SOME = 60;
const many = (n: number, one: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : `${one}s`}`;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** What was looked for in all the sets: who is on the cards, the books of the sets called that, and every card. */
export default function CardSearch({ onAll, text, words, books, land, all, only, onCount, onPick, onRetry, onOpen }: {
  /** Of those it finds only these: without words, all of them. */
  only?: (card: ShownCard) => boolean; onCount: (n: number | undefined) => void;
  /** Takes the filter off, if there is one. */
  onAll?: () => void;
  /** As it was typed, and its words. */
  text: string; words: string[]; books: SetBook[]; land: string; all: Record<string, SetRow[]> | "wait" | "failed" | null; onRetry: () => void; onOpen: OpenSet; onPick: PickCard;
}) {
  const key = words.join(" "), { shown } = usePrices(), [across, setAcross] = usePockets(), [order, setOrder] = useState<Order>("best");
  const mySets = useMemo(() => (only || !words.length ? [] : books.filter((b) => words.every((w) => wordsOf(b.set.name).includes(w)))), [books, words, only]);
  // The newest sets first. Some of the words may be of the set, but not all of them: that would be every card of it.
  const found = useMemo(() => {
    if (!all || typeof all === "string") return [];
    return [...new Set(books.map((b) => b.set))].sort((a, b) => b.day.localeCompare(a.day)).flatMap((s) => {
      const name = wordsOf(s.name);
      return rowsAt(all[s.id] ?? [], s.id, shown).filter((r) => { const own = wordsOf(`${r[1]} ${r[0]}`); return words.every((w) => own.includes(w) || name.includes(w)) && (!!only || words.some((w) => own.includes(w) && /\p{L}/u.test(w))); }).map((r) => showCard(s, r)).filter((c) => !only || only(c));
    });
  }, [all, books, words, shown, only]);
  const faces = useMemo(() => facesIn(found, words), [found, words]);
  // Only one of them is asked for, until something else is typed.
  const [who, setWho] = useState<{ id: number; key: string } | null>(null), one = who?.key === key && faces.some((f) => f.id === who.id) ? who.id : undefined;
  const mine = useBinder(), [sift, setSift] = useState(NONE), sifting = sift !== NONE;
  // Those of this search, and the one that was asked for, even if nothing is that now: it must be possible to take it off.
  const rares = useMemo(() => raritiesOf([...found, ...(sift.rare ? [{ rare: sift.rare }] : [])]), [found, sift.rare]);
  const cards = useMemo(() => {
    const some = found.filter((c) => (!one || c.id === one) && (sift.show === "all" || (!!c.url && !!mine[cardKey(c.url)]) === (sift.show === "mine")) && (sift.kind === "all" || !!c.id === (sift.kind === "pokemon")) && (!sift.rare || c.rare === sift.rare));
    return order === "newest" ? some : order !== "best" ? inSetOrder(some, order) : bestFirst(inSetOrder(some, "worth"), words);
  }, [found, one, order, words, sift, mine]);
  const counted = typeof all === "object" && all ? found.length : undefined;
  useEffect(() => { onCount(counted); }, [counted, onCount]);

  const now = `${key} ${one ?? ""} ${order} ${sift.show} ${sift.kind} ${sift.rare}`, [upTo, setUpTo] = useState({ now, n: SOME }), n = upTo.now === now ? upTo.n : SOME, end = useRef<HTMLDivElement>(null), wall = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!end.current || n >= cards.length) return;
    const look = new IntersectionObserver(([e]) => { if (e.isIntersecting) setUpTo({ now, n: n + SOME }); }, { rootMargin: "1400px" });
    look.observe(end.current);
    return () => look.disconnect();
  }, [n, now, cards.length]);
  // The old ones go before the new ones come.
  const change = (to: () => void) => { playBook("tick"); goOff(wall.current, () => { to(); requestAnimationFrame(() => { if (!calm()) wall.current?.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.2, .8, .3, 1)" }); }); }); };
  const pick = (to: Partial<Sift>) => { const next = { ...sift, ...to }; change(() => setSift(next.show === "all" && next.kind === "all" && !next.rare ? NONE : next)); };
  const title = text.trim() || "Cards with a movie", waiting = all === "wait" || !all;
  const note = (face: number, words: React.ReactNode) => (
    <div className={styles.note} role="status">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={homePicture(face)} alt="" /><p>{words}</p>
    </div>
  );
  return (
    <main className={styles.main}>
      <div className={`${shelf.banner} ${styles.banner}`} style={{ "--r": "#2b62c9" } as CSSProperties}>
        <Land className={shelf.land} region={land} loading="eager" style={{ objectPosition: `50% ${DEX_REGIONS.find((r) => r.name === land)?.view ?? 45}%` }} />
        <div className={`${shelf.slab} ${styles.slab}`}>
          <h2 data-long={title.length > 9 || undefined}>{title}</h2>
          <p role="status">{waiting ? "Looking through every card…" : counted === undefined || (!counted && mySets.length) ? "" : sifting || one ? `${cards.length.toLocaleString("en-US")} of ${many(counted, "card")}` : many(counted, "card")}{mySets.length > 0 && <span>{many(mySets.length, "set")}</span>}</p>
        </div>
        {faces.length > 1 && (
          <ol className={styles.faces} aria-label="Show only the cards of one Pokémon" data-one={one ? "" : undefined}>
            {faces.map((f, i) => (
              <li key={f.id} style={{ "--i": i } as CSSProperties}>
                <button aria-pressed={one === f.id} title={f.name} aria-label={`${f.name}, ${many(f.count, "card")}`} onClick={() => change(() => setWho(one === f.id ? null : { id: f.id, key }))}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={homePicture(f.id)} alt="" draggable={false} /><small>{f.count}</small>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
      {mySets.length > 0 && <div className={`${shelf.shelf} ${styles.sets}`} role="group" aria-label="Sets">{mySets.map((item) => <div key={item.key} className={shelf.place} data-shelf={item.key}><TcgSlot item={item} eager onOpen={onOpen} /></div>)}</div>}
      {all === "failed" ? note(54, <>The cards didn’t load. <button onClick={onRetry}>Try again</button></>)
        : waiting ? null
          : found.length > 0 ? (
            <section className={styles.found} aria-label="Cards">
              <div className={styles.tools}>
                <div role="group" aria-label="Order">{(Object.keys(ORDERS) as Order[]).map((o) => <button key={o} aria-pressed={o === order} onClick={() => o !== order && change(() => setOrder(o))}><ItemPic of={o} />{ORDERS[o]}</button>)}</div>
                <div role="group" aria-label="Show">{(Object.keys(SHOWS) as Sift["show"][]).map((s) => <button key={s} aria-pressed={s === sift.show} onClick={() => s !== sift.show && pick({ show: s })}><ItemPic of={s} />{SHOWS[s]}</button>)}</div>
                <select aria-label="Kind of card" value={sift.kind} data-on={sift.kind !== "all" || undefined} onChange={(e) => pick({ kind: e.target.value as Sift["kind"] })}>{Object.entries(KINDS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}</select>
                {rares.length > 1 && <select aria-label="Rarity" value={sift.rare} data-on={sift.rare ? "" : undefined} onChange={(e) => pick({ rare: e.target.value })}><option value="">Every rarity</option>{rares.map((r) => <option key={r}>{r}</option>)}</select>}
                <div role="group" aria-label="Size of the cards">{([3, 4] as const).map((a) => <button key={a} aria-pressed={a === across} onClick={() => a !== across && change(() => setAcross(a))}>{a === 3 ? "Large" : "Small"}</button>)}</div>
              </div>
              <ul ref={wall} className={styles.wall} data-small={across > 3 || undefined}>
                {cards.slice(0, n).map((c, i) => (
                  <li key={`${c.set.id} ${c.number} ${c.url}`} style={{ "--i": i % SOME } as CSSProperties}>
                    <button data-name={c.name} onClick={(e) => onPick(cards, i, e.currentTarget)} title={`${c.name}, ${c.set.name} ${c.number}`} aria-label={wordsFor(c)}><Small card={c} /><Corner url={c.url}><Worth card={c} marks /></Corner></button>
                  </li>
                ))}
              </ul>
              {!cards.length && note(54, <>No card here is like that. <button onClick={() => change(() => setSift(NONE))}>Show all</button></>)}
              <div ref={end} />
            </section>
          ) : !mySets.length && note(54, onAll ? <>Nothing like that with this filter. <button onClick={onAll}>Show all</button></> : "No card or set is called that.")}
    </main>
  );
}
