// Things that change places on a page glide there, what is taken away goes off, and what is new comes in.
import { flushSync } from "react-dom";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const cards = () => [...document.querySelectorAll<HTMLImageElement>("[data-shifts] img[data-card]")].filter((el) => !el.closest("[inert], [hidden]"));
const holder = (el: HTMLElement) => el.closest("button") ?? el;

/** Does `change`, after which the cards of the open binder may lie in other pockets. */
export function shift(change: () => void) {
  if (still()) return change();
  const was = new Map(cards().map((el) => [el.dataset.card!, { box: holder(el).getBoundingClientRect(), src: el.currentSrc || el.src }]));
  flushSync(change);
  const now = cards();
  for (const el of now) {
    const it = holder(el), old = was.get(el.dataset.card!), box = it.getBoundingClientRect();
    was.delete(el.dataset.card!);
    if (!old) it.animate([{ opacity: 0, transform: "translateY(-18px) scale(.94)" }, { opacity: 1, transform: "none" }], { duration: 300, delay: 90, easing: "cubic-bezier(.2, .8, .3, 1)", fill: "backwards" });
    else if (Math.abs(old.box.left - box.left) + Math.abs(old.box.top - box.top) > 1) it.animate([{ transform: `translate(${old.box.left - box.left}px, ${old.box.top - box.top}px)` }, { transform: "none" }], { duration: 360, easing: "cubic-bezier(.3, 0, .1, 1)" });
  }
  // Those that are gone come up out of their pockets.
  for (const { box, src } of was.values()) {
    const gone = document.createElement("img");
    gone.src = src;
    gone.alt = "";
    gone.style.cssText = `position:fixed;z-index:40;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;border-radius:4.5% / 3.2%;pointer-events:none`;
    document.body.append(gone);
    const end = () => gone.remove();
    gone.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-46px) scale(1.04)" }], { duration: 260, easing: "cubic-bezier(.3, .4, .6, 1)", fill: "forwards" }).finished.then(end, end);
  }
}
