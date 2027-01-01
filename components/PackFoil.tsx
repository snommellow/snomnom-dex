"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import { playBook } from "@/lib/bookSounds";
import { TOUCH } from "@/lib/cardSounds";
import type { SetFace } from "@/lib/tcgSets";
import type { Sign } from "@/lib/packSign";
import { Pack } from "./TcgParts";
import styles from "./TcgPack.module.css";

const SLICES = 26;
/** Where the glints stand on the torn edge, how far they go up from it, and how large they are. */
const SPARKS = [[62, -20, 34], [36, -30, 22], [78, -36, 18], [50, -46, 15], [18, -22, 20], [90, -18, 14], [27, -52, 13]] as const;

/** How far down it is torn. A box, or a pack in a wrapper of its own shape, doesn't fill the frame to the top. */
const lineOf = (set: SetFace) => { const wide = set.looks?.[0]?.wide, top = wide ? Math.max(0, 1 - 1.06 / wide / 1.8) : 0; return top + 0.082 * (1 - top); };

/** With several, one is torn right after the other: so many milliseconds lie between two of them. All of it is over before the cards of the first are out. */
export const tearGap = (packs: number) => Math.min(95, 540 / Math.max(1, packs - 1));
/** What one hears of those behind: a tear for each, as its strip comes off, as far as one can still tell them apart. */
export const tearRest = (packs: number) => { for (let i = 1, last = -99; i < packs; i++) { const at = i * tearGap(packs); if (at - last < 68) continue; last = at; playBook("tearNext", Math.max(0, at + 75 - TOUCH.tearNext * 1000)); } };

/** One of those behind the first: it is torn along with it, and its strip comes off a moment later. */
export const PackBehind = ({ set, nth, of }: { set: SetFace; nth: number; of: number }) => (
  <span data-nth={nth} className={styles.behind} style={{ "--i": nth, "--gap": `${tearGap(of)}ms`, "--near": Math.min(1, 6 / (of - 1)), "--way": nth % 2 ? 1 : -1, "--line": `${lineOf(set) * 100}%` } as React.CSSProperties}>
    <span data-rest className={styles.rest}><Pack set={set} /></span><span className={styles.lip}><Pack set={set} /></span>
  </span>
);

/** Something good gives itself away: a few glints over the torn edge. */
const Sparks = ({ sign }: { sign?: Sign }) => sign?.spark ? <span className={styles.sparks} data-tier={sign.tier} aria-hidden>{SPARKS.slice(0, sign.tier === 3 ? 7 : 4).map(([x, y, size], i) => <i key={i} style={{ "--x": `${x}%`, "--y": `${y}px`, "--s": `${size}px`, "--i": i } as React.CSSProperties} />)}</span> : null;

/** Light out of the opening, in the colour of the best card in it. Never before it is torn all the way: nobody can have a look and put it back. */
const Light = ({ sign, lit }: { sign?: Sign; lit?: string }) => sign ? <i className={styles.lit} data-tier={sign.tier} style={{ "--lit": lit } as React.CSSProperties} aria-hidden /> : null;

/** One that is open already. */
export const PackTorn = ({ set, sign, lit }: { set: SetFace; sign?: Sign; lit?: string }) => <span data-next-pack className={styles.foil} data-torn style={{ "--line": `${lineOf(set) * 100}%` } as React.CSSProperties}><span className={styles.bag}><Pack set={set} /></span><Light sign={sign} lit={lit} /><Sparks sign={sign} /></span>;

/** A pack to tear open: its top strip comes off under the finger and curls away. Either way round, or by itself with Enter. */
export default function PackFoil({ set, torn, sign, lit, onTear, pullRef }: { /** The colour of that. */ lit?: string; set: SetFace; torn: boolean; /** Something good gives itself away. */ sign?: Sign; onTear: () => void; /** Tears it from outside. */ pullRef: React.RefObject<(() => void) | null> }) {
  const ref = useRef<HTMLButtonElement>(null), at = useRef({ from: 0 as 0 | 1, far: 0, held: null as number | null, frame: 0, done: false, last: 0 });
  const line = lineOf(set);

  /** Lays the strip: what is torn hangs together, and bends up more the further it is from the tear. */
  const lay = (from: 0 | 1, far: number, alone = false) => {
    const el = ref.current;
    if (!el) return;
    const w = el.clientWidth, wide1 = w / SLICES, tip = from ? 1 - far : far, way = from ? -1 : 1, strip = [...el.querySelectorAll<HTMLElement>("[data-slice]")];
    const order = strip.map((s, i) => ({ s, i, mid: (i + 0.5) / SLICES })).filter(({ mid }) => (from ? mid > tip : mid < tip)).sort((a, b) => Math.abs(a.mid - tip) - Math.abs(b.mid - tip));
    let x = tip * w, y = 0;
    strip.forEach((s) => { s.style.transform = ""; });
    order.forEach(({ s, i }, n) => {
      const angle = Math.min(64, 7 + n * 4.6), turn = (angle * Math.PI) / 180, hinge = (from ? i : i + 1) * wide1;
      s.style.transformOrigin = `${hinge}px ${line * 100}%`;
      s.style.transform = `translate(${x - hinge}px, ${y}px) rotate(${angle * way}deg)`;
      x -= way * Math.cos(turn) * wide1;
      y -= Math.sin(turn) * wide1;
    });
    // Bit by bit under a finger. By itself it goes too fast for that: there it is one sound (`run`).
    if (!alone && order.length > at.current.last && far < 0.97) playBook("rip");
    at.current.last = order.length;
    el.style.setProperty("--from", `${(from ? tip : 0) * 100}%`);
    el.style.setProperty("--long", `${far * 100}%`);
    el.toggleAttribute("data-open", far > 0.01);
    at.current.from = from;
    at.current.far = far;
  };
  /** By itself, to the end or back again. */
  const run = (goal: 0 | 1) => {
    const s = at.current;
    cancelAnimationFrame(s.frame);
    if (goal) { if (s.done) return; s.done = true; }
    const start = s.far, began = performance.now(), long = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : goal ? 60 + 330 * (1 - start) : 240;
    // Heard while it tears, and loudest just when the strip comes off: begun with it, or the end of it only, where a finger did most of it.
    if (goal) { const name = long > 260 ? "tear" : "tearOff"; playBook(name, Math.max(0, long + 50 - TOUCH[name] * 1000)); }
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - began) / long)), e = goal ? t * t * (3 - 2 * t) : 1 - (1 - t) ** 3;
      lay(s.from, start + (goal - start) * e, true);
      if (t < 1) s.frame = requestAnimationFrame(step); else if (goal) onTear();
    };
    s.frame = requestAnimationFrame(step);
  };
  useEffect(() => { pullRef.current = () => run(1); const s = at.current; return () => { pullRef.current = null; cancelAnimationFrame(s.frame); }; });

  const along = (e: PointerEvent) => { const box = ref.current!.getBoundingClientRect(); return (e.clientX - box.left) / box.width; };
  const down = (e: PointerEvent) => { const s = at.current; if (s.done || torn) return; cancelAnimationFrame(s.frame); e.currentTarget.setPointerCapture(e.pointerId); s.held = along(e); s.last = 0; s.from = s.held < 0.5 ? 0 : 1; };
  const move = (e: PointerEvent) => {
    const s = at.current;
    if (s.held === null || s.done) return;
    const x = along(e);
    // It goes from the side that is left behind, wherever one began.
    if (s.far < 0.12 && Math.abs(x - s.held) > 0.02) s.from = x > s.held ? 0 : 1;
    const gone = Math.max(0, s.from ? s.held - x : x - s.held), room = Math.max(0.35, s.from ? s.held : 1 - s.held);
    // What is torn stays torn.
    const far = Math.max(s.far, Math.min(1, gone / Math.min(room, 0.92)));
    lay(s.from, far);
    if (far > 0.86) { s.held = null; run(1); }
  };
  const up = () => { const s = at.current; if (s.held === null) return; s.held = null; if (s.far > 0.42) run(1); else run(0); };
  return (
    <button data-nth="0" ref={ref} className={styles.foil} data-torn={torn || undefined} aria-label="Tear the pack open" inert={torn} style={{ "--line": `${line * 100}%` } as React.CSSProperties} onClick={(e) => { if (!e.detail) run(1); }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDragStart={(e) => e.preventDefault()}>
      <span className={styles.bag}><Pack set={set} /></span>
      <i className={styles.inside} />
      <span className={styles.strip}>{Array.from({ length: SLICES }, (_, i) => <span key={i} data-slice style={{ clipPath: `polygon(${(i / SLICES) * 100 - 0.1}% -2%, ${((i + 1) / SLICES) * 100 + 0.25}% -2%, ${((i + 1) / SLICES) * 100 + 0.25}% ${line * 100 + (i % 2 ? 0 : 0.7)}%, ${(i / SLICES) * 100 - 0.1}% ${line * 100 + (i % 2 ? 0.7 : 0)}%)` }}><Pack set={set} /></span>)}</span>
      {!torn && <><i className={styles.guide} />{!set.looks?.[0]?.wide && <i className={styles.gleam} />}</>}
      {torn && <><Light sign={sign} lit={lit} /><Sparks sign={sign} /></>}
    </button>
  );
}
