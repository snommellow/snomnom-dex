"use client";

// Out of a set's frame, instead of a book off the shelf: its pack and its cards fly to their places on the pages while the book opens round them, and back.
import { phone } from "./bookMoves";

const OPENS = { duration: 480, easing: "cubic-bezier(.3, .05, .1, 1)", fill: "both" } as const, SHUTS = { duration: 400, easing: "cubic-bezier(.45, 0, .15, 1)", fill: "both" } as const;
/** When it lies open, and when everything is back in the frame. */
export const UNFOLDED = OPENS.duration * 0.9, FOLDED = SHUTS.duration * 0.7;

/** The frame this set has on the page, if that is in view. */
export function frameOf(name: string): HTMLElement | null {
  // Of several the one that was tapped.
  const all = [...document.querySelectorAll<HTMLElement>(`[data-frame="${CSS.escape(name)}"]`)], frame = all.find((el) => el.dataset.from !== undefined) ?? all[0], r = frame?.getBoundingClientRect();
  return r && r.bottom > 60 && r.top < innerHeight - 60 ? frame : null;
}
const packIn = (frame: Element) => frame.querySelector<HTMLElement>("[data-spot]");
const cardsIn = (frame: Element) => [...frame.querySelectorAll<HTMLElement>("ol button")];
const show = (els: (HTMLElement | null | undefined)[], on: boolean) => els.forEach((el) => { if (el) el.style.visibility = on ? "" : "hidden"; });
/** Everything is in its frame again. */
export const refill = (name: string) => document.querySelectorAll(`[data-frame="${CSS.escape(name)}"]`).forEach((frame) => show([packIn(frame), ...cardsIn(frame)], true));

const turns = new WeakMap<HTMLElement, object>();

export function unfold(open: HTMLElement, away: boolean, frame: HTMLElement): Promise<unknown> {
  const desk = open.closest<HTMLElement>("[data-desk]")!, turn = {};
  turns.set(open, turn);
  // Shut again on the way, all of it goes back from where it is.
  const { transform, clipPath, opacity } = getComputedStyle(open), old = desk.querySelector<HTMLElement>("[data-flying]");
  const were = new Map([...old?.children ?? []].map((el) => [(el as HTMLElement).dataset.nth, el.getBoundingClientRect()]));
  old?.remove();
  open.getAnimations().filter((a) => !(a instanceof CSSTransition)).forEach((a) => a.cancel());

  const o = open.getBoundingClientRect(), b = phone() ? open.querySelector<HTMLElement>("[data-page]")!.getBoundingClientRect() : o, f = frame.getBoundingClientRect();
  const s = f.width / b.width, mid = (r: DOMRect) => [r.left + r.width / 2, r.top + r.height / 2], [fx, fy] = mid(f), [bx, by] = mid(b), [ox, oy] = mid(o);
  const small = `translate(${fx - ox - (bx - ox) * s}px, ${fy - oy - (by - oy) * s}px) scale(${s})`;
  const cut = Math.max(0, (b.height - f.height / s) / 2), side = phone() ? `${b.left - o.left - 30}px` : "0px";
  const slit = `inset(${cut}px 0px ${cut}px ${side} round 14px)`, all = `inset(-60px -60px -60px ${phone() ? side : "-60px"} round 14px)`;

  // What is in both: the pack, and those of the cards that there is room for.
  const layer = document.createElement("div");
  layer.dataset.flying = "";
  layer.inert = true;
  layer.style.cssText = "position:absolute;inset:0;z-index:6;pointer-events:none";
  const d = desk.getBoundingClientRect(), timing = away ? SHUTS : OPENS, moves: Animation[] = [], hidden: HTMLElement[] = [];
  const fly = (nth: string, el: HTMLElement, home: DOMRect, page: HTMLElement | null | undefined, to: DOMRect) => {
    Object.assign(el.style, { position: "absolute", margin: "0", visibility: "", left: `${to.left - d.left}px`, top: `${to.top - d.top}px`, width: `${to.width}px`, height: `${to.height}px`, transformOrigin: "0 0" });
    el.dataset.nth = nth;
    layer.append(el);
    const at = (r: DOMRect) => `translate(${r.left - to.left}px, ${r.top - to.top}px) scale(${r.width / to.width})`, was = were.get(nth);
    moves.push(el.animate([{ transform: away ? was ? at(was) : "none" : at(home) }, { transform: away ? at(home) : "none" }], timing));
    if (page) hidden.push(page);
  };
  // Only what can be seen on the page: it may be turned, or scrolled.
  const seen = (el?: HTMLElement | null) => {
    const r = el?.getBoundingClientRect(), [x, y] = r ? mid(r) : [0, 0];
    return r && r.width && x > b.left && x < b.right && y > b.top && y < b.bottom ? r : null;
  };
  const pack = packIn(frame), lying = open.querySelector<HTMLElement>("[data-packs]"), front = lying?.querySelector<HTMLElement>("[data-count]"), there = seen(front);
  if (pack && there) {
    const el = pack.cloneNode(true) as HTMLElement;
    el.removeAttribute("data-spot");
    el.style.setProperty("--pw", `${there.width}px`);
    fly("pack", el, pack.getBoundingClientRect(), lying, there);
  }
  const pages = [...open.querySelectorAll<HTMLImageElement>("[data-best] button > img")], cards = cardsIn(frame);
  // The first on top, as in the frame.
  cards.map((card, i) => ({ card, i })).reverse().forEach(({ card, i }) => {
    const home = card.getBoundingClientRect(), img = card.querySelector("img"), page = pages[i], to = seen(page);
    if (!home.width || !img || !to) return;
    const el = document.createElement("img");
    el.decoding = "sync";
    el.src = page.complete && page.naturalWidth ? page.currentSrc : img.currentSrc || img.src;
    Object.assign(el.style, { borderRadius: "4.6% / 3.3%", objectFit: "cover", boxShadow: "0 4px 9px rgb(10 5 30 / .45)", maxWidth: "none" });
    fly(String(i), el, home, page, to);
    // Until its sharp picture is there, the small one shows in its place.
    if (!page.complete) Object.assign(page.style, { backgroundImage: `url("${img.currentSrc || img.src}")`, backgroundSize: "100% 100%" });
  });
  show([pack, ...cards], false);
  show(hidden, false);
  desk.append(layer);

  const book = away
    ? [open.animate([{ transform: transform === "none" ? "none" : transform }, { transform: small }], timing),
      open.animate([{ clipPath: clipPath === "none" ? all : clipPath }, { clipPath: slit }], timing),
      open.animate([{ opacity }, { opacity: 0 }], { delay: SHUTS.duration * 0.42, duration: SHUTS.duration * 0.4, easing: "linear", fill: "both" })]
    : [open.animate([{ transform: small }, { transform: "none" }], timing),
      open.animate([{ clipPath: slit }, { clipPath: all }], timing),
      open.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 170, easing: "linear", fill: "both" })];
  return Promise.all([...moves, ...book].map((a) => a.finished)).then(() => {
    if (turns.get(open) !== turn) return;
    if (away) {
      // What did not fly fades in where it belongs.
      const late = [pack, ...cards].filter((el, i) => el && !layer.querySelector(`[data-nth="${i ? i - 1 : "pack"}"]`));
      show([pack, ...cards], true);
      late.forEach((el) => el!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 }));
    } else {
      show(hidden, true);
      book.forEach((a) => a.cancel());
    }
    // The copies lie exactly over them: they go once those are drawn.
    requestAnimationFrame(() => requestAnimationFrame(() => layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, fill: "forwards" }).finished.then(() => layer.remove(), () => layer.remove())));
  }, () => {});
}
