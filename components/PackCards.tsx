"use client";

import { Info, LayoutGrid, Maximize2, Minimize2 } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { autoBinder, goesIn } from "@/lib/autoBinder";
import { playBook } from "@/lib/bookSounds";
import { TOUCH } from "@/lib/cardSounds";
import { binder } from "@/lib/binder";
import { cardKey } from "@/lib/fullArtCards";
import { isHit, tierOf, turnsOver } from "@/lib/openPack";
import type { ShownCard } from "@/lib/tcgSets";
import type { Thrown } from "./CardFloor";
import { BACK } from "./flyCard";
import { LANDS } from "./lend";
import { Plastic } from "./CardSleeve";
import CardBlock from "./CardBlock";
import Prize from "./Prize";
import { SleeveIcon, useBinder } from "./Owned";
import { ownedOf, Small } from "./TcgParts";
import { litOf } from "./holo";
import Tilt, { TIP, type Pass, type Tip } from "./Tilt";
import styles from "./TcgPack.module.css";

export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** A finger that stays so long neither taps nor throws. */
const STAYS = 240;
/** So soon after a tap a second one makes it a double one, and the card goes into a sleeve. Meanwhile it is on its way off already, so nobody waits for anything. */
const TWICE = 210;
/** How hard one throws without a swipe. */
const flick = () => .8 + Math.random();
/** The sharp one, with the small one until it is there. */
const Large = ({ card }: { card: ShownCard }) => <span className={styles.large} style={{ backgroundImage: `url("${card.thumb || BACK}")` }}><Small card={card} sharp eager /></span>;
// eslint-disable-next-line @next/next/no-img-element
const Back = () => <img src={BACK} alt="" draggable={false} decoding="sync" />;

/** The first one of a pack still comes up with the whole pile, and what is said of it is only seen then. */
const COMES = 380;
/** One that goes over by itself is heard as it is seen from the side: that is so long after it starts, by how it turns (`reveal` and `.turning` in the styles). */
const turnAt = (tier: number) => (still() ? 0 : [200, 200, 330, 460][tier] - TOUCH.cardTurn * 1000);

/** Those that are open at once stir as they come: the more there is to a card, the more they do. Since Scarlet & Violet every rare one has foil. */
const plainKind = ({ rare = "", set }: ShownCard) => (/uncommon/i.test(rare) ? "uncommon" : /common/i.test(rare) ? "common" : /^rare$/i.test(rare) ? (set.day >= "2023-03" ? "foil" : "rare") : "promo");

/** One that lies open stirs as it comes, and the whole pile with it: were it to turn by itself, the one below would stick out from under it. */
const LEAN = { frames: [{}, { rotate: "y -9deg", offset: .4 }, { rotate: "y 4deg", offset: .75 }, {}], ms: 620, ease: "ease-in-out" }, NOD = { frames: [{}, { rotate: "x -9deg", offset: .45 }, {}], ms: 700, ease: "ease-in-out" };
const RISE = { frames: [{}, { translate: "0 -2.5%", scale: "1.035", rotate: "y -15deg", offset: .3 }, { translate: "0 -1%", scale: "1.02", rotate: "y 11deg", offset: .65 }, {}], ms: 950, ease: "cubic-bezier(.35, 0, .25, 1)" };
const MOVES: Record<string, typeof LEAN | undefined> = { uncommon: LEAN, promo: NOD, rare: RISE, foil: RISE };

/** The light that goes over a card as it comes up is the one it has in the hand: foil round whoever is on it, and their own gloss on them. There are few of these at once, so where many lie open it goes from one to the next (`nth`). */
const LIT: Record<string, Omit<Pass, "after">> = { common: { ms: 900, bright: 1.8 }, uncommon: { ms: 1000, bright: 1.8 }, rare: { ms: 1300, bright: 1.25 }, foil: { ms: 1300, bright: 1.25 }, promo: { ms: 1200, bright: 1.25 } }, GOOD = { ms: 1700, bright: 1.25 };
const passOf = (tier: number, plain: string | undefined, landed: boolean, nth = 0): Pass => (plain ? { ...LIT[plain], after: 120 + nth * 320 } : { ...GOOD, after: landed ? LANDS + 80 : [380, 380, 560, 860][tier] ?? 860 });

/** A card that can lie either way up. What a good one gives off comes from under it, and tilts with it. */
function Turning({ card, up, waits, wake, again, landed, nth }: { /** Where it lies among those that are open at once. */ nth?: number; card: ShownCard; up: boolean; /** It was shown large, and came down here face up. */ landed?: boolean; /** One has seen it before: it makes no show of itself any more. */ again?: boolean; /** Still under another one: nothing shines yet. */ waits?: boolean; /** Where in the pile it is now that it is on top. */ wake?: number }) {
  const tier = tierOf(card.rare), plain = tier || turnsOver(card) ? undefined : plainKind(card);
  return (
    <span data-plain={plain} className={styles.turning} data-tier={tier} data-up={up || undefined} data-again={again || undefined} data-landed={landed || undefined}>
      {tier > 0 && !waits && <i className={styles.shine} data-glow="" />}
      <span>
        <span><Tilt wake={wake} pass={up && !waits && !again ? passOf(tier, plain, !!landed, nth) : undefined}><Large card={card} /></Tilt></span>
        <span data-back=""><Back /></span>
      </span>
    </span>
  );
}

/** The cards of one pack in the hand: the top one is thrown aside, a good one lies face down until it is turned. */
/** Shows the film of a card, if it has one, out of the place where it lies, which is empty meanwhile. `turn` is done when it is over, or at once without one; with `lands` the card comes down on its place face up, and doesn't turn there once more. */
export type ShowFilm = (card: ShownCard, place: () => HTMLElement | null | undefined, turn: (lands?: boolean) => void) => void;

/** Which of a pack's cards one wants in a sleeve, or not; undefined as long as one hasn't said. */
export interface Choice { of: (i: number) => boolean | undefined; set: (i: number, on: boolean) => void; id: (i: number) => string }
/** A good one gets its sleeve by itself, unless one took it out. */
const wants = (c: ShownCard, chosen: boolean | undefined, owned: boolean) => chosen ?? (tierOf(c.rare) > 0 && !owned && goesIn(autoBinder.get(), c.rare));

export function PackPile({ bare, onBare, choice, isNew, cards, onFilm, onScene, onDone, onLay, onThrow, onKeep, onBack, onInfo, onLook, children }: { /** Only the cards, without the keys. */ bare: boolean; onBare: () => void; choice: Choice; /** It never came before. */ isNew: (i: number) => boolean; cards: ShownCard[]; /** So many come up from the floor again, and these from the pile of sleeves. */ onBack: (many: number, sleeved: number[]) => void; /** All there is to know about it. */ onInfo: (card: ShownCard, from: HTMLElement) => void; /** Onto the floor. */ onThrow: (all: Thrown[]) => void; /** Into a sleeve. */ onKeep: (all: Thrown[]) => void; /** At the floor, or up again. */ onLook: (down: boolean) => void; onFilm: ShowFilm; /** After another pack: its cards slide in. */ next?: boolean; /** What the room looks like now. */ onScene: (card: ShownCard, up: boolean) => void; onDone: () => void; /** Lays them all out instead; so many were seen already, and so many of them lie on the floor. */ onLay: (seen: number, thrown: number) => void; children?: ReactNode }) {
  const pile = useRef<HTMLDivElement>(null), grip = useRef<{ x: number; y: number; t: number; moved: boolean; /** Held at its top, 1, or at its foot, -1: it swings from there. */ hold: number } | null>(null);
  // `turned` are those that were turned over, `far` is how far one has been: up to there one can go back and forth.
  const [at, setAt] = useState(0), [turned, setTurned] = useState<ReadonlySet<number>>(new Set()), [landed, setLanded] = useState<ReadonlySet<number>>(new Set()), [far, setFar] = useState(0), top = cards[at], tier = tierOf(top.rare), over = useRef(false), waiting = useRef(false);
  const faceUp = (i: number) => !turnsOver(cards[i]) || turned.has(i), up = faceUp(at), mine = useBinder(), inBinder = !!mine[cardKey(top.url)], sleeved = choice.of(at) === true;
  /** Where each went that is not in the hand any more, and to which side. */
  const went = useRef(new Map<number, { to: "floor" | "sleeve" | "gone"; side: number }>());
  const onFloor = () => [...went.current].filter(([i, w]) => floored(i, w.to)).length;
  /** One taken out of its sleeve later on lies there too. */
  const floored = (i: number, to: "floor" | "sleeve" | "gone") => to === "floor" || (to === "sleeve" && choice.of(i) === false);
  // The keys go on working with the next pack.
  useEffect(() => { pile.current!.focus({ preventScroll: true }); }, []);
  const block = useRef<HTMLSpanElement>(null), move = tier || turnsOver(top) || at < far ? undefined : MOVES[plainKind(top)];
  useLayoutEffect(() => {
    if (!move || still()) return;
    // Each part of the way at its own pace, as in a style sheet.
    const going = block.current!.animate(move.frames.map((f) => ({ rotate: "y 0deg", translate: "0 0", scale: "1", ...f, easing: move.ease })), move.ms);
    return () => going.cancel();
  }, [at, move]);
  // The light of the next one is there before it comes up.
  const next = cards[at + 1], soon = next && (next.url || next.thumb);
  useEffect(() => { if (soon) litOf(soon).catch(() => {}); }, [soon]);
  const topCard = () => pile.current!.querySelector<HTMLElement>("[data-top]")!;

  /** A finger that stays on the pile tips it, as the mouse does by being over it. */
  const tips = useRef<{ timer?: ReturnType<typeof setTimeout>; on: boolean }>({ on: false });
  const tip = (at: Tip | null) => pile.current?.querySelector("[data-top] [data-tilt]")?.dispatchEvent(new CustomEvent(TIP, { detail: at }));
  const letGo = () => { const t = tips.current, was = t.on; clearTimeout(t.timer); t.on = false; if (was) tip(null); return was; };
  useEffect(() => { const t = tips.current; return () => clearTimeout(t.timer); }, []);

  const taps = useRef<{ timer?: ReturnType<typeof setTimeout>; off?: Animation; /** The finger that is down is the second one. */ second: boolean; /** When it was turned over. */ turned: number }>({ second: false, turned: 0 });
  useEffect(() => { const t = taps.current; return () => clearTimeout(t.timer); }, []);
  /** It was no single tap: it comes back from where it was going. */
  const unTap = () => { const t = taps.current, was = t.timer !== undefined; clearTimeout(t.timer); t.timer = undefined; const a = t.off; t.off = undefined; if (a) { a.updatePlaybackRate(-2); a.play(); a.finished.then(() => a.cancel(), () => {}); } return was; };
  const tap = (x: number, y: number) => {
    const t = taps.current, card = topCard(), side = x < 0 ? -1 : 1, w = card.offsetWidth, to = `translate(${side * w * .13}px, ${y * w * .05}px) rotate(${side * 3}deg)`;
    if (!still()) t.off = card.animate([{ transform: "none" }, { transform: to }], { duration: TWICE, easing: "cubic-bezier(.5, 0, .9, .7)", fill: "forwards" });
    t.timer = setTimeout(() => { if (t.off) card.style.transform = to; t.off?.cancel(); t.off = undefined; t.timer = undefined; step(x || 1, y * .7); }, TWICE);
  };

  /** Off to one side, or into a sleeve, and on to the next one or to another further on. */
  const toss = (dx: number, dy: number, speed = flick(), keep: boolean = wants(top, choice.of(at), inBinder), to = at + 1) => {
    if (over.current) return;
    letGo(); clearTimeout(taps.current.timer); taps.current.timer = undefined;
    const card = topCard(), { offsetWidth, offsetHeight } = pile.current!, { left, top: high } = pile.current!.getBoundingClientRect(), box = new DOMRect(left, high, offsetWidth, offsetHeight), side = dx < 0 ? -1 : 1;
    // One worth keeping gets a sleeve, all others on the floor. One that is in there already just makes way.
    const stays = !keep && tier > 0 && inBinder;
    if (keep) choice.set(at, true);
    (keep ? onKeep : onThrow)([{ card: top, id: choice.id(at), el: card, box, dx, dy, speed, gone: stays }, ...(keep ? [] : passed(at + 1, to, side))]);
    if (keep && to > at + 1) onThrow(passed(at + 1, to, side));
    went.current.set(at, { to: keep ? "sleeve" : stays ? "gone" : "floor", side });
    card.style.transform = "";
    delete pile.current!.dataset.drag;
    if (!keep) playBook("cardToss");
    if (!cards[to]) {
      // The last one is seen flying off before the pack makes way.
      over.current = true;
      card.style.visibility = "hidden";
      setTimeout(onDone, still() ? 0 : keep ? 900 : 260);
      return;
    }
    setAt(to);
    setFar((f) => Math.max(f, to));
    onScene(cards[to], faceUp(to));
  };
  /** Those that are passed over on the way to one further on: they go down as well. */
  const passed = (from: number, to: number, side: number): Thrown[] => Array.from({ length: Math.max(0, to - from) }, (_, i) => {
    const c = cards[from + i], sleeve = choice.of(from + i) === true, gone = sleeve || (tierOf(c.rare) > 0 && !!mine[cardKey(c.url)]);
    went.current.set(from + i, { to: sleeve ? "sleeve" : gone ? "gone" : "floor", side });
    // It goes back on the pile it came from.
    if (sleeve) onKeep([{ card: c, id: choice.id(from + i), box: new DOMRect(), dx: 0, dy: 0, speed: 0 }]);
    return { card: c, id: choice.id(from + i), box: new DOMRect(), dx: side, dy: 0, speed: flick(), gone };
  });
  /** To any card: back to one seen before, or on, but never past one that is still to be turned over. */
  const jump = (to: number) => {
    if (over.current || waiting.current || to === at || !cards[to]) return;
    letGo(); unTap();
    pile.current!.focus({ preventScroll: true });
    if (to > at) {
      if (!up) return step();
      let stop = at + 1;
      while (stop < to && faceUp(stop) && !(tierOf(cards[stop].rare) > 0 && stop > far)) stop++;
      return toss(1, -.18, undefined, undefined, stop);
    }
    const back = [...went.current].filter(([i]) => i >= to), from = went.current.get(to), side = from?.side ?? 1, kept = back.filter(([i, w]) => w.to === "sleeve" && !floored(i, w.to)).map(([i]) => i);
    // Out of a sleeve it comes from that pile, else from where it was thrown.
    const lay = kept.includes(to) ? document.querySelector("[data-sleeves]")?.getBoundingClientRect() : undefined, here = pile.current!.getBoundingClientRect();
    onBack(back.filter(([i, w]) => floored(i, w.to)).length, kept);
    back.forEach(([i]) => went.current.delete(i));
    playBook("cardUp");
    flushSync(() => setAt(to));
    onScene(cards[to], faceUp(to));
    // It comes back from where it went.
    if (!still()) topCard().animate([{ transform: lay?.width ? `translate(${lay.left + lay.width / 2 - here.left - here.width / 2}px, ${lay.top + lay.height / 2 - here.top - here.height / 2}px) scale(${lay.width / here.width})` : `translate(${side * 78}vw, -6vh) rotate(${side * 16}deg)` }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.15, .7, .25, 1)" });
  };
  const step = (dx = at % 2 ? -1 : 1, dy = -0.18) => {
    if (over.current) return;
    if (up) return toss(dx, dy);
    if (waiting.current) return;
    waiting.current = true;
    letGo();
    onFilm(top, () => pile.current, (lands) => {
      waiting.current = false;
      if (!pile.current) return;
      if (lands) setLanded((l) => new Set([...l, at]));
      setTurned((t) => new Set([...t, at]));
      taps.current.turned = performance.now();
      onScene(top, true);
      if (!lands) playBook("cardTurn", turnAt(tier));
      playBook(`reveal${Math.max(1, tier)}` as "reveal1", lands ? LANDS : tier > 1 ? 470 : 300);
    });
  };
  const back = () => { const card = topCard(), was = card.style.transform; delete pile.current!.dataset.drag; if (was) { card.animate([{ transform: was }, { transform: "none" }], { duration: 240, easing: "cubic-bezier(.2, .9, .3, 1.3)" }); card.style.transform = ""; playBook("cardLand"); } };
  const dragging = {
    onPointerDown: (e: PointerEvent) => {
      if (!e.isPrimary) return;
      taps.current.second = unTap();
      if (e.pointerType !== "mouse" && !over.current && !waiting.current) {
        const t = tips.current, at = { clientX: e.clientX, clientY: e.clientY };
        clearTimeout(t.timer);
        t.timer = setTimeout(() => { t.on = true; grip.current = null; navigator.vibrate?.(8); tip(at); }, STAYS);
      }
      const box = pile.current!.getBoundingClientRect(); grip.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, moved: false, hold: Math.max(-1, Math.min(1, 1 - (2 * (e.clientY - box.top)) / box.height)) };
    },
    onPointerMove: (e: PointerEvent) => {
      const g = grip.current;
      if (tips.current.on) {
        // Not further than the mouse could go.
        const box = e.currentTarget.getBoundingClientRect(), within = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
        tip({ clientX: within(e.clientX, box.left, box.right), clientY: within(e.clientY, box.top, box.bottom) });
        return;
      }
      if (!g) return;
      if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 7) clearTimeout(tips.current.timer);
      if (!up) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (!g.moved && Math.hypot(dx, dy) > 7) { g.moved = true; pile.current!.dataset.drag = ""; e.currentTarget.setPointerCapture(e.pointerId); }
      if (g.moved) topCard().style.transform = `translate(${dx}px, ${dy}px) rotate(${Math.max(-16, Math.min(16, dx * 0.05 * g.hold))}deg)`;
    },
    onPointerUp: (e: PointerEvent) => {
      // Held, it is not sent off.
      if (letGo()) return;
      const g = grip.current, dx = g ? e.clientX - g.x : 0, dy = g ? e.clientY - g.y : 0, far = Math.hypot(dx, dy);
      grip.current = null;
      if (!g) return;
      if (!g.moved) {
        // A tap sends it off to the side one points at.
        const { left, top: high, width, height } = pile.current!.getBoundingClientRect(), x = (e.clientX - left) / width - 0.5, y = (e.clientY - high) / height - 0.5;
        if (!up) return step(x || 1, y * 0.7);
        // The second tap on one that was just turned over doesn't send it away.
        if (e.timeStamp - taps.current.turned < 320) return;
        if (taps.current.second) { taps.current.second = false; return toss(0, 0, 0, inBinder && !sleeved ? undefined : true); }
        return tap(x, y);
      }
      // Drawn down, one looks at the pile, if there is one. The card stays in the hand.
      if (e.pointerType === "touch" && dy > 46 && dy > Math.abs(dx) * 1.5) { back(); onLook(true); return; }
      if (far > 95 || (far > 30 && far / Math.max(1, e.timeStamp - g.t) > 0.5)) return toss(dx, dy, far / Math.max(1, e.timeStamp - g.t));
      back();
    },
    onPointerCancel: () => { if (letGo()) return; grip.current = null; back(); },
    // A phone would offer to save the picture.
    onContextMenu: (e: React.MouseEvent) => { if (grip.current || tips.current.on) e.preventDefault(); },
  };
  const keeps = sleeved ? "In a sleeve: take it out" : inBinder ? "In my binder: take it out" : "Put in a sleeve";
  return (
    <>
      <div
        ref={pile} data-pile data-tilts className={styles.pile} role="button" tabIndex={0} aria-label={up ? `${top.name}. Next card` : "Turn this card"} {...dragging} onDragStart={(e) => e.preventDefault()}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); step(); } if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!bare) onLook(e.key === "ArrowDown"); } if (e.key === "Escape" && bare) onBare(); }}
      >
        <span ref={block} className={styles.held}>
          <CardBlock many={cards.length - at - 1} />
          {/* The next one lies there already, and is seen once the top one is dragged off it. It is the same picture that then is the top one: nothing is loaded or drawn anew. */}
          {cards.slice(at, at + 2).map((c, i) => <span key={at + i} data-top={i ? undefined : ""} className={i ? styles.under : styles.top} data-first={(!i && !at) || undefined}><Turning card={c} up={faceUp(at + i)} again={at + i < far} landed={landed.has(at + i)} waits={i > 0} wake={i ? undefined : at} />{choice.of(at + i) && <Plastic />}</span>).reverse()}
        </span>
      </div>
      <div className={styles.name} data-says aria-live="polite">{up ? <span key={at}><Prize card={top} after={at < far ? 0 : landed.has(at) ? LANDS + 90 : tier > 1 ? 620 : tier ? 420 : !at && !still() ? COMES : 0} quiet={at < far} fresh={isNew(at)} /></span> : <span key={`${at} down`} className={styles.hint}>Turn it over</span>}</div>
      <div className={styles.walk} data-walk>
        <ol className={styles.steps} aria-label={`Card ${at + 1} of ${cards.length}`}>{cards.map((c, i) => { const known = i <= far && faceUp(i); return <li key={i} data-now={i === at || undefined} data-tier={known ? tierOf(c.rare) || undefined : undefined} data-done={i < far || undefined}><button onClick={() => jump(i)} aria-current={i === at || undefined} aria-label={known ? c.name : `Card ${i + 1}`}><i key={known ? "face" : "back"} data-face={known || undefined} style={{ backgroundImage: `${known && c.thumb ? `url("${c.thumb}"), ` : ""}url("${BACK}")` }} /></button></li>; })}</ol>
      </div>
      <div className={styles.skips} data-skips><button className={`${styles.skip} ${styles.fast}`} disabled={!up} onClick={() => { unTap(); onInfo(sleeved ? { ...top, sleeved } : top, topCard()); }} aria-label="Card info" title="Card info"><Info size={25} strokeWidth={2.6} aria-hidden /></button><button className={`${styles.skip} ${styles.fast}`} onClick={() => { if (!over.current) onLay(Math.max(far, at) + (faceUp(Math.max(far, at)) ? 1 : 0), onFloor()); }} aria-label="Show all cards" title="Show all cards"><LayoutGrid size={23} strokeWidth={2.6} aria-hidden /></button><button className={`${styles.skip} ${styles.fast} ${styles.keep}`} disabled={!up} data-kept={sleeved || inBinder || undefined} aria-pressed={sleeved || inBinder} onClick={() => { if (sleeved) { choice.set(at, false); playBook("unpocket"); } else if (inBinder) { binder.toggle(ownedOf(top)); playBook("unpocket"); } else toss(0, 0, 0, true); }} aria-label={keeps} title={keeps}><SleeveIcon size={27} /></button>{children}<button className={`${styles.skip} ${styles.only}`} data-only aria-pressed={bare} onClick={onBare} aria-label={bare ? "Show the buttons" : "Only the cards"} title={bare ? "Show the buttons" : "Only the cards"}>{bare ? <Minimize2 size={21} strokeWidth={2.6} aria-hidden /> : <Maximize2 size={21} strokeWidth={2.6} aria-hidden />}</button></div>
    </>
  );
}

/** A whole pack laid out on the table at once. The good ones lie face down, but for those that were seen in the hand. */
export function PackSpread({ choice, isNew, cards, seen, last, onFilm, onScene, onThrow, onKeep, onNext }: { choice: Choice; isNew: (i: number) => boolean; cards: ShownCard[]; /** Onto the floor. */ onThrow: (all: Thrown[]) => void; /** Into a sleeve. */ onKeep: (all: Thrown[]) => void; onFilm: ShowFilm; seen: number; last: boolean; onScene: (card: ShownCard, up: boolean) => void; onNext: () => void }) {
  const [turned, setTurned] = useState<Set<number>>(() => new Set(cards.flatMap((c, i) => (turnsOver(c) && i >= seen ? [] : [i])))), left = cards.flatMap((_, i) => (turned.has(i) ? [] : [i])), mine = useBinder();
  const table = useRef<HTMLOListElement>(null);
  const waiting = useRef(false), [landed, setLanded] = useState<ReadonlySet<number>>(new Set());
  const turn = (i: number) => {
    if (waiting.current) return;
    waiting.current = true;
    onFilm(cards[i], () => table.current?.children[i]?.querySelector("button"), (lands) => {
      waiting.current = false;
      if (!table.current) return;
      const tier = tierOf(cards[i].rare);
      if (lands) setLanded((l) => new Set([...l, i])); else playBook("cardTurn", turnAt(tier));
      playBook(`reveal${Math.max(1, tier)}` as "reveal1", lands ? LANDS : tier > 1 ? 470 : 300);
      setTurned((t) => new Set([...t, i]));
      onScene(cards[i], true);
    });
  };
  const main = () => {
    // The best comes last.
    if (left.length) return turn(left[0]);
    if (still()) return onNext();
    playBook("cardToss");
    const lying = [...table.current!.children] as HTMLElement[], wide = innerWidth / 2;
    const all: Thrown[] = lying.map((li, i) => { const el = li.querySelector("button")!, box = el.getBoundingClientRect(); return { card: cards[i], id: choice.id(i), el, box, dx: (box.left + box.width / 2 - wide) / wide + (Math.random() - .5) * .6, dy: .3 - Math.random() * .7, speed: .6 + Math.random() * 1.4, wait: i * 22 }; }), good = all.filter((t, i) => wants(t.card, choice.of(i), !!mine[cardKey(t.card.url)]));
    all.forEach((t, i) => { if (good.includes(t)) choice.set(i, true); });
    onThrow(all.filter((t) => !good.includes(t)));
    if (good.length) onKeep(good.map((t, i) => ({ ...t, wait: i * 170 })));
    lying.forEach((li) => { li.style.visibility = "hidden"; });
    setTimeout(onNext, 380 + cards.length * 10 + (good.length ? 420 + good.length * 170 : 0));
  };
  return (
    <>
      <ol ref={table} className={styles.table} style={{ "--n": cards.length } as CSSProperties}>
        {cards.map((c, i) => {
          const up = turned.has(i);
          return (
            <li key={i} style={{ "--i": i, "--lean": ((i * 53) % 7) - 3 } as CSSProperties}>
              <button onClick={() => (up ? main() : turn(i))} aria-label={up ? c.name : "Turn this card"} title={up ? c.name : undefined}><Turning card={c} up={up} landed={landed.has(i)} nth={i} />{choice.of(i) && <Plastic />}</button>
              {up && isNew(i) && <b className={styles.fresh}>New</b>}
              {up && <Prize card={c} after={landed.has(i) ? LANDS + 90 : isHit(c.rare) ? (tierOf(c.rare) > 1 ? 620 : 420) : 500 + i * 60} quiet={!isHit(c.rare)} among />}
            </li>
          );
        })}
      </ol>
      <button className={styles.main} data-wait={left.length > 0 || undefined} onClick={main} autoFocus>{left.length ? (left.length > 1 ? `Turn it over, ${left.length} left` : "Turn it over") : last ? "See them all" : "Next pack"}</button>
    </>
  );
}
