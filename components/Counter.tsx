"use client";

// How many, as in a Poké Mart: up to the most there is, from one it goes round to the most and from there back to one, and the number itself can be typed.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import styles from "./Counter.module.css";

/** So many at once, as in the games. */
export const MOST = 99;
/** Held so long it goes on by itself, and then so fast. */
const HOLD = 380, EACH = 65;

/** The two keys and the number between them: the frame around them is the shop's own. */
export default function Counter({ value, most = MOST, size = 18, onChange, drop }: { value: number; most?: number; size?: number; onChange: (n: number) => void; /** With one left, less takes it out instead of going round. */ drop?: () => void }) {
  const [typed, setTyped] = useState<string>(), top = Math.max(1, most, value), now = useRef(value), field = useRef<HTMLInputElement>(null), was = useRef(value), timer = useRef<ReturnType<typeof setTimeout>>(undefined), held = useRef(false);
  useEffect(() => { now.current = value; });
  useEffect(() => () => clearTimeout(timer.current), []);
  // Another number comes up anew.
  useLayoutEffect(() => {
    if (was.current === value) return;
    const up = value > was.current;
    was.current = value;
    if (document.activeElement !== field.current && !matchMedia("(prefers-reduced-motion: reduce)").matches) field.current?.animate([{ opacity: 0, transform: `translateY(${up ? 6 : -6}px)` }, { opacity: 1, transform: "none" }], { duration: 130, easing: "ease-out" });
  }, [value]);
  const step = (by: 1 | -1) => { setTyped(undefined); if (by < 0 && value <= 1 && drop) return drop(); const n = value + by, next = n < 1 ? top : n > top ? 1 : n; if (next !== value) onChange(next); };
  const stop = () => clearTimeout(timer.current);
  const press = (el: HTMLButtonElement, by: 1 | -1) => {
    held.current = false;
    // It stops at the end, and only goes round when pressed again. Every step is a press of its own, so it is heard.
    const on = () => { if (by < 0 ? now.current <= 1 : now.current >= top) return; held.current = false; el.click(); held.current = true; timer.current = setTimeout(on, EACH); };
    stop();
    timer.current = setTimeout(on, HOLD);
  };
  const key = (by: 1 | -1, name: string) => (
    <button data-press={by < 0 ? "less" : "tick"} disabled={top < 2 && !(by < 0 && drop)} aria-label={name} onClick={(e) => { if (held.current && e.detail) { held.current = false; return; } step(by); }} onPointerDown={(e) => { if (e.button === 0) press(e.currentTarget, by); }} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => { if (held.current) e.preventDefault(); }}>
      {by < 0 ? <Minus size={size} strokeWidth={3.1} aria-hidden /> : <Plus size={size} strokeWidth={3.1} aria-hidden />}
    </button>
  );
  return <>
    {key(-1, drop && value <= 1 ? "Take it out" : "One less")}
    <input ref={field} className={styles.number} type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off" enterKeyHint="done" aria-label={`How many, up to ${top}`} title="Type how many" value={typed ?? value}
      onFocus={(e) => e.currentTarget.select()} onBlur={() => setTyped(undefined)}
      onChange={(e) => { const text = e.target.value.replace(/\D/g, "").slice(0, 3), n = Math.min(top, Number(text)); setTyped(n ? String(n) : ""); if (n && n !== value) onChange(n); }}
      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } else if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); if (e.key === "ArrowUp" || value > 1 || !drop) step(e.key === "ArrowUp" ? 1 : -1); } }} />
    {key(1, "One more")}
  </>;
}
