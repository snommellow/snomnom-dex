import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import styles from "./Book.module.css";
import { holo, type Held } from "./holo";
import { calm } from "./ready";
import { slowly } from "./sheen";

/** The light goes over a card once by itself: so long after now, for so long, and so bright. */
export interface Pass { after: number; ms: number; bright: number }
// Holds a card: it tips under the pointer and catches the light. It is one flat thing: what shines on it, and how, goes by its kind (holo.ts, lib/cardSheen.ts).
export default function Tilt({ className, wake, over, pass, finger, children }: { className?: string; /** A finger that is drawn over it tips it as well: where it neither scrolls nor turns to the next. */ finger?: boolean; /** Nobody has to hold it for that, and it doesn't tip. */ pass?: Pass; /** Lies on it and leans along, and may stick out: a sleeve, its marks. */ over?: ReactNode; /** Counts up when it becomes the top card of a pile. */ wake?: number; children: ReactNode }) {
  const [held, setHeld] = useState(false);
  const ref = useRef<HTMLDivElement>(null), lean = useRef({ x: .5, y: .5, on: 0, toX: .5, toY: .5, held: false, frame: 0, last: 0, pace: 0, pass: undefined as (Pass & { from: number }) | undefined }), pop = useRef<{ url: string; foil?: Held; slow: (now: number) => boolean } | null>(null);
  const drop = () => { pop.current?.foil?.done(); pop.current = null; };
  /** The light on it, as soon as that is there. */
  const rise = () => {
    const img = ref.current?.querySelector("img"), url = img?.currentSrc || img?.src;
    if (!img || !url || pop.current?.url === url) return;
    drop();
    const mine: NonNullable<typeof pop.current> = pop.current = { url, slow: slowly() };
    // What couldn't be loaded is tried again while it is held: else one bad moment would leave the card plain.
    const get = <T extends { done: () => void }>(ask: (img: HTMLImageElement) => Promise<T | undefined>, give: (it: T) => void, left = 3) => void ask(img).then((it) => { if (!it) return; if (pop.current !== mine) { it.done(); return; } give(it); follow(); }, () => { if (left) setTimeout(() => { if (pop.current === mine) get(ask, give, left - 1); }, 700); else if (pop.current === mine && !mine.foil) pop.current = null; });
    get(holo, (it) => { mine.foil = it; });
  };
  // It follows the pointer and never jumps to it: also when it comes up under one that is there already.
  const follow = () => {
    const l = lean.current;
    if (l.frame) return;
    l.last = performance.now();
    const step = (now: number) => {
      const past = Math.min(.05, Math.max(0, now - l.last) / 1000), by = 1 - Math.exp(-past / .085), level = l.held && !!ref.current?.closest("[data-level]"), goal = l.held && !level ? 1 : 0;
      l.last = now;
      l.x += (l.toX - l.x) * by; l.y += (l.toY - l.y) * by;
      // It gathers way and slows down again, taken up as well as let go: a spring that doesn't swing.
      const pull = l.held ? 17 : 12, off = l.on - goal, go = (l.pace + pull * off) * past, fade = Math.exp(-pull * past);
      l.on = goal + (off + go) * fade; l.pace = (l.pace - pull * go) * fade;
      const still = Math.abs(goal - l.on) < .002 && Math.abs(l.pace) < .02 && Math.abs(l.toX - l.x) + Math.abs(l.toY - l.y) < .002;
      if (still) { l.on = goal; l.pace = 0; }
      // What lies under it leans along.
      const under = ref.current?.closest<HTMLElement>("[data-tilts]");
      for (const [n, v] of [["--x", l.x], ["--y", l.y], ["--on", l.on]] as const) { ref.current?.style.setProperty(n, v.toFixed(4)); under?.style.setProperty(n, v.toFixed(4)); }
      if (pop.current?.slow(now)) pop.current.foil?.ease();
      // By itself the light goes from one side to the other. Held meanwhile, it goes over to where one holds it.
      let { x, y, on } = l;
      const own = l.pass, foil = pop.current?.foil;
      if (own && foil) {
        own.from ||= now;
        const p = Math.min(1, (now - own.from) / own.ms), way = p * p * (3 - 2 * p), by_ = 1 - l.on;
        x = l.x * l.on + (-.04 + 1.08 * way) * by_; y = l.y * l.on + (.3 + .4 * way) * by_; on = l.on + Math.sin(Math.PI * p) ** .7 * own.bright * by_;
        if (p === 1) l.pass = undefined;
      }
      foil?.draw(x, y, on);
      const rest = still && !level && !(l.pass && pop.current);
      if (rest && !goal) drop();
      l.frame = rest || !ref.current ? 0 : requestAnimationFrame(step);
    };
    l.frame = requestAnimationFrame(step);
  };
  const point = (e: PointerEvent) => { const l = lean.current, box = ref.current!.getBoundingClientRect(), on = (n: number) => (e.pointerType === "touch" ? Math.min(1, Math.max(0, n)) : n); l.toX = on((e.clientX - box.left) / box.width); l.toY = on((e.clientY - box.top) / box.height); if (!l.on) { l.x = l.y = .5; } follow(); };
  // The next card of a pile goes on from how the pile leans already.
  const join = useEffectEvent(() => {
    const pile = ref.current!.closest<HTMLElement>("[data-tilts]"), l = lean.current, at = (n: string) => Number(pile?.style.getPropertyValue(n) || 0);
    if (!at("--on")) return;
    Object.assign(l, { x: at("--x"), y: at("--y"), toX: at("--x"), toY: at("--y"), on: at("--on") });
    for (const n of ["--x", "--y", "--on"]) ref.current!.style.setProperty(n, String(at(n)));
    follow();
  });
  useLayoutEffect(() => { if (wake) join(); }, [wake]);
  const go = useEffectEvent((ms: number, bright: number) => { lean.current.pass = { after: 0, ms, bright, from: 0 }; rise(); follow(); });
  const after = pass?.after, long = pass?.ms ?? 0, bright = pass?.bright ?? 0;
  useEffect(() => {
    if (after === undefined || calm()) return;
    const l = lean.current, t = setTimeout(() => go(long, bright), after);
    return () => { clearTimeout(t); l.pass = undefined; };
  }, [after, long, bright]);
  useEffect(() => { const l = lean.current; return () => { cancelAnimationFrame(l.frame); l.frame = 0; pop.current?.foil?.done(); pop.current = null; }; }, []);

  return (
    <div
      ref={ref} className={`${styles.tilt} ${className ?? ""}`}
      data-held={held || undefined}
      onPointerEnter={(e) => { if (e.pointerType !== "touch") { lean.current.held = true; setHeld(true); rise(); point(e); } }}
      onPointerLeave={() => { lean.current.held = false; setHeld(false); follow(); }}
      onPointerMove={(e) => { if (e.pointerType === "touch" && !finger) return; if (!lean.current.held) { lean.current.held = true; setHeld(true); } if (lean.current.held) rise(); point(e); }}
    >
      <div>
        {children}
      </div>
      {over && <span className={styles.lying} data-over>{over}</span>}
    </div>
  );
}
