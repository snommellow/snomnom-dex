// Covers to Spines and back: every book in sight turns round and moves to its new place on the shelf.
import book from "./Book.module.css";

export interface Standing { key: string; el: HTMLElement; box: DOMRect }
const TURN = { duration: 480, easing: "cubic-bezier(.45, 0, .2, 1)", fill: "both" } as const;
// The first sets off this long before the last.
const SPREAD = 170;

const coverIn = (el: HTMLElement) => el.querySelector<HTMLElement>(`article > .${book.book}`);
/** The part of it that is the book: the rest stays where it is. */
export const bodyOf = (el: HTMLElement) => coverIn(el) ?? (el.matches("button") ? el.firstElementChild as HTMLElement : null);

export function inSight(room: HTMLElement): Standing[] {
  const top = room.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
  return [...room.querySelectorAll<HTMLElement>("[data-shelf]")].flatMap((el) => {
    const box = el.getBoundingClientRect();
    return box.bottom > top && box.top < innerHeight ? [{ key: el.dataset.shelf!, el, box }] : [];
  });
}

/** A still copy of its cover or side, as big as it is there. */
export function pictureOf(el: HTMLElement): HTMLElement | null {
  const cover = coverIn(el), body = bodyOf(el);
  if (!body) return null;
  const { width, height } = getComputedStyle(body);
  const copy = body.cloneNode(!cover) as HTMLElement;
  if (cover) copy.append(cover.querySelector(`.${book.front}`)!.cloneNode(true));
  copy.removeAttribute("data-live");
  copy.querySelectorAll("img").forEach((img) => { img.decoding = "sync"; img.loading = "eager"; });
  Object.assign(copy.style, { position: "absolute", inset: "0 auto auto 0", width, height, transform: "none", translate: "none", transition: "none", visibility: "" });
  return copy;
}

/** The boards of the shelf being left, one for each row, to fade away. */
export function boardsOf(books: Standing[]): HTMLElement[] {
  const rows = new Map<number, [number, number]>();
  for (const { box } of books) {
    const at = Math.round(box.bottom), row = rows.get(at) ?? [box.left, box.right];
    rows.set(at, [Math.min(row[0], box.left), Math.max(row[1], box.right)]);
  }
  return [...rows].map(([top, [from, to]]) => {
    const board = document.createElement("div");
    board.style.cssText = `position:absolute;top:${top}px;left:${from - 6}px;width:${to - from + 12}px;height:13px;background:linear-gradient(#a96d35 0 4px,#7a4a1e 4px 10px,#5b3512)`;
    return board;
  });
}

let hurry: (() => void) | undefined;

/** `change` puts the books the other way round. */
export async function turnShelf(room: HTMLElement, change: () => void) {
  hurry?.();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
  const before = inSight(room), layer = document.createElement("div"), bar = room.querySelector("header")!.getBoundingClientRect().bottom;
  layer.setAttribute("aria-hidden", "true");
  // Under the bar, like the shelf itself.
  layer.style.cssText = `position:fixed;inset:0;z-index:20;overflow:hidden;pointer-events:none;clip-path:inset(${bar}px 0 0);font-family:${getComputedStyle(room).fontFamily}`;
  layer.style.setProperty("--font-game", getComputedStyle(room).getPropertyValue("--font-game"));
  const boards = boardsOf(before);
  const flying = new Map(before.flatMap(({ key, el, box }) => {
    const picture = pictureOf(el);
    if (!picture) return [];
    const body = document.createElement("div");
    body.style.cssText = `position:absolute;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px`;
    body.append(picture);
    return [[key, { body, picture, box, cover: !!coverIn(el) }] as const];
  }));
  layer.append(...boards, ...[...flying.values()].map((f) => f.body));
  document.body.append(layer);
  change();

  let over = false;
  const hidden: HTMLElement[] = [], moving: Animation[] = [];
  const stop = new AbortController();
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
  // Whoever goes on at once doesn't have to wait for it.
  for (const event of ["pointerdown", "wheel", "touchmove", "keydown"]) addEventListener(event, end, { signal: stop.signal, passive: true });

  // Covers are drawn once they are near the screen, which takes them a moment. Until then nothing of them shows.
  let after = inSight(room);
  after.forEach(({ el }) => { el.style.visibility = "hidden"; hidden.push(el); });
  for (let i = 0; i < 20 && !over; i++) {
    await new Promise((r) => requestAnimationFrame(r));
    after = inSight(room);
    if (after.every(({ el }) => bodyOf(el))) break;
  }
  if (over) return;
  hidden.splice(0).forEach((el) => { el.style.visibility = ""; });

  const step = SPREAD / Math.max(1, after.length), staying = new Set<string>();
  const run = (el: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => { const a = el.animate(frames, options); moving.push(a); return a; };
  after.forEach(({ key, el, box }, i) => {
    const from = flying.get(key), picture = from && pictureOf(el), delay = i * step, real = bodyOf(el);
    if (!real) return;
    // One that wasn't in sight before turns into view on the spot.
    if (!from || !picture) {
      real.style.transformOrigin = "0 50%";
      run(real, [{ opacity: 0, transform: "perspective(700px) rotateY(80deg)" }, { opacity: 1, offset: 0.5 }, { opacity: 1, transform: "none" }], { ...TURN, fill: "backwards", duration: 380, delay: delay + 90 })
        .finished.then(() => { real.style.transformOrigin = ""; }, () => { real.style.transformOrigin = ""; });
      return;
    }
    staying.add(key);
    real.style.visibility = "hidden";
    hidden.push(real);
    // One solid book, as big as its cover, that turns on its left edge: the cover in front, the side round the corner.
    const [front, side] = from.cover ? [from, { picture, box }] : [{ picture, box }, from];
    const { width: w, height: h } = front.box, thick = side.box.width * h / side.box.height;
    const { body } = from;
    body.replaceChildren(front.picture, side.picture);
    body.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px;transform-origin:0 50%;transform-style:preserve-3d`;
    for (const face of [front.picture, side.picture]) face.style.backfaceVisibility = "hidden";
    side.picture.style.transformOrigin = "0 0";
    side.picture.style.transform = `translateZ(${-thick}px) rotateY(-90deg) scale(${h / side.box.height})`;
    const at = (x: number, b: DOMRect, turn: number) => `translate(${x}px, ${b.top + b.height / 2 - h / 2}px) scale(${b.height / h}) perspective(1100px) rotateY(${turn}deg)`;
    const faced = at(front.box.left, front.box, 0), turned = at(side.box.right, side.box, 90);
    run(body, from.cover ? [{ transform: faced }, { transform: turned }] : [{ transform: turned }, { transform: faced }], { ...TURN, delay });
  });
  // The rest step back into the shelf.
  let gone = 0;
  for (const [key, { body }] of flying) if (!staying.has(key)) run(body, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.82)" }], { duration: 240, delay: Math.min(120, gone++ * 2), easing: "ease-in", fill: "both" });
  for (const board of boards) run(board, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: "both" });
  const shelves = new Set(after.map(({ el }) => el.parentElement!));
  for (const { el } of after) { const slot = el.querySelector("article"); if (slot) moving.push(slot.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, pseudoElement: "::after" })); }
  for (const shelf of shelves) moving.push(shelf.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, pseudoElement: "::before" }));
  await Promise.allSettled(moving.map((a) => a.finished));
  end();
}
