// Windows go the way they came, instead of being gone at once.
import { flushSync } from "react-dom";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Lets `el`, a dialog or a sheet in one, sink away with what is dimmed behind it, and closes it then. Asked twice, it still closes once. */
export function leave(el: HTMLElement | null | undefined, close: () => void, sheet: HTMLElement | null | undefined = el) {
  if (!el || still()) return close();
  if (el.dataset.leaving !== undefined) return;
  el.dataset.leaving = "";
  el.style.pointerEvents = "none";
  const options = { duration: 190, easing: "cubic-bezier(.5, 0, .9, .6)", fill: "forwards" } as const;
  if (sheet && sheet !== el) el.animate([{ backgroundColor: getComputedStyle(el).backgroundColor }, { backgroundColor: "transparent" }], options);
  (sheet ?? el).animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(26px) scale(.985)" }], options).finished.then(close, close);
}

/** What is there goes off, and only then is it changed for what comes next, so the two are never seen at once. */
export function goOff(el: HTMLElement | null | undefined, change: () => void, to = "translateY(-3vh) scale(.97)") {
  if (!el || still()) return change();
  if (el.dataset.going !== undefined) return;
  el.dataset.going = "";
  const way = el.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: to }], { duration: 170, easing: "cubic-bezier(.5, 0, .8, .5)", fill: "forwards" });
  const next = () => { flushSync(change); delete el.dataset.going; way.cancel(); };
  way.finished.then(next, next);
}

/** As the `ref` of a small panel: taken off the page, it still sinks away where it was. */
export function goodbye(el: HTMLElement | null) {
  const parent = el?.parentElement;
  if (!el || !parent) return;
  return () => {
    if (still()) return;
    const last = el.cloneNode(true) as HTMLElement, at = el.scrollTop;
    // Only if it is really gone, and what it stood in is not.
    queueMicrotask(() => {
      if (el.isConnected || !parent.isConnected) return;
      last.inert = true;
      last.ariaHidden = "true";
      last.style.animation = "none";
      last.style.pointerEvents = "none";
      parent.append(last);
      last.scrollTop = at;
      const end = () => last.remove();
      last.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-10px) scale(.98)" }], { duration: 130, easing: "ease-in", fill: "forwards" }).finished.then(end, end);
    });
  };
}

/** Folds `el` up, so that what is below it comes up with it, and only then does `change`. */
export function foldUp(el: HTMLElement | null | undefined, change: () => void) {
  if (!el || still()) return change();
  if (el.dataset.going !== undefined) return;
  el.dataset.going = "";
  el.style.overflow = "hidden";
  const css = getComputedStyle(el), end = () => flushSync(change);
  el.animate([{ height: `${el.offsetHeight}px`, paddingTop: css.paddingTop, paddingBottom: css.paddingBottom, opacity: 1 }, { height: "0px", paddingTop: "0px", paddingBottom: "0px", opacity: 0 }], { duration: 260, easing: "cubic-bezier(.4, 0, .2, 1)", fill: "forwards" }).finished.then(end, end);
}
