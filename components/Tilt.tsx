import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import styles from "./Book.module.css";
import { holo, type Held } from "./holo";
import { calm } from "./ready";
import { slowly } from "./sheen";
import { sway } from "./phoneTilt";

/** A finger held on the pile tips it as the mouse does: it says where that is, or nothing once it is let go. */
export const TIP = "tip";
export interface Tip { clientX: number; clientY: number }
/** The light goes over a card once by itself: so long after now, for so long, and so bright. */
export interface Pass { after: number; ms: number; bright: number }
/** A finger turns it as in TCG Pocket: from wherever it is grabbed, so far up and down and so far to the sides, in degrees. The further it goes the harder it gets. */
const FAR = { x: 30, y: 40 }, soft = (d: number) => Math.tanh(d * 1.7);
// Holds a card: it tips under the pointer and catches the light. It is one flat thing: what shines on it, and how, goes by its kind (holo.ts, lib/cardSheen.ts).
export default function Tilt({ className, wake, over, pass, finger, phone, children }: { className?: string; /** A finger that is drawn over it tips it as well: where it neither scrolls nor turns to the next. */ finger?: boolean; /** It turns with the phone as well. */ phone?: boolean; /** Nobody has to hold it for that, and it doesn't tip. */ pass?: Pass; /** Lies on it and leans along, and may stick out: a sleeve, its marks. */ over?: ReactNode; /** Counts up when it becomes the top card of a pile. */ wake?: number; children: ReactNode }) {
  const [held, setHeld] = useState(false);
  const ref = useRef<HTMLDivElement>(null), lean = useRef({ x: .5, y: .5, on: 0, toX: .5, toY: .5, held: false, frame: 0, last: 0, pace: 0, grab: null as { x: number; y: number; fx: number; fy: number; wide: number } | null, /** By hand or by phone, not by the mouse. */ free: false, fx: 0, fy: 0, vx: 0, vy: 0, toFx: 0, toFy: 0, px: 0, py: 0, pass: undefined as (Pass & { from: number }) | undefined }), pop = useRef<{ url: string; foil?: Held; slow: (now: number) => boolean } | null>(null);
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
      const past = Math.min(.05, Math.max(0, now - l.last) / 1000), by = 1 - Math.exp(-past / .085), level = (l.held || l.free) && !!ref.current?.closest("[data-level]"), swayed = l.free && !l.grab ? Math.min(1, Math.hypot(l.px, l.py) / 9) : 0, goal = level ? 0 : l.held ? 1 : swayed;
      l.last = now;
      if (l.free) {
        // Under the finger it is right there; let go, it springs back and swings over once, a little.
        const tx = level ? 0 : l.grab ? l.toFx : l.px, ty = level ? 0 : l.grab ? l.toFy : l.py, [k, c] = l.grab ? [900, 56] : [150, 15];
        for (let left = past; left > 0; left -= .008) { const dt = Math.min(.008, left); l.vx += (k * (tx - l.fx) - c * l.vx) * dt; l.vy += (k * (ty - l.fy) - c * l.vy) * dt; l.fx += l.vx * dt; l.fy += l.vy * dt; }
        if (!l.grab && Math.abs(tx - l.fx) + Math.abs(ty - l.fy) < .03 && Math.abs(l.vx) + Math.abs(l.vy) < .3) { l.fx = tx; l.fy = ty; l.vx = l.vy = 0; }
        // The light lies on it just as it would with the mouse at that side.
        l.x = l.toX = .5 - l.fy / FAR.y / 2; l.y = l.toY = .5 + l.fx / FAR.x / 2;
      }
      l.x += (l.toX - l.x) * by; l.y += (l.toY - l.y) * by;
      // It gathers way and slows down again, taken up as well as let go: a spring that doesn't swing.
      const pull = l.held ? 17 : 12, off = l.on - goal, go = (l.pace + pull * off) * past, fade = Math.exp(-pull * past);
      l.on = goal + (off + go) * fade; l.pace = (l.pace - pull * go) * fade;
      const still = Math.abs(goal - l.on) < .002 && Math.abs(l.pace) < .02 && Math.abs(l.toX - l.x) + Math.abs(l.toY - l.y) < .002 && !l.grab && !l.vx && !l.vy;
      if (still) { l.on = goal; l.pace = 0; }
      // What lies under it leans along.
      const under = ref.current?.closest<HTMLElement>("[data-tilts]");
      for (const [n, v] of [["--x", l.free ? .5 : l.x], ["--y", l.free ? .5 : l.y], ["--on", l.on]] as const) { ref.current?.style.setProperty(n, v.toFixed(4)); under?.style.setProperty(n, v.toFixed(4)); }
      ref.current?.style.setProperty("--fx", `${l.fx.toFixed(2)}deg`); ref.current?.style.setProperty("--fy", `${l.fy.toFixed(2)}deg`);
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
  const point = (e: { clientX: number; clientY: number }) => { const l = lean.current, box = ref.current!.getBoundingClientRect(); if (l.free) { l.free = false; l.fx = l.fy = l.vx = l.vy = 0; } l.toX = (e.clientX - box.left) / box.width; l.toY = (e.clientY - box.top) / box.height; if (!l.on) { l.x = l.y = .5; } follow(); };
  const grab = (e: PointerEvent) => { if (e.pointerType !== "touch" || !finger || !e.isPrimary) return; const l = lean.current; l.grab = { x: e.clientX, y: e.clientY, fx: l.fx, fy: l.fy, wide: ref.current!.offsetWidth }; l.toFx = l.fx; l.toFy = l.fy; };
  const drag = (e: PointerEvent) => {
    const l = lean.current, g = l.grab;
    if (!g || !e.isPrimary) return;
    // What is under the finger goes along with it.
    l.toFy = FAR.y * soft((e.clientX - g.x) / g.wide + Math.atanh(Math.max(-.95, Math.min(.95, g.fy / FAR.y))) / 1.7); l.toFx = -FAR.x * soft((e.clientY - g.y) / g.wide + Math.atanh(Math.max(-.95, Math.min(.95, -g.fx / FAR.x))) / 1.7);
    l.free = true;
    if (!l.held) { l.held = true; setHeld(true); }
    rise(); follow();
  };
  const swayTo = useEffectEvent((rx: number, ry: number) => {
    const l = lean.current, most = (v: number, far: number) => Math.max(-far, Math.min(far, v));
    l.px = most(rx * .9, FAR.x * .8); l.py = most(ry * .9, FAR.y * .8);
    if (Math.hypot(l.px, l.py) < .6 && !l.free) return;
    l.free = true; rise(); follow();
  });
  useEffect(() => {
    if (!phone) return;
    const l = lean.current, off = sway(swayTo);
    return () => { off(); l.px = l.py = 0; follow(); };
  }, [phone]); // eslint-disable-line react-hooks/exhaustive-deps -- `follow` only reads refs
  const tip = useEffectEvent((e: Event) => { const at = (e as CustomEvent<Tip | null>).detail, l = lean.current; if (!at) { l.held = false; setHeld(false); follow(); return; } if (!l.held) { l.held = true; setHeld(true); } rise(); point(at); });
  useEffect(() => { const el = ref.current!; el.addEventListener(TIP, tip); return () => el.removeEventListener(TIP, tip); }, []);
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
      data-tilt data-held={held || undefined}
      onPointerEnter={(e) => { if (e.pointerType !== "touch") { lean.current.held = true; setHeld(true); rise(); point(e); } }}
      onPointerDown={grab} onPointerLeave={() => { lean.current.held = false; lean.current.grab = null; setHeld(false); follow(); }}
      onPointerMove={(e) => { if (e.pointerType === "touch") { drag(e); return; } if (!lean.current.held) { lean.current.held = true; setHeld(true); } if (lean.current.held) rise(); point(e); }}
    >
      <div>
        {children}
      </div>
      {over && <span className={styles.lying} data-over>{over}</span>}
    </div>
  );
}
