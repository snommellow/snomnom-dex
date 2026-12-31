// From one Pokédex to another: the whole bookcase rolls away, the next one rolls in, and its books drop into place.
// The browser takes the pictures of both (a view transition); the look is in app/globals.css.
import { bodyOf, inSight } from "./turnShelf";

const ROLL = 720;
// The first books land while the bookcase is still coming to a stop.
const DROP = { from: ROLL * 0.42, duration: 430, spread: 330 };
/** Milliseconds until the last books have landed. */
export const SETTLED = DROP.from + DROP.spread + DROP.duration * 0.7;

let hurry: (() => void) | undefined;

/** `change` swaps the books. The next bookcase comes from the right, or from the left when going back. */
export function slideShelf(room: HTMLElement, back: boolean, change: () => void) {
  hurry?.();
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
  const root = document.documentElement, stop = new AbortController(), falling: Animation[] = [];
  const top = () => room.querySelector("main")!.getBoundingClientRect().top;
  const bar = () => room.querySelector("header")!.getBoundingClientRect().bottom;
  const before = top(), barBefore = bar();
  root.dataset.shelving = back ? "back" : "on";
  const roll = document.startViewTransition(() => {
    change();
    // The one that leaves stays where it was scrolled to.
    root.style.setProperty("--left-at", `${before - top()}px`);
    // The row of regions under the bar folds away, or out.
    const more = bar() - barBefore;
    root.style.setProperty("--fold-out", `${Math.max(0, more)}px`);
    root.style.setProperty("--fold-away", `${Math.max(0, -more)}px`);
  });
  const end = () => {
    if (stop.signal.aborted) return;
    stop.abort();
    roll.skipTransition();
    falling.forEach((a) => a.cancel());
    delete root.dataset.shelving;
    for (const name of ["--left-at", "--fold-out", "--fold-away"]) root.style.removeProperty(name);
    if (hurry === end) hurry = undefined;
  };
  hurry = end;
  roll.ready.then(() => {
    if (stop.signal.aborted) return;
    // Whoever goes on at once doesn't have to wait for it.
    for (const event of ["pointerdown", "wheel", "touchmove", "keydown"]) addEventListener(event, end, { signal: stop.signal, passive: true });
    const books = inSight(room), step = DROP.spread / Math.max(1, books.length);
    books.forEach(({ el }, i) => {
      const body = bodyOf(el);
      if (body) falling.push(body.animate(
        [{ translate: "0 -70px", opacity: 0, easing: "cubic-bezier(.5, 0, .9, .6)" }, { opacity: 1, offset: 0.3 }, { translate: "0 0", offset: 0.62, easing: "ease-out" }, { translate: "0 -7px", offset: 0.8, easing: "ease-in" }, { translate: "0 0" }],
        { duration: DROP.duration, delay: DROP.from + i * step, fill: "backwards" },
      ));
    });
    return Promise.allSettled([roll.finished, ...falling.map((a) => a.finished)]).then(end);
  }).catch(end);
}
