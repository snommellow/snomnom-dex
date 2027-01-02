"use client";

// What is paid for waits in here, and it looks like the bag of the game that was out when most of it was: its pockets, its list with "× 3" behind each name,
// what is chosen shown large, and a window that says what that is. One's binders and the loose cards have a pocket each. Drawn after pictures of those
// screens; the pictures of the bags are the games' own (lib/bagArt.ts).
import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { BAG_ART, type Pocket } from "@/lib/bagArt";
import { grainStyle } from "@/lib/grain";
import { cardSign } from "@/lib/gameSigns";
import { pocketPicture } from "@/lib/pocketItems";
import type { SetBook } from "@/lib/setShelf";
import type { ShownCard } from "@/lib/tcgSets";
import BagDrawing from "./BagDrawing";
import type { Inside } from "./BagInside";
import type { BagOrder } from "./BagSort";
import BinderCover, { madeOf, type Shut } from "./BinderCover";
import GameText from "./GameText";
import { TcgCover } from "./TcgCover";
import { shutOf, useBinders } from "./MyBinders";
import { useBinder } from "./Owned";
import PackPicture, { type Line } from "./PackPicture";
import { looseCards } from "./PullBox";
import { Small, type PickCard } from "./TcgParts";
import { useCopies } from "./useWallet";
import styles from "./GameBag.module.css";

const POCKETS = [["packs", "Packs", "No packs in here. What you pay for at the checkout goes into this bag."], ["binder", "Binder", ""], ["sets", "Sets", "No sets in here. Own or pull a card, and the binder of its set goes in here."], ["box", "Pull box", "No loose cards. Pulls you don’t put in your binder go in here."]] as const satisfies [Pocket, string, string][];
/** These show the bag large, and what is chosen in a small window beside the text that explains it. */
const WINDOW = ["RS", "FRLG", "DP", "HGSS", "BW", "B2W2"];
/** There the name of it is over that window, and how many there are beside it. */
const NAMED = ["BW", "B2W2"];
/** How one changes the pocket: most of the older ones show its name between two arrows, later ones a row of signs, with the name beside it or below. */
const KIND: Record<string, "name" | "icons" | "words"> = { GS: "name", RS: "name", FRLG: "name", BW: "name", B2W2: "name", PMD: "name", DP: "icons", HGSS: "icons", XY: "icons", SM: "icons", SWSH: "icons", SV: "icons", ZA: "icons", BDSP: "icons", COLO: "icons", TCGB: "icons", POKO: "icons" };
/** There the two keys of the Switch turn to the next pocket. */
const KEYS = ["POKO", "ZA"];
/** Of these the list ends with a way out. */
const OLD = ["RB", "GS", "RS", "FRLG", "DP"];
/** These have a small picture before each name. */
const ROWS = ["HGSS", "SM", "SWSH", "SV", "ZA", "TCGP", "BDSP", "PLA", "LGPE", "GO", "SITE", "TCGB", "POKO"];
/** And these no list at all: one picture beside the next. */
const TILES = ["PLA", "LGPE", "GO", "SITE", "POKO"];

/** These change from one moment to the next, as they did in their games; everywhere else what was there fades as the next comes. */
const AT_ONCE = ["RB", "GS", "RS", "FRLG"];
/** And in these it only fades. */
const STILL = ["DP", "HGSS", "BW", "B2W2", "PMD"];

/** More loose cards than that are easier to find in the box itself. */
const SOME = 300;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const about = (l: Line) => l.kit ? "Two decks that are ready to play. Open it to see who is in them."
  : l.box ? `${l.what}. Open it to get them out.`
  : `A booster pack from ${MONTHS[Number(l.set.day.slice(5, 7)) - 1]} ${l.set.day.slice(0, 4)}, with ${l.set.count} cards to find.`;
const few = (n: number) => (n > 999 ? "999+" : String(n));

/** What lies in a pocket: something to open, a binder, or a card. */
interface Thing { key: string; name: string; what?: string; n: number; about: string; /** What sort of thing it is, to have the same ones together. */ kind: string; line?: Line; card?: ShownCard; /** Opens as the book it is shown as. */ page?: { open: Inside; binder?: Shut; set?: SetBook } }
function inOrder(all: Thing[], order: BagOrder): Thing[] {
  if (order === "name") return all.toSorted((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
  if (order === "many") return all.toSorted((a, b) => b.n - a.n);
  return order === "kind" ? all.toSorted((a, b) => a.kind.localeCompare(b.kind, "en", { numeric: true })) : all;
}

export default function GameBag({ lines, list, look, order, every, news, onNews, undo, most, onOpen, onCard, onInside, begun, onToss, onClose }: {
  lines: Line[]; list: RefObject<HTMLUListElement | null>; look: string; order: BagOrder; /** Every card there is, by its key, as soon as they are there. */ every: Map<string, ShownCard> | "failed" | null;
  /** What was just put in, or taken out. */ news?: string; onNews: () => void; undo?: () => void; /** So many are opened at once. */ most: number; onOpen: (line: Line, n: number, from: HTMLElement) => void; onCard: PickCard; /** A binder, or the whole pull box. */ onInside: (of: Inside, /** The cover it comes out of, and goes back into. */ book?: HTMLElement) => void; /** The sets one has cards of, as they stand on the shelf. */ begun: SetBook[]; /** What cost nothing can go back. */ onToss?: (line: Line) => void; onClose: () => void;
}) {
  const ref = useRef<HTMLElement>(null), [pocket, setPocket] = useState<Pocket>("packs"), [picks, setPicks] = useState<Partial<Record<Pocket, { key: string; at: number }>>>({}), [way, setWay] = useState(0);
  const cards = useBinder(), made = useBinders(), copies = useCopies(), loose = looseCards(copies, cards), nr = POCKETS.findIndex(([p]) => p === pocket);
  const things = useMemo((): Thing[] => {
    if (pocket === "packs") return lines.map((l) => ({ key: l.key, name: l.name, what: l.what ?? "Booster pack", n: l.packs.length, about: about(l), kind: l.kit ? "3" : l.box ? "2" : "1", line: l }));
    if (pocket === "binder") return shutOf(cards, made).map((b, i) => ({ key: b.id, name: b.name, what: i ? "Made by you" : "Everything you keep", n: b.count, kind: String(i), about: b.count ? i ? "A binder of your own. Open it to turn its pages." : "Every card you keep, page by page." : "Cards you want to keep go in here.", page: { open: { binder: b.id }, binder: b } }));
    if (pocket === "sets") return begun.map((b) => ({ key: b.key, name: b.set.name, what: `${b.have} of ${b.set.count} cards`, n: b.have ?? 0, kind: b.series, about: `The binder of ${b.set.name}. You have ${b.have} of its ${b.set.count} cards.`, page: { open: { set: b.key }, set: b } }));
    return !every || every === "failed" ? [] : Object.entries(copies).reverse().flatMap(([key, n]) => { const card = cards[key] ? undefined : every.get(key); return card ? [{ key, name: card.name, what: card.set.name, n, kind: card.set.day, about: `${card.set.name}${card.rare ? `, ${card.rare}` : ""}. ${n > 1 ? `You have ${n} of it` : "It is"} loose in your pull box.`, card }] : []; });
  }, [pocket, lines, cards, made, copies, every, begun]);
  const sorted = useMemo(() => inOrder(things, order), [things, order]), mine = sorted.slice(0, SOME);
  // What was chosen stays so; once it is gone, what moved up into its place is.
  const pick = picks[pocket], found = mine.findIndex((l) => l.key === pick?.key), at = found >= 0 ? found : Math.max(0, Math.min(pick?.at ?? 0, mine.length - 1)), thing = mine[at] as Thing | undefined, line = thing?.line;
  /** What is there now stays a moment longer, over what comes: so nothing is gone from one picture to the next. */
  const linger = (parts: string[], to: number) => {
    const bag = ref.current;
    if (!bag || AT_ONCE.includes(look) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    bag.querySelectorAll(":scope > [data-ghost]").forEach((el) => el.remove());
    const at = bag.getBoundingClientRect();
    for (const part of parts) {
      const el = bag.querySelector<HTMLElement>(`:scope > .${part}`);
      if (!el || (part === styles.show && icon)) continue;
      const r = el.getBoundingClientRect(), ghost = el.cloneNode(true) as HTMLElement;
      ghost.querySelectorAll("[data-show], [data-line]").forEach((x) => { x.removeAttribute("data-show"); x.removeAttribute("data-line"); });
      ghost.removeAttribute("data-show"); ghost.dataset.ghost = ""; ghost.inert = true;
      Object.assign(ghost.style, { position: "absolute", gridArea: "auto", left: `${r.left - at.left - bag.clientLeft}px`, top: `${r.top - at.top - bag.clientTop}px`, width: `${r.width}px`, height: `${r.height}px`, margin: "0", boxSizing: "border-box", zIndex: "3", pointerEvents: "none" });
      bag.append(ghost);
      ghost.scrollTop = el.scrollTop;
      const far = part === styles.list && to && !STILL.includes(look) ? -18 * to : 0;
      const end = ghost.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateX(${far}px)` }], { duration: 170, easing: "ease-out", fill: "forwards" }), off = () => ghost.remove();
      end.finished.then(off, off);
    }
  };
  const choose = (n: number) => { if (n !== at) linger([styles.show], 0); onNews(); setPicks((p) => ({ ...p, [pocket]: { key: mine[n].key, at: n } })); };
  const turn = (to: number) => { const next = (to + POCKETS.length) % POCKETS.length; if (next === nr) return; linger([styles.list, styles.show, styles.text, styles.menu], to > nr ? 1 : -1); onNews(); setWay(to > nr ? 1 : -1); setPocket(POCKETS[next][0]); };
  // Only the list is scrolled: `scrollIntoView` would push the whole bag aside while the list still slides in.
  useEffect(() => {
    const box = list.current, row = box?.querySelector<HTMLElement>("[aria-current]")?.parentElement;
    if (!box || !row) return;
    const a = box.getBoundingClientRect(), b = row.getBoundingClientRect(), up = b.top - a.top - 8, down = b.bottom - a.bottom + 8;
    if (up < 0 || down > 0) box.scrollBy({ top: up < 0 ? up : down, behavior: "instant" });
  }, [list, thing?.key, order]);
  const keys = (e: React.KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key], side = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (side) { e.preventDefault(); turn(nr + side); }
    if (!step || !mine.length) return;
    e.preventDefault();
    const n = (at + step + mine.length) % mine.length;
    choose(n);
    list.current?.querySelectorAll<HTMLElement>("[data-line] > button")[n]?.focus();
  };
  const n = thing?.n ?? 0, many = n.toLocaleString("en-US"), all = line?.box ? 1 : Math.min(most, n), kind = KIND[look] ?? "words", [Before, After] = look.endsWith("W2") || look === "BW" ? [ChevronsLeft, ChevronsRight] : [ChevronLeft, ChevronRight], icon = WINDOW.includes(look), tiles = TILES.includes(look);
  const manyIn = (p: Pocket) => (p === "packs" ? lines.reduce((x, l) => x + l.packs.length, 0) : p === "binder" ? Object.keys(cards).length : p === "sets" ? begun.length : loose), empty = pocket === "box" && loose ? (every === "failed" ? "The cards can’t be loaded right now. Open the pull box to try again." : "One moment, the cards are being sorted.") : POCKETS[nr][2];
  const shown = () => ref.current!.querySelector<HTMLElement>("[data-show]")!, open = (x: number) => line && onOpen(line, x, shown());
  const picture = (of: Thing | undefined, alone: "big" | "icon" | "row") => !of ? null : of.line ? <PackPicture line={of.line} alone={alone} />
    : of.card ? <span className={styles.cards} data-alone={alone}><Small card={of.card} eager={alone !== "row"} sharp={alone === "big"} /></span>
    : <span className={styles.book} data-alone={alone} inert><span style={(of.page!.set ? grainStyle(of.page!.set.set.grain, of.page!.set.set.id) : madeOf(of.page!.binder!)) as CSSProperties}>{of.page!.set ? <TcgCover item={of.page!.set} /> : <BinderCover it={of.page!.binder!} />}</span></span>;
  const lift = (of: Inside) => onInside(of, ref.current?.querySelector<HTMLElement>("[data-show] article > div") ?? undefined);
  const look1 = () => onCard(mine.flatMap((t) => t.card ?? []), at, shown().querySelector("img") ?? shown());
  /** What is shown large can be pressed as well: a card comes up, a book opens, and one of the packs is opened. */
  const tap = (of: Thing, alone: "big" | "icon") => <button className={styles.tap} data-press="go" title={of.card ? `Look at ${of.name}` : `Open ${of.name}`} aria-label={of.card ? `Look at ${of.name}` : `Open ${of.name}`} onClick={() => (of.card ? look1() : of.page ? lift(of.page.open) : open(1))}>{picture(of, alone)}</button>;
  // eslint-disable-next-line @next/next/no-img-element
  const sign = (p: Pocket) => <img src={pocketPicture(look, p)} alt="" draggable={false} data-item="" />;
  // A deck's list there has a sign before each card: what kind it is.
  // eslint-disable-next-line @next/next/no-img-element
  const small = (of: Thing) => <span className={styles.small} data-alone="row"><img src={cardSign(of.card ? "card" : of.page ? (of.page.set ? "deck" : "cards") : of.line?.kit ? "two" : of.line?.box ? "deck" : "pack")} alt="" draggable={false} /></span>;
  return (
    <section ref={ref} className={styles.bag} data-bag-of={look} data-pocket={pocket} data-tiles={tiles || undefined} data-none={!thing || undefined} aria-label="What is in your bag" onKeyDown={keys}>
      <div data-swipe="arrows" className={styles.pockets} data-kind={kind}>
        <button className={styles.turn} data-press="swap" onClick={() => turn(nr - 1)} aria-label="Pocket before">{KEYS.includes(look) ? <kbd aria-hidden>L</kbd> : <Before size={22} strokeWidth={3} aria-hidden />}</button>
        {kind !== "name" && <div role="group" aria-label="Pockets">{POCKETS.map(([p, name], i) => <button key={p} data-press="swap" aria-pressed={p === pocket} title={kind === "icons" ? name : undefined} aria-label={kind === "icons" ? `${name}, ${manyIn(p)}` : undefined} onClick={() => turn(i)}>{kind === "icons" ? <>{sign(p)}{look === "TCGB" && <small>{few(manyIn(p))}</small>}</> : <>{look === "SITE" && sign(p)}{name}<small>{few(manyIn(p))}</small></>}</button>)}</div>}
        {look === "RS" && <i key={pocket} className={styles.ball} data-way={way} aria-hidden />}
        {kind !== "words" && <b className={styles.plate} aria-live="polite"><span key={pocket} data-way={way}>{look === "GS" ? "Pocket" : POCKETS[nr][1]}</span>{look !== "GS" && <small>{look === "PMD" ? `(${nr + 1}/${POCKETS.length})` : few(manyIn(pocket))}</small>}</b>}
        <button className={styles.turn} data-press="swap" onClick={() => turn(nr + 1)} aria-label="Next pocket">{KEYS.includes(look) ? <kbd aria-hidden>R</kbd> : <After size={22} strokeWidth={3} aria-hidden />}</button>
        {look === "RS" && <i className={styles.pips} aria-hidden>{POCKETS.map(([p]) => <i key={p} data-on={p === pocket || undefined} />)}</i>}
      </div>
      <div className={styles.show} data-show={icon ? undefined : ""}>
        {BAG_ART[look] && <BagDrawing look={look} pocket={pocket} thing={thing?.key} className={styles.drawn} onPick={(p) => turn(p ? POCKETS.findIndex(([x]) => x === p) : nr + 1)} />}
        {!icon && <div className={styles.art}>{thing && <div key={thing.key}>{tap(thing, "big")}</div>}</div>}
        {look === "GS" ? <p key={pocket} className={styles.name}><b>{POCKETS[nr][1]}</b></p> : thing && !icon && <p className={styles.name}><b>{thing.name}</b><span key={n}>× {many}</span></p>}
      </div>
      <ul ref={list} key={`${pocket} ${order}`} className={styles.list} data-way={way} aria-label={POCKETS[nr][1]}>
        {mine.map((l, i) => <li key={l.key} data-line={l.key} style={{ "--i": Math.min(i, 9), "--j": Math.max(0, Math.min(mine.length, 10) - 1 - i) } as CSSProperties}><button data-press="swap" aria-current={i === at || undefined} title={tiles ? l.name : undefined} onClick={() => choose(i)}>{look === "TCGB" ? small(l) : ROWS.includes(look) && picture(l, tiles ? "icon" : "row")}<span><strong>{l.name}</strong><small>{l.what}</small></span><b data-one={l.n === 1 || undefined} aria-label={`${l.n} of them`}><i>×</i><span key={l.n}>{l.n.toLocaleString("en-US")}</span></b></button></li>)}
        {/* Its bag had six places on the screen, whatever was in them. */}
        {look === "HGSS" && Array.from({ length: Math.max(0, 6 - mine.length) }, (_, i) => <li key={`none ${i}`} data-free aria-hidden />)}
        {sorted.length > SOME && <li><button data-press="go" onClick={() => onInside({ box: true })}><span>All {sorted.length.toLocaleString("en-US")} cards</span></button></li>}
        {OLD.includes(look) && <li><button data-press="back" onClick={onClose}><span>Close bag</span></button></li>}
      </ul>
      <div className={styles.text}>{icon && thing && <div className={styles.window} data-show><div key={thing.key}>{tap(thing, "icon")}</div></div>}{NAMED.includes(look) && thing && <p className={styles.name}><b>{thing.name}</b><span key={n}>×{many}</span></p>}<p role="status">{news ? <GameText text={news} /> : <span key={thing?.key ?? pocket}>{thing?.about ?? empty}</span>}</p></div>
      <div className={styles.menu}>
        {undo && pocket === "packs" && !line && <button data-press="go" data-main onClick={undo}>Undo</button>}
        {line && <><button data-press="go" data-main onClick={() => open(all)}>{line.box ? (n > 1 ? "Open one" : "Open") : all < n ? `Open ${all}` : all > 1 ? `Open all ${all}` : "Open"}</button>{all > 1 && <button data-press="go" onClick={() => open(1)}>Open 1</button>}{onToss && <button data-press="back" onClick={() => onToss(line)}>Toss</button>}</>}
        {thing?.page && <><button data-press="go" data-main onClick={() => lift(thing.page!.open)}>Open</button>{pocket === "sets" ? <button data-press="go" onClick={() => onInside({ sets: true })}>See all</button> : <button data-press="go" aria-label="New binder" title="New binder" onClick={() => onInside({ new: true })}>New</button>}</>}
        {pocket === "box" && loose > 0 && <button data-press="go" data-main onClick={() => onInside({ box: true })}>Open the box</button>}
        {thing?.card && <button data-press="go" onClick={look1}>Look at it</button>}
      </div>
    </section>
  );
}
