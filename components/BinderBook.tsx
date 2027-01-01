"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { arranged, laidOut, moved, pocketsOf } from "@/lib/arranged";
import { binder, inOrder, ORDERS, type Order, type OwnedCard } from "@/lib/binder";
import { binders, withCard, type MadeBinder } from "@/lib/binders";
import { playBook } from "@/lib/bookSounds";
import { cardKey } from "@/lib/fullArtCards";
import { homePicture } from "@/lib/menuIcons";
import { facesAt, marksAt, sheetsOf } from "@/lib/setBinder";
import { setAir } from "@/lib/setAir";
import type { World } from "@/lib/shopPlace";
import BinderCard, { type BinderCardRef, type SetName } from "./BinderCard";
import BinderCover, { BinderSide, cardsOf, madeOf, placeOf, type Shut } from "./BinderCover";
import { useTwoPages } from "./bookMoves";
import CardImage from "./CardImage";
import { flyCard } from "./flyCard";
import { morph } from "./morph";
import { Add, Edit, useBinders } from "./MyBinders";
import { useBinder } from "./Owned";
import { usePrices } from "./usePrices";
import RearCover from "./RearCover";
import { tonesOf } from "./TcgCover";
import { usePockets } from "./TcgSheet";
import { TabFace } from "./TcgBook";
import { useCarry } from "./useCarry";
import { useOpenBook } from "./useOpenBook";
import WorldAir from "./WorldAir";
import styles from "./Book.module.css";
import collect from "./Collect.module.css";
import shelf from "./Shelf.module.css";
import pocket from "./TcgBook.module.css";
import own from "./BinderBook.module.css";

/** The way one put them oneself comes first. */
type Sort = Order | "mine";
const SORTS: Record<Sort, string> = { mine: "My order", ...ORDERS };
const isCard = (c: OwnedCard | null | undefined): c is OwnedCard => !!c;

/** One of one's own binders, lying open. It comes off the shelf, turns its pages and goes back as every book here does. */
export default function BinderBook({ it, near, book, swap, gone, sets, day, forms, world, onGoTo, onClose }: {
  it: Shut;
  /** Those next to it on the shelf. */
  near: (Shut | undefined)[];
  book?: HTMLElement;
  swap?: number;
  /** The way back was taken: it shuts. */
  gone: boolean;
  sets: SetName[];
  /** When the prices are from. */
  day: string;
  forms: Record<string, number>;
  world: World;
  onGoTo: (id: string, swap: number) => void;
  /** With what is to be done once it stands on the shelf again. */
  onClose: (after?: () => void) => void;
}) {
  const { coins } = usePrices().mode, all = useBinder(), made = useBinders(), mine = made.find((b) => b.id === it.id);
  const [order, setOrder] = useState<Sort>("mine"), [query, setQuery] = useState(""), [removing, setRemoving] = useState(false), [wanted, setTab] = useState("1");
  const [out, setOut] = useState<{ card: OwnedCard; from: MadeBinder[] } | null>(null), [sheet, setSheet] = useState<"edit" | "add" | null>(null), held = useRef<BinderCardRef>(null), after = useRef<(() => void) | undefined>(undefined);
  const inside = useMemo(() => (mine ? Object.fromEntries(mine.cards.flatMap((k) => (all[k] ? [[k, all[k]]] : []))) : all), [all, mine]), n = Object.keys(inside).length;
  const pockets = useSyncExternalStore(arranged.subscribe, arranged.get, arranged.none)[it.id];
  const listed = (o: Sort, text: string, from = inside): (OwnedCard | null)[] => {
    const words = text.trim().toLowerCase().split(/\s+/).filter(Boolean), all = o === "mine" ? laidOut(from, pockets) : inOrder(from, o);
    return words.length ? all.filter(isCard).filter((c) => words.every((w) => `${c.name} ${c.set}`.toLowerCase().includes(w))) : all;
  };
  const cards = listed(order, query), [across, setAcross] = usePockets(), size = across * across, sheets = sheetsOf(cards, size);
  // While a card is carried there is a fresh page after the last one.
  const [spare, setSpare] = useState(0), two = useTwoPages(), step = two ? 2 : 1, openings = Math.max(1, Math.ceil(sheets.length / step)) + spare;
  const tabs = Array.from({ length: openings }, (_, i) => String(i + 1)), tab = tabs.includes(wanted) ? wanted : tabs[openings - 1], first = (Number(tab) - 1) * step;
  const {
    ready, shutting, open, burst, deskRef, bookRef, lidRef, jacketRef, looseRef, pageRef, leftRef, leafsRef,
    close, goToTab, leavePage, leaveTo, popupCentre, lean, onKeyDown, arrows, pageNo, coverUp, resting, tapCover, held: grip, letBe,
  } = useOpenBook<string>({ name: placeOf(it.id), book, swap, tabs, tab, page: tab, onTab: setTab, onClose: () => onClose(after.current) });
  const wayBack = useEffectEvent(() => close());
  useEffect(() => { if (gone) wayBack(); }, [gone]);
  useEffect(() => { if (!out) return; const t = setTimeout(() => setOut(null), 8000); return () => clearTimeout(t); }, [out]);

  // Only in one's own order, with every card in its pocket, is there a place to put one.
  const loose = order === "mine" && !query.trim() && !removing;
  const { carried, take: pickUp } = useCarry({
    book: () => bookRef.current, onTake: letBe,
    onMove: (from, to) => { arranged.set(it.id, moved(pocketsOf(inside, pockets), from, to)); setSpare(0); },
    onTurn: (way) => { const next = Number(tab) + way; if (next < 1) return; if (next > openings) { if (spare || !sheets.length) return; setSpare(1); } leavePage(way < 0); setTab(String(next)); },
  });
  if (!carried && spare) setSpare(0);
  /** With the keys: Shift and an arrow. */
  const nudge = (e: KeyboardEvent, from: number) => {
    const by = e.shiftKey && { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -across, ArrowDown: across }[e.key], to = from + (by || 0);
    if (!by || to < 0) return;
    e.stopPropagation(); e.preventDefault();
    const now = pocketsOf(inside, pockets), next = moved(now, from, to), key = now[from]!;
    playBook("pocket");
    change(() => arranged.set(it.id, next), next.map((k) => (k && inside[k]) || null), 1 + Math.floor(to / (size * step)));
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-binder-book] button[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true }));
  };

  /** Does `put`, after which these cards are in it, and lets each go to its new pocket. */
  const change = (put: () => void, next: (OwnedCard | null)[], to = 1, each = size) => {
    const placed = (list: (OwnedCard | null)[]) => new Map(list.flatMap((c, i) => (c ? [[cardKey(c.url), i] as const] : []))), lying = document.querySelector<HTMLElement>("[data-binder-book]");
    if (!lying) return put();
    morph(lying, { place: placed(cards), from: first * size }, { place: placed(next), from: (to - 1) * step * each }, () => { put(); setTab(String(to)); });
  };
  const sort = (o: Sort) => { playBook("pocket"); change(() => setOrder(o), listed(o, query)); };
  const search = (text: string) => change(() => setQuery(text), listed(order, text));
  const resize = (many: 3 | 4) => { const each = many * many; playBook("pocket"); change(() => setAcross(many), cards, 1 + Math.floor((first * size) / (each * step)), each); };
  const take = (card: OwnedCard, at: HTMLElement) => {
    const dialog = () => document.querySelector<HTMLElement>("dialog[open]");
    flyCard({ from: at, host: () => dialog() ?? document.body, big: () => dialog()?.querySelector<HTMLElement>("[data-big] > div > div"), change: () => { const all = cards.filter(isCard); held.current?.show(all, all.indexOf(card)); } });
  };
  const takeOut = (card: OwnedCard) => {
    const key = cardKey(card.url), left = listed(order, query, Object.fromEntries(Object.entries(inside).filter(([k]) => k !== key)));
    playBook("unpocket");
    change(() => {
      setOut({ card, from: made });
      if (mine) binders.set(withCard(made, mine.id, key)); else { binder.toggle(card); binders.set(made.map((b) => (b.cards.includes(key) ? withCard([b], b.id, key)[0] : b))); }
    }, left, Math.min(Number(tab), Math.max(1, Math.ceil(left.length / size / step))));
    if (n === 1) setRemoving(false);
  };
  const undo = () => { if (!out) return; playBook("pocket"); change(() => { if (!all[cardKey(out.card.url)]) binder.toggle(out.card); binders.set(out.from); setOut(null); }, listed(order, query, { ...inside, [cardKey(out.card.url)]: out.card }), Number(tab)); };

  const page = (i: number, left?: boolean) => <Pockets cards={sheets[i]} number={i + 1} across={across} left={left} removing={removing} onPick={removing ? takeOut : take} carried={carried} onTake={loose ? pickUp : undefined} onNudge={loose ? nudge : undefined} />;
  const empty = !n ? (
    <div className={`${pocket.note} ${own.empty}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={homePicture(52)} alt="" />
      <h2>{mine ? "This binder is empty" : "No cards yet"}</h2>
      <p>{mine ? "Pick some of your cards for it." : coins ? "Buy a card in the TCG Dex, or put one of your pulls in from the pull box." : "Open a card in the TCG Dex or the Pokédex and press “I have this card”. It goes straight into a pocket here."}</p>
      {mine && Object.keys(all).length ? <button onClick={() => setSheet("add")}>Add cards</button> : <Link href="/tcg">Open the TCG Dex</Link>}
    </div>
  ) : !cards.length && <div className={`${pocket.note} ${own.empty}`}><h2>No card called that</h2><button onClick={() => search("")}>Show all cards</button></div>;
  const onRight = <div key={tab} className={pocket.fill}>{page(two ? first + 1 : first)}{empty}</div>, onLeft = two && page(first, true);
  // The cards of the pages next to these, so that they are there when one is turned.
  const soon = [...new Set([first - step, first - 1, first + step, first + 2 * step - 1])].flatMap((i) => sheets[i] ?? []).filter(isCard);
  const marks = cards.length ? marksAt(openings) : [], current = marks.findLastIndex((m) => m < Number(tab)), thin = Math.min(1, 12 / openings), faces = facesAt(cards.map((c) => c ?? {}), marks, step * size);
  const labelOf = (m: number) => { const at = m * step * size, end = at < cards.length ? Math.min(at + step * size, cards.length) : at + step * size; return end > at + 1 ? `${at + 1}–${end}` : String(end); };
  const { deep, bright } = tonesOf(it.color), air = useMemo(() => setAir(it.name, [it.front, ...it.more].flatMap((c) => c?.id ?? []), world.types), [it, world]);

  return (<>
    <div
      ref={deskRef} className={`${styles.desk} ${pocket.lively}`} data-desk data-open={open || undefined} data-swapped={swap ? "" : undefined} onClick={close} onKeyDown={onKeyDown} onPointerMove={lean}
      style={{ ...madeOf(it), "--c": it.color, "--deep": deep, "--bright": bright, "--bright2": bright, "--deep2": deep } as CSSProperties}
    >
      <div className={styles.world} aria-hidden><WorldAir shapes={air.shapes} colors={air.colors} picture={null} page={Number(tab)} burst={burst} at={popupCentre} /></div>
      <button onClick={close} className={styles.close} aria-label="Close"><X size={20} /></button>
      {near.map((b, i) => b && (
        <button key={i} className={`${styles.next} ${own.near}`} data-side={i ? "right" : "left"} onClick={() => { if (leaveTo(i ? -1 : 1)) onGoTo(b.id, i ? -1 : 1); }} aria-label={`${i ? "Next" : "Previous"} binder: ${b.name}`} title={b.name}>
          {!i && <ChevronLeft size={18} aria-hidden />}<span>{b.name}</span>{i > 0 && <ChevronRight size={18} aria-hidden />}
        </button>
      ))}
      {out ? <p className={own.told} role="status" onClick={(e) => e.stopPropagation()}>{out.card.name} is out of {mine ? "this binder" : "your binders"}. <button onClick={undo}>Put it back</button></p>
        : n > 0 && (
          <div className={`${shelf.search} ${own.find}`} onClick={(e) => e.stopPropagation()}>
            <Search size={20} aria-hidden />
            <input type="text" value={query} onChange={(e) => search(e.target.value)} placeholder="Name or set" aria-label="Search this binder" />
            {query && <small role="status">{cards.length} found</small>}
            {query && <button onClick={() => search("")} aria-label="Clear search"><X size={20} aria-hidden /></button>}
          </div>
        )}
      <div
        ref={bookRef} role="dialog" aria-modal="true" aria-label={it.name} tabIndex={-1} data-binder-book className={`${styles.open} ${pocket.binder} ${own.bind} outline-none`}
        data-ready={ready || undefined} data-shutting={shutting || undefined} onClick={(e) => e.stopPropagation()} {...grip}
      >
        <div className={styles.half}>
          <div className={styles.marks} role="tablist" aria-label="Pages">
            {marks.map((m, i) => <button key={m} role="tab" aria-selected={i === current} data-passed={i < current || undefined} style={{ "--i": i } as CSSProperties} onClick={() => goToTab(String(m + 1))}><TabFace id={faces[i]} />{labelOf(m)}</button>)}
          </div>
          <div className={styles.board} />
          <RearCover masthead="BINDER" name={it.name} text={cardsOf(it.count)} spine={<BinderSide it={it} />} />
          <div className={styles.stack} style={{ "--n": Math.round((openings - 1 - pageNo) * thin) } as CSSProperties} />
          <div className={styles.page}><div className={styles.sheet} ref={pageRef}>{onRight}</div></div>
        </div>
        <div className={`${styles.half} ${styles.lid}`} ref={lidRef} style={{ transform: "rotateY(-180deg)" }}>
          <div className={styles.jacket} ref={jacketRef} aria-hidden />
          <div className={styles.inside}><div className={styles.stack} style={{ "--n": Math.round(pageNo * thin) } as CSSProperties} /><div className={styles.illus} ref={leftRef}>{onLeft}</div></div>
        </div>
        <span className={pocket.rings} aria-hidden><i /><i /><i /></span>

        <div className={`${styles.versions} ${pocket.choices} ${own.tools}`} role="group" aria-label="This binder">
          {n > 0 && <select value={order} aria-label="Order" onChange={(e) => sort(e.target.value as Sort)}>{Object.entries(SORTS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>}
          {n > 0 && ([3, 4] as const).map((k) => <button key={k} aria-pressed={across === k} aria-label={`${k} by ${k} cards to a page`} data-gap={k === 3 || undefined} onClick={() => { if (across !== k) resize(k); }}>{k}×{k}</button>)}
          {mine && <button data-gap onClick={() => { playBook("tap"); setSheet("add"); }} aria-label="Add cards"><Plus size={20} strokeWidth={3} aria-hidden /><span>Add</span></button>}
          {n > 0 && <button data-gap={!mine || undefined} aria-pressed={removing} aria-label={removing ? "Stop removing cards" : "Remove cards"} onClick={() => { playBook("tap"); setRemoving(!removing); }}>{removing ? <Check size={20} strokeWidth={3} aria-hidden /> : <Trash2 size={18} aria-hidden />}<span>{removing ? "Done" : "Remove"}</span></button>}
          {mine && <button onClick={() => { playBook("tap"); setSheet("edit"); }} aria-label="Change this binder"><Pencil size={18} aria-hidden /><span>Change</span></button>}
        </div>
        {!book && <div className={`${styles.loose} ${pocket.loose}`} ref={looseRef} data-loose aria-hidden inert><BinderCover it={it} /></div>}
        {([["left", ChevronLeft, "Previous page"], ["right", ChevronRight, "Next page"]] as const).map(([side, Arrow, word]) => {
          const next = arrows[side], label = next.to ? word : next.label!;
          return <button key={side} className={styles.turn} data-side={side} onClick={next.go} aria-label={label} title={label}><Arrow size={28} strokeWidth={3} aria-hidden /></button>;
        })}
        {coverUp && resting && <button className={styles.flip} data-side={coverUp} onClick={tapCover} aria-label="Put the book back" />}
        <div className={styles.leafs} ref={leafsRef} aria-hidden inert />
        {ready && <div hidden>{soon.map((c) => <CardImage key={cardKey(c.url)} url={c.url} loading="eager" />)}</div>}
      </div>
    </div>
    <BinderCard ref={held} sets={sets} day={day} forms={forms} made={made} here={mine} onRemove={takeOut} />
    {sheet === "add" && mine && <Add all={all} to={mine} made={made} onClose={() => setSheet(null)} />}
    {sheet === "edit" && mine && <Edit was={mine} front={it.front} more={it.more} cards={inside} world={world} onClose={() => setSheet(null)} onDone={(b) => { binders.set(made.map((x) => (x.id === mine.id ? { ...x, ...b } : x))); setSheet(null); }} onDelete={() => { setSheet(null); after.current = () => { binders.set(binders.get().filter((x) => x.id !== mine.id)); arranged.set(mine.id, null); playBook("cardToss"); }; close(); }} />}
  </>);
}

/** A page of pockets, and what is in them. */
function Pockets({ cards, number, across, left, removing, onPick, carried, onTake, onNudge }: { cards?: (OwnedCard | null)[]; number: number; across: number; left?: boolean; /** A tap takes it out. */ removing: boolean; onPick: (card: OwnedCard, at: HTMLElement) => void; /** The one in the hand. */ carried: string | null; onTake?: (e: PointerEvent<HTMLElement>, key: string, at: number) => void; onNudge?: (e: KeyboardEvent, at: number) => void }) {
  const base = (number - 1) * across * across;
  return (
    <div className={pocket.sheet} data-pockets data-left={left || undefined} data-small={across > 3 || undefined} style={{ "--across": across } as CSSProperties}>
      <ul aria-label={cards ? `Page ${number}` : undefined}>
        {Array.from({ length: across * across }, (_, at) => {
          const c = cards?.[at], words = c ? [c.name, c.set].filter(Boolean).join(", ") : undefined;
          return (
            <li key={c ? cardKey(c.url) : at} data-at={base + at} data-full={c && cardKey(c.url) !== carried ? "" : undefined}>
              {c && <button data-key={cardKey(c.url)} data-held={cardKey(c.url) === carried || undefined} data-carry={onTake ? "" : undefined} aria-keyshortcuts={onNudge && "Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown"} onPointerDown={onTake && ((e) => onTake(e, cardKey(c.url), base + at))} onKeyDown={onNudge && ((e) => onNudge(e, base + at))} aria-label={`${removing ? "Remove " : ""}${words}`} title={words || undefined} onClick={(e) => onPick(c, e.currentTarget)}><CardImage url={c.url} loading="eager" draggable={false} data-card={c.url} />{removing && <i className={collect.bin}><X size={20} strokeWidth={4} aria-hidden /></i>}</button>}
            </li>
          );
        })}
      </ul>
      <p>{cards && number}</p>
    </div>
  );
}
