"use client";
import { useEffect, useRef } from "react";

const say = (n: number) => `₽${Math.round(n).toLocaleString("en-US")}`;
/** Pokédollars, that run up or down to what they are now. */
export default function Money({ of, short = false }: { of: number; /** Only as much of it as fits a small button. */ short?: boolean }) {
  const el = useRef<HTMLSpanElement>(null), was = useRef(of);
  useEffect(() => {
    const from = was.current, it = el.current, put = (n: number) => { was.current = n; if (it) it.textContent = short && n >= 1e6 ? `₽${(n / 1e6).toFixed(n < 1e7 ? 2 : 1)}M` : say(n); };
    if (from === of || matchMedia("(prefers-reduced-motion: reduce)").matches) return put(of);
    let frame = 0, began = 0;
    const run = (now: number) => { began ||= now; const t = Math.min(1, (now - began) / 520); put(from + (of - from) * (1 - (1 - t) ** 3)); if (t < 1) frame = requestAnimationFrame(run); };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [of, short]);
  return <span ref={el} style={{ fontVariantNumeric: "tabular-nums" }} />;
}
