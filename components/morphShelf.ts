// To and from the list and the icons: everyone in sight moves from where they stood to their new place.
import { boardsOf, bodyOf, inSight, pictureOf } from "./turnShelf";

const GLIDE = { duration: 420, easing: "cubic-bezier(.4, 0, .15, 1)", fill: "both" } as const;
// The first sets off this long before the last.
const SPREAD = 130;

/** The Pokémon in a row of the list or among the icons, and the whole book elsewhere. */
const heartOf = (el: HTMLElement) => el.querySelector<HTMLElement>("[data-spot]") ?? bodyOf(el) ?? el;
const copyOf = (el: HTMLElement) => {
  const heart = el.querySelector<HTMLElement>("[data-spot]");
  if (!heart) return pictureOf(el);
  const copy = heart.cloneNode(true) as HTMLElement, { width, height } = heart.getBoundingClientRect();
  Object.assign(copy.style, { position: "absolute", inset: "0 auto auto 0", width: `${width}px`, height: `${height}px`, margin: "0", translate: "none", transition: "none" });
  copy.querySelectorAll("img").forEach((img) => { img.decoding = "sync"; img.loading = "eager"; });
  copy.removeAttribute("data-spot");
  return copy;
};

let hurry: (() => void) | undefined;

/** `change` shows the shelf the other way. */
export async function morphShelf(room: HTMLElement, change: () => void) {
  hurry?.();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
  const before = inSight(room), layer = document.createElement("div"), style = getComputedStyle(room), bar = room.querySelector("header")!.getBoundingClientRect().bottom;
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = `position:fixed;inset:0;z-index:20;overflow:hidden;pointer-events:none;clip-path:inset(${bar}px 0 0);font-family:${style.fontFamily}`;
  for (const name of ["--font-game", "--line"]) layer.style.setProperty(name, style.getPropertyValue(name));
  const boards = before.some(({ el }) => el.querySelector("[data-spot]")) ? [] : boardsOf(before);
  const flying = new Map(before.flatMap(({ key, el }) => {
    const picture = copyOf(el), box = heartOf(el).getBoundingClientRect();
    if (!picture) return [];
    const body = document.createElement("div");
    body.style.cssText = `position:absolute;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px`;
    body.append(picture);
    return [[key, { body, box }] as const];
  }));
  layer.append(...boards, ...[...flying.values()].map((f) => f.body));
  document.body.append(layer);
  change();

  let over = false;
  const hidden: HTMLElement[] = [], moving: Animation[] = [], stop = new AbortController();
  const end = () => {
    if (over) return;
    over = true;
    stop.abort();
    hidden.forEach((el) => { el.style.visibility = ""; });
    moving.forEach((a) => a.cancel());
    layer.remove();
    if (hurry === end) hurry = undefined;
  };
  hurry = end;
  for (const event of ["pointerdown", "wheel", "touchmove", "keydown"]) addEventListener(event, end, { signal: stop.signal, passive: true });

  // Covers are drawn once they are near the screen. Until then nothing of them shows.
  let after = inSight(room);
  after.forEach(({ el }) => { el.style.visibility = "hidden"; hidden.push(el); });
  for (let i = 0; i < 20 && !over; i++) {
    await new Promise((r) => requestAnimationFrame(r));
    after = inSight(room);
    if (after.every(({ el }) => el.querySelector("[data-spot]") || bodyOf(el))) break;
  }
  if (over) return;
  hidden.splice(0).forEach((el) => { el.style.visibility = ""; });

  const run = (el: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => { moving.push(el.animate(frames, options)); };
  const middle = (b: DOMRect) => [b.left + b.width / 2, b.top + b.height / 2];
  const step = SPREAD / Math.max(1, after.length), staying = new Set<string>();
  after.forEach(({ key, el }, i) => {
    const from = flying.get(key), heart = heartOf(el), to = heart.getBoundingClientRect(), delay = i * step, small = heart.hasAttribute("data-spot");
    // What is around the Pokémon, a row or a square, appears where it is.
    if (small) run(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: delay + 90, fill: "backwards" });
    if (!from) return void (small || run(heart, [{ opacity: 0, scale: ".8" }, { opacity: 1, scale: "1" }], { ...GLIDE, fill: "backwards", delay: delay + 90 }));
    staying.add(key);
    const [x0, y0] = middle(from.box), [x1, y1] = middle(to), size = to.height / from.box.height, grown = Math.min(1.7, size);
    // A small picture is not blown up to a whole cover: it would only be a blur.
    run(from.body, [{ transform: "none", opacity: 1 }, { opacity: size > 1.7 ? 0 : 1, offset: 0.45 }, { transform: `translate(${x1 - x0}px, ${y1 - y0}px) scale(${grown})`, opacity: 0 }], { ...GLIDE, delay });
    run(heart, [{ transform: `translate(${x0 - x1}px, ${y0 - y1}px) scale(${1 / size})`, opacity: 0 }, { opacity: 1, offset: 0.55 }, { transform: "none", opacity: 1 }], { ...GLIDE, fill: "backwards", delay });
  });
  let gone = 0;
  for (const [key, { body }] of flying) if (!staying.has(key)) run(body, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.7)" }], { duration: 220, delay: Math.min(110, gone++ * 2), easing: "ease-in", fill: "both" });
  for (const board of boards) run(board, [{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: "both" });
  await Promise.allSettled(moving.map((a) => a.finished));
  end();
}
