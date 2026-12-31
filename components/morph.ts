// The cards of a set's binder are put in another order, or in more or fewer pockets: each goes from its old pocket to its new one.
import { flushSync } from "react-dom";
import styles from "./TcgBook.module.css";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let finish: (() => void) | undefined;
/** Where a card is in the whole binder: on the pages in sight, or before or after them. */
export interface Lie { place: Map<string, number>; from: number }

/** Does `change`, and lets the cards fly to where they are then. Those of other pages come from that side, and go to it. */
export function morph(book: HTMLElement, was: Lie, will: Lie, change: () => void) {
  finish?.();
  if (still()) return change();
  const pockets = () => [...book.querySelectorAll<HTMLElement>("[data-pockets] button[data-key]")].filter((el) => !el.closest("[inert], [hidden]"));
  const marks = () => [...book.querySelectorAll<HTMLElement>("[role=tab]")];
  const look = (el: HTMLElement) => ({ el, box: el.getBoundingClientRect(), small: el.closest<HTMLElement>("[data-pockets]")!.dataset.small !== undefined });
  const old = new Map(pockets().map((el) => { const it = look(el); return [el.dataset.key!, { ...it, el: el.cloneNode(true) as HTMLElement }]; })), tabs = marks().length;
  flushSync(change);
  const fresh = pockets().map(look), edge = book.getBoundingClientRect();
  const layer = document.createElement("div");
  layer.className = styles.flying;
  layer.inert = true;
  /** A copy of a card that lies in `box`, over the book. */
  const copy = ({ el, box, small }: ReturnType<typeof look>) => {
    const holder = document.createElement("div"), card = el.cloneNode(true) as HTMLElement;
    holder.className = styles.sheet;
    if (small) holder.dataset.small = "";
    Object.assign(holder.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
    card.querySelectorAll("img").forEach((img) => { img.loading = "eager"; img.decoding = "sync"; });
    holder.append(card);
    layer.append(holder);
    return holder;
  };
  /** Just past the side of the book it is on in that order. */
  const beyond = (key: string, box: DOMRect, lie: Lie) => {
    const at = lie.place.get(key), side = (at ?? 0) < lie.from ? -1 : 1;
    // Not in it at all: it comes up out of its pocket, or down into it.
    if (at === undefined) return { x: 0, y: -box.height * .4, tilt: 0, s: 1.05 };
    return { x: (side < 0 ? edge.left - box.width * .4 : edge.right - box.width * .6) - box.left, y: -12, tilt: side * 14, s: .7 };
  };
  const all: Animation[] = [], fly = (el: HTMLElement, frames: Keyframe[], timing: KeyframeAnimationOptions) => all.push(el.animate(frames, { fill: "both", ...timing }));
  let gone = 0;
  for (const [key, it] of old) {
    if (fresh.some((f) => f.el.dataset.key === key)) continue;
    const { x, y, tilt, s } = beyond(key, it.box, will);
    fly(copy(it), [{ transform: "none", opacity: 1 }, { opacity: 1, offset: .6 }, { transform: `translate(${x}px, ${y}px) rotate(${tilt}deg) scale(${s})`, opacity: 0 }], { duration: 380, delay: gone++ * 8, easing: "cubic-bezier(.5, 0, .8, .6)" });
  }
  fresh.forEach((it, i) => {
    const key = it.el.dataset.key!, from = old.get(key), { box } = it;
    if (from) {
      const x = from.box.left - box.left, y = from.box.top - box.top, s = from.box.width / box.width;
      const tilt = Math.max(-7, Math.min(7, -x / 40));
      fly(copy(it), [
        { transform: `translate(${x}px, ${y}px) scale(${s})` },
        { transform: `translate(${x * .5}px, ${y * .5 - 16}px) rotate(${tilt}deg) scale(${(s + 1) / 2 * 1.07})`, offset: .5 },
        { transform: "none" },
      ], { duration: 560, delay: i * 9, easing: "cubic-bezier(.4, 0, .2, 1)" });
    } else {
      const { x, y, tilt, s } = beyond(key, box, was);
      fly(copy(it), [{ transform: `translate(${x}px, ${y}px) rotate(${tilt}deg) scale(${s})`, opacity: 0 }, { opacity: 1, offset: .35 }, { transform: "none", opacity: 1 }], { duration: 460, delay: 170 + i * 13, easing: "cubic-bezier(.2, .7, .2, 1)" });
    }
    it.el.style.visibility = "hidden";
  });
  book.parentElement!.append(layer);
  // What the bookmarks say changes as well.
  marks().forEach((el, i) => { if (i) el.animate(i < tabs ? [{ color: "transparent" }, {}] : [{ opacity: 0, translate: "-18px 0" }, {}], { duration: 320, easing: "ease-out" }); });
  // Done, or somebody is on to the next thing already.
  const end = finish = () => {
    if (finish === end) finish = undefined;
    ["pointerdown", "keydown"].forEach((e) => removeEventListener(e, end, true));
    fresh.forEach(({ el }) => { el.style.visibility = ""; });
    layer.remove();
  };
  ["pointerdown", "keydown"].forEach((e) => addEventListener(e, end, true));
  Promise.all(all.map((a) => a.finished)).then(end, end);
}
