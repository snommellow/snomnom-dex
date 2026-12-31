"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type PointerEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { glide, now, type Leaf } from "./bookMoves";
import styles from "./BinderClient.module.css";

const wide = "(min-width: 761px)";
const twoSides = { subscribe: (l: () => void) => { const m = matchMedia(wide); m.addEventListener("change", l); return () => m.removeEventListener("change", l); }, get: () => matchMedia(wide).matches, first: () => true };
/** `grip` is how far down it was taken by hand: that corner leads. */
interface Turn { from: number; to: number; grip?: number }
interface Hand { id: number; x: number; y: number; from?: number; back: boolean; reach: number; p: number; speed: number; lastX: number; lastT: number }

/** A ring binder lying open on the page. Its pages turn as those of the Pokédex books do, by arrow, by key or by hand. */
export default function LeafBook({ full, page, near, label, still, className, children }: {
  // How many pages have something on them.
  full: number;
  // Draws one. `left` when it lies on the left of the rings; `live` unless it is only a copy that turns.
  page: (n: number, left: boolean, live: boolean) => ReactNode;
  // Something of the pages next to these, so that it is there when one is turned.
  near?: (n: number) => ReactNode;
  // What stands between the arrows. Without it there are none.
  label?: ReactNode;
  // Leaves the keys to something else.
  still?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const two = useSyncExternalStore(twoSides.subscribe, twoSides.get, twoSides.first), step = two ? 2 : 1;
  const [at, setAt] = useState(0), [turn, setTurn] = useState<Turn | null>(null), hand = useRef<Hand | null>(null), swiped = useRef(false), leafRef = useRef<HTMLDivElement>(null), inHand = useRef<Leaf | null>(null);
  const last = Math.max(0, two ? full - 1 - ((full - 1) % 2) : full - 1), here = Math.min(at - (at % step), last), on = turn && turn.to > turn.from;
  const go = (to: number, grip?: number) => {
    if (turn || to === here || to < 0 || to > last) return;
    playBook(grip === undefined ? "leaf" : "lift");
    setAt(to);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setTurn({ from: here, to, grip });
  };
  // The leaf bends as it goes over and throws its shade, as in the books of the Pokédex. Going back is the same the other way round.
  useLayoutEffect(() => {
    const leaf = leafRef.current;
    if (!turn || !leaf) return;
    const byHand = turn.grip !== undefined, timing = { duration: two ? 760 : 520, easing: byHand ? "linear" : "cubic-bezier(.42, .02, .3, 1)", fill: "both", direction: turn.to < turn.from ? "reverse" : "normal" } as const;
    const over = leaf.animate([{ transform: "rotateY(0deg) skewY(0deg)" }, { transform: `rotateY(-90deg) skewY(${byHand ? (.5 - turn.grip!) * 7 : -3}deg)` }, { transform: "rotateY(-180deg) skewY(0deg)" }], timing);
    const all = [over, ...[...leaf.parentElement!.querySelectorAll("[data-shade]")].map((el) => el.animate([{ opacity: 0 }, { opacity: .55 }, { opacity: 0 }], timing))];
    const done = () => { inHand.current = null; setTurn(null); };
    over.finished.then(done, () => {});
    if (byHand) {
      all.forEach((a) => a.pause());
      // Never quite to the end, where it would let go by itself.
      inHand.current = { at: (p) => all.forEach((a) => { a.currentTime = Math.min(.999, Math.max(.001, p)) * timing.duration; }), done };
    }
    return () => { inHand.current?.stop?.(); inHand.current = null; all.forEach((a) => a.cancel()); };
  }, [turn, two]);
  const drag = (e: PointerEvent<HTMLElement>) => {
    const h = hand.current;
    if (!h || e.pointerId !== h.id) return;
    // The button was let go outside the window.
    if (e.pointerType === "mouse" && !e.buttons) return letGo(e);
    const dx = e.clientX - h.x, dy = e.clientY - h.y;
    if (h.from === undefined) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { hand.current = null; return; }
      if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy)) return;
      const box = e.currentTarget.getBoundingClientRect(), half = box.width / 2, hinge = two ? box.left + half : box.left, held = dx > 0 ? hinge - h.x : h.x - hinge;
      // How far from the rings it is held, so that the page stays under the hand all the way over.
      Object.assign(h, { from: here, back: dx > 0, reach: two ? Math.min(half, Math.max(half * .5, held)) : box.width * .42, x: h.x + Math.sign(dx) * 8 });
      swiped.current = true;
      e.currentTarget.setPointerCapture(h.id);
      flushSync(() => go(here + (dx > 0 ? -step : step), Math.min(1, Math.max(0, (h.y - box.top) / box.height))));
      // There is no further page, or it has simply changed.
      if (!inHand.current) { hand.current = null; return; }
    }
    const t = now();
    h.p = Math.acos(Math.max(-1, 1 - Math.max(0, h.back ? e.clientX - h.x : h.x - e.clientX) / h.reach)) / Math.PI;
    if (t > h.lastT) h.speed = h.speed * .6 + .4 * ((e.clientX - h.lastX) * (h.back ? 1 : -1)) / (t - h.lastT);
    Object.assign(h, { lastX: e.clientX, lastT: t });
    inHand.current?.at(h.p);
  };
  const letGo = (e: PointerEvent<HTMLElement>) => {
    const h = hand.current, leaf = inHand.current;
    if (!h || e.pointerId !== h.id) return;
    hand.current = null;
    // Only the click that comes with letting go is swallowed.
    setTimeout(() => { swiped.current = false; }, 0);
    if (h.from === undefined || !leaf) return;
    // A flick is enough; held still, it falls to the nearer side.
    const speed = now() - h.lastT > 90 ? 0 : h.speed, over = e.type !== "pointercancel" && (speed > .35 || (h.p > .5 && speed > -.35));
    playBook("land");
    leaf.stop = glide(h.p, over ? 1 : 0, leaf.at, over ? leaf.done : () => { inHand.current = null; setAt(h.from!); setTurn(null); });
  };
  const keys = useRef(go);
  useEffect(() => { keys.current = go; });
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (still || document.querySelector("dialog[open]") || (e.target as HTMLElement).matches("input, select")) return;
      if (e.key === "ArrowRight") keys.current(here + step);
      if (e.key === "ArrowLeft") keys.current(here - step);
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, [here, step, still]);
  const draw = (n: number, live = true) => page(n, two && n % 2 === 0, live);
  const shade = <i className={styles.shade} data-shade />;
  // On its front what lies on the right, on its back what comes to lie on the left.
  const leaf = turn && (
    <div key={`${turn.from} ${turn.to}`} ref={leafRef} className={styles.leaf} aria-hidden inert>
      <div>{draw((on ? turn.from : turn.to) + (two ? 1 : 0), false)}{shade}</div>
      {two && <div>{draw(on ? turn.to : turn.from, false)}{shade}</div>}
    </div>
  );
  return (
    <>
      <div
        className={`${styles.binder} ${className ?? ""}`}
        onPointerDown={(e) => { swiped.current = false; if (!hand.current && !turn && e.button === 0 && e.isPrimary) hand.current = { id: e.pointerId, x: e.clientX, y: e.clientY, back: false, reach: 0, p: 0, speed: 0, lastX: e.clientX, lastT: now() }; }}
        onPointerMove={drag} onPointerUp={letGo} onPointerCancel={letGo}
        onClickCapture={(e) => { if (swiped.current) { e.stopPropagation(); e.preventDefault(); swiped.current = false; } }}
        onDragStart={(e) => e.preventDefault()}
      >
        <div className={styles.pages}>
          <div className={styles.side}>{draw(turn && (two ? on : !on) ? turn.from : here)}{turn && two && on && shade}</div>
          {two && <div className={styles.side}>{draw((turn && !on ? turn.from : here) + 1)}{turn && !on && shade}</div>}
          {leaf}
          <span className={styles.rings} aria-hidden><i /><i /><i /></span>
          {near && <div hidden>{[here - step, here - 1, here + step, here + 2 * step - 1].filter((n, i, all) => n >= 0 && n < full && all.indexOf(n) === i).map((n) => <div key={n}>{near(n)}</div>)}</div>}
          {children}
        </div>
      </div>
      {label && (
        <nav className={styles.foot} aria-label="Pages">
          <button onClick={() => go(here - step)} disabled={here <= 0} aria-label="Previous page"><ChevronLeft size={26} strokeWidth={3} aria-hidden /></button>
          <p>{label}{last > 0 && <span>Page {Math.floor(here / step) + 1} of {Math.floor(last / step) + 1}</span>}</p>
          <button onClick={() => go(here + step)} disabled={here >= last} aria-label="Next page"><ChevronRight size={26} strokeWidth={3} aria-hidden /></button>
        </nav>
      )}
    </>
  );
}
