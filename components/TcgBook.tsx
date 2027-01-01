"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { Binder } from "@/lib/binder";
import { playBook } from "@/lib/bookSounds";
import { cardKey } from "@/lib/fullArtCards";
import { itemIconUrl } from "@/lib/itemIcons";
import { iconOf } from "@/lib/menuIcons";
import { ruleOf } from "@/lib/openPack";
import { facesAt, inSetOrder, marksAt, rareMarksAt, sheetsOf, type SetOrder } from "@/lib/setBinder";
import { rowsAt } from "@/lib/priceMode";
import { usePrices } from "./usePrices";
import { useCopies } from "./useWallet";
import { costs, showCard, type SetRow, type ShownCard } from "@/lib/tcgSets";
import { useTwoPages } from "./bookMoves";
import { morph } from "./morph";
import { Corner } from "./Owned";
import RearCover from "./RearCover";
import { TcgCover, TcgSide, tonesOf, type SetBook } from "./TcgCover";
import { readyPacks, dateOf, load, Logo, Pack, PackStack, Small, Worth, type PickCard } from "./TcgParts";
import { mascotOf } from "@/lib/mascot";
import { grainStyle } from "@/lib/grain";
import { setAir } from "@/lib/setAir";
import { placePicture, shopScene, smallPlace, type World } from "@/lib/shopPlace";
import TcgPack from "./TcgPack";
import { KitOpen } from "./BoxOpen";
import type { BoxFace } from "@/lib/bundles";
import TcgSheet, { usePockets, useGaps, wordsFor } from "./TcgSheet";
import { useOpenBook } from "./useOpenBook";
import WorldAir from "./WorldAir";
import ItemPic from "./ItemPic";
import styles from "./Book.module.css";
import own from "./TcgBook.module.css";

const have = (c: ShownCard, mine: Binder) => !!c.url && !!mine[cardKey(c.url)];
const SORTS: Record<SetOrder, string> = { number: "Number", worth: "Price", rare: "Rarity" };
const SHOWS = { all: "All", mine: "Yours", rest: "Missing" } as const;
export type Show = keyof typeof SHOWS;
/** The same book again, with only these cards in it. */
export interface Part { show: Show; order: SetOrder }

/** The Pokémon on a tab. */
// eslint-disable-next-line @next/next/no-img-element
export const TabFace = ({ id }: { id?: number }) => (id ? <img src={iconOf(id)} alt="" className={own.face} draggable={false} onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} /> : null);
/** Behind the packs on its front page: the place on its cover, or without one a card of it. */
function Scene({ set }: { set: SetBook["set"] }) {
  const [bad, setBad] = useState(false), [there, setThere] = useState(false);
  // The small one of its cover is there already, and lies under it until all of the large one is.
  // eslint-disable-next-line @next/next/no-img-element
  if (set.view && !bad) return <span className={own.scene} data-place><img src={smallPlace(set.view)} alt="" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} /><img ref={(img) => { if (img?.complete && img.naturalWidth) setThere(true); }} data-there={there || undefined} src={placePicture(set.view)} alt="" decoding="async" referrerPolicy="no-referrer" onLoad={() => setThere(true)} onError={() => setBad(true)} /></span>;
  return set.art ? <span className={own.scene}><Small card={showCard(set, set.art[0])} sharp eager /></span> : null;
}

/** A set as an open binder: about it at the front, then all its cards in pockets. */
export default function TcgBook({ item, book, spine, swap, part: now, shop, gift, onShop, again, nearby, forms, world, mine, onPick, onGoTo, onClose }: {
  item: SetBook;
  /** For its shop. */
  world: World;
  // The book on the shelf, unless it came out of a pack or from another book; and its side, when that is what was tapped.
  book?: HTMLElement;
  spine?: HTMLElement;
  swap?: number;
  /** Which of its cards are in it. */
  part?: Part;
  /** Its shop is wanted right away, or one of its boxes. */
  shop?: true | number;
  /** This pack of it is a gift. */
  gift?: { pack: number; /** All of these, out of the bag. */ sealed?: number[]; onTorn: () => void };
  /** Its cards come in the packs of another set: that one's shop. */
  onShop: (set: string, swap: number) => void;
  /** It was this very set that lay here, with other cards in it. */
  again?: boolean;
  nearby: (SetBook | undefined)[];
  forms: Record<string, number>;
  mine: Binder;
  onPick: PickCard;
  onGoTo: (item: SetBook, swap: number, part?: Part) => void;
  onClose: () => void;
}) {
  const { set, series, color } = item;
  const { shown: money, mode: { coins } } = usePrices();
  const [rows, setRows] = useState<SetRow[] | "failed" | null>(null), [tries, setTries] = useState(0);
  // A tap on its binder at the end of an opening turns it to one's own.
  const [turned, setTurned] = useState(false), show: Show = turned ? "mine" : now?.show ?? "all", [order, setOrder] = useState<SetOrder>(now?.order ?? "number"), [wanted, setTab] = useState(now ? "1" : "0");
  const [opening, setOpening] = useState<{ pack: number; box?: BoxFace; gift?: () => void; sealed?: number[] } | null>(null);
  const [gaps, setGaps] = useGaps(), [across, setAcross] = usePockets(), size = across * across;
  useEffect(() => {
    let on = true;
    load<SetRow[]>(set.id).then((r) => { if (on) setRows(r); }, () => { if (on) setRows("failed"); });
    return () => { on = false; };
  }, [set.id, tries]);
  const cards = useMemo(() => (Array.isArray(rows) ? rowsAt(rows, set.id, money).map((r) => showCard(set, r)) : null), [rows, set, money]);
  // One's own are those in the binder, and those that came out of a pack and lie loose.
  const seen = useCopies(), got = useCallback((c: ShownCard) => have(c, mine) || (!!c.url && !!seen[cardKey(c.url)]), [mine, seen]), owned = cards?.filter((c) => have(c, mine)).length ?? 0, best = useMemo(() => set.best.map((r) => showCard(set, r)), [set]);
  const priced = best.some((c) => c.price && !c.guess), ranked = priced || best.some((c) => c.rare);
  // A set of promos has one rarity only.
  const sorts: SetOrder[] = ["number", ...(best.some((c) => c.price) ? ["worth" as const] : []), ...(best.some((c) => c.rare && c.rare !== "Promo") ? ["rare" as const] : [])];
  const shown = useMemo(() => cards && inSetOrder(show === "all" || (show === "mine" && gaps) ? cards : cards.filter((c) => got(c) === (show === "mine")), order), [cards, show, gaps, order, got]);
  const sheets = useMemo(() => sheetsOf<ShownCard | null>(shown ?? Array(set.count).fill(null), size), [shown, set.count, size]);

  const two = useTwoPages(), step = two ? 2 : 1, openings = Math.max(1, Math.ceil(sheets.length / step));
  const tabs = useMemo(() => Array.from({ length: openings + 1 }, (_, i) => String(i)), [openings]);
  const tab = tabs.includes(wanted) ? wanted : tabs[openings];
  const {
    ready, shutting, open, burst, deskRef, bookRef, lidRef, jacketRef, looseRef, pageRef, leftRef, leafsRef,
    close, goToTab, leaveTo, popupCentre, lean, onKeyDown, arrows, pageNo, coverUp, resting, tapCover, held,
  } = useOpenBook<string>({ name: set.id, book, spine, swap, again: !!now && again, tabs, tab, page: tab, onTab: setTab, onClose });

  // What can be in its packs: its own cards, and those of the set that comes along in them.
  const { plus } = item, [extra, setExtra] = useState<SetRow[] | null>(null);
  useEffect(() => {
    if (!plus) return;
    let on = true;
    load<SetRow[]>(plus.id).then((r) => { if (on) setExtra(r); }, () => { if (on) setExtra([]); });
    return () => { on = false; };
  }, [plus]);
  const pool = useMemo(() => (cards && (!plus || extra) ? [...cards, ...(plus && extra ? rowsAt(extra, plus.id, money).map((r) => showCard(plus, r)) : [])] : null), [cards, plus, extra, money]);
  useEffect(() => { readyPacks(set); }, [set]);
  // The place its shop stands in is there by the time that is opened.
  useEffect(() => { const url = pool && set.packs.length && shopScene(world, set, pool, mascotOf(pool, 0, forms))?.src; if (url) { const img = new Image(); img.referrerPolicy = "no-referrer"; img.src = url; } }, [pool, set, world, forms]);
  const { deep, bright } = tonesOf(color), rule = useMemo(() => (pool && set.packs.length ? ruleOf(pool) : undefined), [pool, set]);
  // A trainer kit is no pack one is lucky with: it is a box with two decks. And some sets only come in the packs of another.
  const kit = useMemo((): BoxFace | undefined => (set.series === "tk" && set.packs.length ? { id: 0, name: set.name, kind: "kit", packs: 0, picture: set.packs[0], look: set.looks?.[0] ?? null, ...(set.price ? { price: set.price } : {}) } : undefined), [set]);
  const main = !kit && !rule && set.with?.opens ? set.with : undefined, sold = main ? { ...set, packs: main.packs, looks: main.looks, more: undefined } : set;
  const openIt = () => { if (main) { if (leaveTo(-1)) onShop(main.id, -1); } else setOpening({ pack: 0 }); };
  const decks = useMemo(() => (kit && pool ? [set, plus].flatMap((s) => (s ? [{ name: `${/\(([^)]+)\)/.exec(s.name)?.[1] ?? s.name} deck`, cards: pool.filter((c) => c.set.id === s.id) }] : [])) : []), [kit, pool, set, plus]);
  // Sent here for its shop: that opens as soon as the book lies there.
  const sent = useRef(false);
  useEffect(() => {
    if (!shop || sent.current || !ready || !(rule || kit)) return;
    const soon = setTimeout(() => { sent.current = true; setOpening(gift ? { pack: gift.pack, gift: gift.onTorn, sealed: gift.sealed } : { pack: 0, box: set.boxes?.find((b) => b.id === shop) }); }, 120);
    return () => clearTimeout(soon);
  }, [shop, gift, ready, rule, kit, set]);
  /** Puts the cards in again another way, and each goes to its new pocket. From the front page it leafs on to them. */
  const change = (book: HTMLElement, put: () => void, next: ShownCard[], to: number, from: number) => {
    if (tab === "0" || !shown) { put(); return goToTab("1"); }
    const placeOf = (list: ShownCard[]) => new Map(list.map((c, i) => [c.number, i]));
    playBook("pocket");
    morph(book, { place: placeOf(shown), from: (Number(tab) - 1) * step * size }, { place: placeOf(next), from }, () => { put(); setTab(String(to)); });
  };
  const sort = (by: SetOrder, book: HTMLElement) => change(book, () => setOrder(by), inSetOrder(shown ?? [], by), 1, 0);
  const resize = (n: 3 | 4, book: HTMLElement) => {
    // The first card in sight stays in sight.
    const each = n * n * step, at = Math.max(0, Math.floor(((Number(tab) - 1) * step * size) / each));
    change(book, () => setAcross(n), shown ?? [], at + 1, at * each);
  };
  /** One's own alone, or all of them with the missing ones in gray. */
  const fill = (book: HTMLElement) => change(book, () => setGaps(!gaps), inSetOrder(cards?.filter((c) => !gaps || got(c)) ?? [], order), 1, 0);
  /** Another of its three books: this one leaves, and that one comes, as with the next set. */
  const turnTo = (next: Show) => {
    const all = Object.keys(SHOWS), way = all.indexOf(next) > all.indexOf(show) ? -1 : 1;
    if (next !== show && leaveTo(way, true)) { onGoTo(item, way, { show: next, order }); }
  };

  const rares = order === "rare" && shown ? rareMarksAt(shown, step * size) : [];
  const labelOf = (opening: number) => {
    const at = opening * step * size, card = shown?.[at];
    // Without "Rare", where that is long: the tab is small.
    if (order === "rare") { const r = rares.find((m) => m.at === opening)?.rare ?? "Others"; return r.length > 11 ? r.replace(/ Rare$/, "").replace("Special Illustration", "Special Art") : r; }
    if (order === "worth" && card) return card.price ? costs(card) : card.rare ?? "No price";
    const end = Math.min(at + step * size, shown?.length ?? set.count);
    return end > at + 1 ? `${at + 1}–${end}` : String(end);
  };
  const marks = shown?.length === 0 ? [] : order === "rare" && shown ? rares.map((m) => m.at) : marksAt(openings), current = marks.findLastIndex((m) => m < Number(tab)), faces = facesAt(shown ?? [], marks, step * size);
  const page = (i: number, left?: boolean) => <TcgSheet key={`${show} ${order} ${across}`} cards={sheets[i] ?? []} across={across} number={sheets[i] && i + 1} left={left} gray={show === "mine" && gaps ? (c) => !got(c) : undefined} onPick={(n, from) => onPick(shown!, i * size + n, from)} />;
  const nothing = rows === "failed" ? <div className={own.note} role="alert"><p>The cards didn’t load.</p><button onClick={() => { setRows(null); setTries(tries + 1); }}>Try again</button></div>
    : shown?.length === 0 && <div className={own.note}><p>{show === "mine" ? coins ? "None of these yet. Open a pack, or pick a card and buy it." : "None of these yet. Open a pack, or pick a card and press “I have this card”." : "You have every card of this set!"}</p><button onClick={() => turnTo("all")}>Show all</button></div>;

  // The front: on the left its packs before its best card, on the right the five best in pockets, the first as big as four.
  const packs = <div className={own.packs} data-packs>{sold.packs.length ? <button disabled={!rule && !kit && !main} onClick={openIt} aria-label={kit ? `Open the box of ${set.name}` : `Open packs of ${(main ?? set).name}`}><PackStack set={sold} /></button> : <Pack set={set} />}</div>;
  const frontPage = (
    <div className={own.front}>
      <Scene set={set} />
      <header><Logo set={set}><h2>{set.name}</h2></Logo><p>{set.count} {set.count === 1 ? "card" : "cards"}{set.day && `, ${dateOf(set.day)}`}</p></header>
      {packs}
      {(rule || kit || main) && <button className={own.tear} disabled={!!kit && !pool} onClick={openIt}>{kit ? "Open the box" : "Open packs"}{main ? <small>Comes in {main.name} packs</small> : set.price && <small>{costs(set)}{!kit && " each"}</small>}</button>}
    </div>
  );
  // Every card of the set as a card of its own: those one had in the hand, and those that are in the binder.
  const all = cards ?? [], state = all.map((c) => (have(c, mine) ? "mine" : c.url && seen[cardKey(c.url)] ? "seen" : undefined)), met = state.filter(Boolean).length, wide = Math.ceil(Math.sqrt(set.count * 1.72));
  const five = (
    <div className={`${own.sheet} ${own.five}`}>
      <ul data-best aria-label={priced ? "Worth the most" : ranked ? "The rarest" : "Top cards"}>
        {best.map((c, i) => <li key={c.number} data-full=""><button onClick={(e) => onPick(best, i, e.currentTarget)} title={`${c.name}, ${c.number}`} aria-label={wordsFor(c)}><Small card={c} sharp={!i} eager /><Corner url={c.url}><Worth whole={!i || (c.price ?? 0) < 1e7} card={c} marks /></Corner></button></li>)}
        <li className={own.got}>
          <span aria-hidden style={{ "--wide": wide } as CSSProperties}>{Array.from({ length: set.count }, (_, i) => <i key={i} data-is={state[i]} />)}</span>
          <p data-is="seen"><b>{met}</b> seen</p><p data-is="mine"><b>{owned}</b> in my binder</p>
        </li>
      </ul>
      <p>{priced ? "The five that are worth the most" : ranked ? "The five rarest" : "The five best"}</p>
    </div>
  );
  const first = (Number(tab) - 1) * step;
  const [onLeft, onRight] = tab === "0" ? [frontPage, two ? five : <div className={own.fill}>{frontPage}{five}</div>]
    : [two ? page(first, true) : null, <div key={tab} className={own.fill}>{page(two ? first + 1 : first)}{nothing}</div>];
  // The cards of the next and the last opening, so that they are there when a page is turned.
  const near = [...new Set([first - step, first - 1, first + step, first + 2 * step - 1])].flatMap((i) => sheets[i] ?? []);
  // And those that come when it is sorted the other way, or has more pockets.
  const others = useMemo(() => {
    if (!shown) return [];
    const n = across === 3 ? 16 : 9, each = n * step, at = Math.max(0, Math.floor(((Number(tab) - 1) * step * size) / each)) * each;
    return [...(ranked ? (["number", "worth", "rare"] as const).filter((o) => o !== order).flatMap((o) => inSetOrder(cards?.filter((c) => shown.includes(c)) ?? [], o).slice(0, step * size)) : []), ...shown.slice(at, at + each)];
  }, [shown, cards, across, step, size, tab, ranked, order]);
  // What its name and its best cards are about fills the air.
  const air = useMemo(() => { const own = set.best.map((r) => showCard(set, r)), who = mascotOf(own, 0, forms); return setAir(set.name, [...new Set([...(who ? [who.id] : []), ...own.flatMap((c) => c.id ?? [])])], world.types); }, [set, forms, world]);
  // Past a dozen, a page more is a thinner one.
  const thin = Math.min(1, 12 / openings), choice = (on: boolean, text: ReactNode, pick: (book: HTMLElement) => void, more: { label?: string; gap?: boolean } = {}) => (
    <button key={more.label ?? String(text)} aria-pressed={on} aria-label={more.label} data-gap={more.gap || undefined} onClick={(e) => { if (!on) pick(e.currentTarget.closest<HTMLElement>("[role=dialog]")!); }}>{text}</button>
  );

  return (
    <div
      ref={deskRef} className={`${styles.desk} ${own.lively}`} data-desk data-open={open || undefined} data-swapped={swap ? "" : undefined} onClick={close} onKeyDown={onKeyDown} onPointerMove={lean}
      style={{ ...grainStyle(set.grain, set.id), "--c": color, "--deep": deep, "--bright": bright, "--bright2": bright, "--deep2": deep } as CSSProperties}
    >
      <div className={styles.world} aria-hidden><WorldAir shapes={air.shapes} colors={air.colors} picture={null} page={Number(tab)} burst={burst} at={popupCentre} /></div>
      <button onClick={close} className={styles.close} aria-label="Close"><X size={20} /></button>
      {nearby.map((b, i) => b && (
        <button key={i} className={`${styles.next} ${own.next}`} data-side={i ? "right" : "left"} onClick={() => { if (leaveTo(i ? -1 : 1)) onGoTo(b, i ? -1 : 1); }} aria-label={`${i ? "Next" : "Previous"} set: ${b.set.name}`} title={b.set.name}>
          {!i && <ChevronLeft size={18} aria-hidden />}<Logo set={b.set}><span>{b.set.name}</span></Logo>{i > 0 && <ChevronRight size={18} aria-hidden />}
        </button>
      ))}
      <div
        ref={bookRef} role="dialog" aria-modal="true" aria-label={set.name} tabIndex={-1} className={`${styles.open} ${own.binder} outline-none`}
        data-ready={ready || undefined} data-shutting={shutting || undefined} onClick={(e) => e.stopPropagation()} {...held}
      >
        <div className={styles.half} data-page>
          <div className={styles.marks} role="tablist" aria-label="Pages">
            <button role="tab" aria-selected={tab === "0"} data-passed={pageNo > 0 || undefined} style={{ "--i": 0 } as CSSProperties} onClick={() => goToTab("0")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={itemIconUrl("card-key")} alt="" width={30} height={30} className={styles.item} />Set
            </button>
            {marks.map((m, i) => <button key={m} role="tab" aria-selected={tab !== "0" && i === current} data-passed={i < current || undefined} style={{ "--i": i + 1 } as CSSProperties} onClick={() => goToTab(String(m + 1))}><TabFace id={faces[i]} />{labelOf(m)}</button>)}
          </div>
          <div className={styles.board} />
          <RearCover masthead={series.toUpperCase()} corner={set.day.slice(0, 4)} name={set.name} text={`${set.count} cards${set.day ? `, ${dateOf(set.day)}` : ""}`} spine={<TcgSide item={item} />}>{best.slice(0, 3).map((c) => <span key={c.number}>{c.name}</span>)}</RearCover>
          <div className={styles.stack} style={{ "--n": Math.round((openings - pageNo) * thin) } as CSSProperties} />
          <div className={styles.page}><div className={styles.sheet} ref={pageRef}>{onRight}</div></div>
        </div>
        <div className={`${styles.half} ${styles.lid}`} ref={lidRef} style={{ transform: "rotateY(-180deg)" }}>
          <div className={styles.jacket} ref={jacketRef} aria-hidden />
          <div className={styles.inside}><div className={styles.stack} style={{ "--n": Math.round(pageNo * thin) } as CSSProperties} /><div className={styles.illus} ref={leftRef}>{two && onLeft}</div></div>
        </div>
        <span className={own.rings} aria-hidden><i /><i /><i /></span>

        {show === "mine" && <div className={own.gaps}><button aria-pressed={gaps} disabled={!cards} title="The cards you don’t have, in gray" onClick={(e) => fill(e.currentTarget.closest<HTMLElement>("[role=dialog]")!)}>{gaps ? "Hide gaps" : "Show gaps"}</button></div>}
        <div className={`${styles.versions} ${own.choices}`} role="group" aria-label="Show">
          {(Object.keys(SHOWS) as Show[]).map((k) => choice(show === k, <><ItemPic of={k} />{SHOWS[k]}</>, () => turnTo(k), { label: SHOWS[k] }))}
          {sorts.length > 1 && sorts.map((o, i) => choice(order === o, <><ItemPic of={o} />{SORTS[o]}</>, (b) => sort(o, b), { label: `Sort by ${SORTS[o].toLowerCase()}`, gap: !i }))}
          {([3, 4] as const).map((n) => choice(across === n, `${n}×${n}`, (b) => resize(n, b), { label: `${n} by ${n} cards to a page`, gap: n === 3 }))}
        </div>
        {!book && <div className={`${styles.loose} ${own.loose}`} ref={looseRef} data-loose aria-hidden inert><TcgCover item={item} /></div>}
        {([["left", ChevronLeft, "Previous page"], ["right", ChevronRight, "Next page"]] as const).map(([side, Arrow, word]) => {
          const next = arrows[side], label = next.to ? word : next.label!;
          return <button key={side} className={styles.turn} data-side={side} onClick={next.go} aria-label={label} title={label}><Arrow size={28} strokeWidth={3} aria-hidden /></button>;
        })}
        {coverUp && resting && <button className={styles.flip} data-side={coverUp} onClick={tapCover} aria-label="Put the book back" />}
        <div className={styles.leafs} ref={leafsRef} aria-hidden inert />
        {opening && kit && <KitOpen box={kit} decks={decks} set={set} world={world} onInfo={onPick} onClose={() => { setOpening(null); requestAnimationFrame(() => bookRef.current?.focus({ preventScroll: true })); }} />}
        {opening && rule && <TcgPack gift={opening.gift} sealed={opening.sealed} box={opening.box} onFind={(c) => { const at = inSetOrder(cards ?? [], order).findIndex((x) => x.url === c.url); setTurned(true); setGaps(true); setTab(String(Math.floor(Math.max(0, at) / (step * size)) + 1)); }} item={item} onInfo={(c, from) => onPick([{ ...c, opening: true }], 0, from)} pack={opening.pack} set={set} cards={pool!} rule={rule} forms={forms} world={world} home={() => [...bookRef.current?.querySelectorAll<HTMLElement>("[data-packs] [data-design]") ?? []]} more={plus?.name.replace(`${set.name} `, "")} onClose={() => { setOpening(null); requestAnimationFrame(() => bookRef.current?.focus({ preventScroll: true })); }} />}
        {ready && <div hidden>{[...near, ...others].map((c, i) => c && <Small key={`${c.number} ${i}`} card={c} eager />)}</div>}
      </div>
    </div>
  );
}
