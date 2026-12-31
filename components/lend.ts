"use client";

import { useEffect, useRef, type RefObject } from "react";

/** So long after it has set out for its place it lies there. */
export const LANDS = 690;
/** The card that lies there is the one that is shown: it is gone from its place until it is back, so that there are never two. What it gave off goes out slowly. */
export function useLent(place: (() => HTMLElement | null | undefined) | undefined): RefObject<(after: number) => void> {
  const back = useRef<(after: number) => void>(() => {}), of = useRef(place);
  useEffect(() => {
    const it = of.current?.();
    if (!it) return;
    const glows = [...it.querySelectorAll<HTMLElement>("[data-glow]")], fades: Animation[] = [];
    const take = () => {
      it.style.visibility = "hidden";
      for (const g of glows) { const { opacity, scale } = getComputedStyle(g); g.style.visibility = "visible"; fades.push(g.animate([{ opacity, scale }, { opacity: 0, scale }], { duration: 360, easing: "ease-out", fill: "forwards" })); }
    };
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(take); }), timer: ReturnType<typeof setTimeout> | undefined;
    const show = () => { cancelAnimationFrame(frame); it.style.visibility = ""; for (const g of glows) g.style.visibility = ""; fades.splice(0).forEach((f) => f.cancel()); };
    back.current = (after) => { timer = setTimeout(show, after); };
    return () => { clearTimeout(timer); show(); };
  }, []);
  return back;
}
/** How far the card that waits there is turned right now, as it stirs: it is taken up just like that. */
export const leanOf = (place: HTMLElement | null | undefined) => { const it = place?.querySelector("[data-back]"); return (it && parseFloat(getComputedStyle(it).rotate) * Math.PI / 180) || 0; };
/** The first pictures take a while, as all of it goes to the graphics card then. The clock stands still until they flow, or the card would leap ahead. */
export function whenItFlows(clock: Animation, go: () => void): () => void {
  let last = performance.now(), good = 0, n = 0, frame = 0;
  const started = clock.currentTime ?? 0;
  clock.pause(); clock.currentTime = started;
  const step = () => {
    const now = performance.now();
    good = now - last < 30 ? good + 1 : 0; last = now;
    if (good < 2 && ++n < 14) { frame = requestAnimationFrame(step); return; }
    clock.play(); go();
  };
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}
