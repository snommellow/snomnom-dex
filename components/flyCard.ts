// A card taken out of a list: it is pulled up out of its place, flicked over once between the fingers on its way, and comes to
// rest in the big place, still rocking a little, while the one that lay there goes back to where it came from.
import { useLayoutEffect } from "react";
import { flushSync } from "react-dom";
import { playBook } from "@/lib/bookSounds";

/** The back every card has. */
export const BACK = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/card-back.webp`;
let hurry: (() => void) | undefined;
/** The small picture that was taken up last. */
let lastTaken: HTMLImageElement | undefined;

/** The sleeve a card is in, to go along with it: once for each side, as it turns over on its way. */
const sleeveOf = (el?: Element | null) => { const it = el?.querySelector<HTMLElement>("[data-plastic][data-on]"); return it ? [1, -1].map((z) => { const s = it.cloneNode() as HTMLElement; s.style.cssText = `animation:none;transition:none;visibility:visible;transform:translateZ(${z}px)`; return s; }) : []; };

/** The big card, with what lies on it. */
const show = (place: HTMLElement, on: boolean) => { for (const el of [place, place.parentElement?.querySelector<HTMLElement>("[data-over]")]) if (el) el.style.visibility = on ? "" : "hidden"; };

const inSight = (box: DOMRect) => box.width > 0 && box.bottom > 0 && box.top < innerHeight;
const face = (src: string, turned = false) => {
  const img = document.createElement("img");
  img.src = src;
  img.alt = "";
  img.decoding = "sync";
  img.style.cssText = `position:absolute;inset:0;width:100%;height:100%;object-fit:fill;border-radius:4.5% / 3.2%;background:#3d3759;backface-visibility:hidden;${turned ? "transform:rotateY(180deg);background:#24489a;" : ""}`;
  return img;
};

/** `change` shows the card that was picked. `big` finds the place it lands in, and `from` is its small picture.
 * `home` is the small picture of the card that lies there now, if it has one in sight. `color` is what flares up under it. */
export function flyCard({ from, big, home, change, color = "#ffd21f", host = document.body }: {
  from: HTMLElement; big: () => HTMLElement | null | undefined; home?: HTMLElement | null; change: () => void; color?: string; host?: HTMLElement | (() => HTMLElement);
}) {
  hurry?.();
  const start = from.getBoundingClientRect(), picture = from.querySelector("img") ?? (from as HTMLImageElement);
  const lying = home === from ? null : big(), old = lying?.getBoundingClientRect(), oldPicture = lying?.querySelector("img")?.currentSrc;
  if (picture.dataset.card) lastTaken = picture;
  const back = home && home !== from ? home.getBoundingClientRect() : null;
  flushSync(change);
  const place = big();
  if (!place || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const end = place.getBoundingClientRect();
  if (!end.width || !inSight(start)) return;
  playBook("cardUp");

  const layer = document.createElement("div"), stop = new AbortController(), moving: Animation[] = [];
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;z-index:2000;pointer-events:none;overflow:hidden;isolation:isolate";
  (typeof host === "function" ? host() : host).append(layer);
  const run = (el: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => { const a = el.animate(frames, { fill: "both", ...options }); moving.push(a); return a; };
  const at = (box: DOMRect, more = "") => `translate(${box.left + box.width / 2 - end.width / 2}px, ${box.top + box.height / 2 - end.height / 2}px) ${more} scale(${box.width / end.width})`;
  const sheet = (...faces: HTMLElement[]) => {
    const el = document.createElement("div");
    el.style.cssText = `position:absolute;left:0;top:0;width:${end.width}px;height:${end.height}px;transform-style:preserve-3d;will-change:transform`;
    el.append(...faces);
    layer.append(el);
    return el;
  };
  show(place, false);
  const over = () => {
    if (hurry !== over) return;
    hurry = undefined;
    stop.abort();
    show(place, true);
    moving.forEach((a) => a.cancel());
    layer.remove();
  };
  hurry = over;
  addEventListener("resize", over, { signal: stop.signal });

  // The one that lay there goes under, back to its place in the list, or away when that is out of sight.
  if (old && oldPicture && old.width) {
    const gone = sheet(face(oldPicture));
    const to = back && inSight(back) ? { transform: at(back), opacity: 1 } : { transform: `${at(old)} translateY(60px) scale(.8)`, opacity: 0 };
    run(gone, [{ transform: at(old), opacity: 1 }, to], { duration: 380, easing: "cubic-bezier(.5, 0, .2, 1)" });
    if (back && inSight(back)) run(gone, [{ opacity: 1 }, { opacity: 0 }], { delay: 370, duration: 90 });
  }

  // The small picture sets off. The sharp one comes over it on the way, as soon as it is there, so nothing changes when it has landed.
  const sharp = face(place.querySelector("img")?.src ?? ""), front = document.createElement("div");
  front.style.cssText = "position:absolute;inset:0;backface-visibility:hidden";
  sharp.style.opacity = "0";
  sharp.style.transition = "opacity .16s linear";
  front.append(face(picture.currentSrc || picture.src), sharp);
  const ready = sharp.decode().then(() => { sharp.style.opacity = "1"; return new Promise<void>((r) => setTimeout(r, 170)); }).catch(() => {});
  const card = sheet(front, face(BACK, true), ...sleeveOf(from));
  const way = end.left + end.width / 2 < start.left + start.width / 2 ? -1 : 1;
  // Its shadow is on the air around it: on the card itself it would press it flat.
  const air = document.createElement("div");
  air.style.cssText = "position:absolute;inset:0";
  card.replaceWith(air);
  air.append(card);
  run(air, [{ filter: "drop-shadow(0 3px 5px rgb(0 0 0 / .3))" }, { filter: "drop-shadow(0 52px 34px rgb(0 0 0 / .46))", offset: .42 }, { filter: "drop-shadow(0 14px 15px rgb(0 0 0 / .42))", offset: .74 }, { filter: "drop-shadow(0 14px 15px rgb(0 0 0 / .42))" }], { duration: FLIGHT });
  const flight = run(card, wayOf(start, end, way).map((f) => ({ offset: f.at, transform: at(f.box, `perspective(1300px) rotateX(${f.lean}deg) rotateY(${f.turn}deg) rotateZ(${f.tilt}deg)`) })), { duration: FLIGHT });
  // It touches down before it has stopped rocking.
  playBook("cardLand", FLIGHT * LANDS - 45);
  setTimeout(() => {
    if (hurry !== over) return;
    // One band of light runs over it, and the air it pushed aside goes out round it.
    const light = document.createElement("div"), band = document.createElement("i"), puff = document.createElement("i"), spot = `position:absolute;left:${end.left}px;top:${end.top}px;width:${end.width}px;height:${end.height}px;border-radius:4.5% / 3.2%;`;
    light.style.cssText = `${spot}overflow:hidden;mix-blend-mode:screen`;
    band.style.cssText = "position:absolute;inset:-30% -60%;background:linear-gradient(112deg,transparent 40%,rgb(255 130 205 / .34) 45%,rgb(255 255 255 / .7) 50%,rgb(120 215 255 / .38) 55%,transparent 61%)";
    puff.style.cssText = `${spot}background:${color};filter:blur(22px)`;
    light.append(band);
    layer.prepend(puff);
    layer.append(light);
    run(puff, [{ opacity: .75, scale: ".94" }, { opacity: 0, scale: "1.16" }], { duration: 460, easing: "cubic-bezier(.1, .7, .3, 1)" });
    run(band, [{ transform: "translateX(-52%)" }, { transform: "translateX(52%)" }], { duration: FLIGHT * (1 - LANDS) + 180, easing: "ease-in-out" });
  }, FLIGHT * LANDS);
  flight.finished.then(() => {
    if (hurry !== over) return;
    // The real one lies there from here on, once it is as sharp.
    show(place, true);
    void Promise.race([ready, new Promise((r) => setTimeout(r, 2500))]).then(() => { air.remove(); setTimeout(over, 200); });
  }, () => {});
}

/** How long a card is on its way, and the part of it after which it is down and only rocks. */
const FLIGHT = 760, LANDS = 0.66;
const smooth = (t: number) => t * t * t * (t * (6 * t - 15) + 10);
/** Its places on the way: up out of the row, round in an arc nearer to the eye, and down with a little spring. */
export function wayOf(start: DOMRect, end: DOMRect, way: number): { at: number; box: DOMRect; turn: number; lean: number; tilt: number }[] {
  const mid = (b: DOMRect) => [b.left + b.width / 2, b.top + b.height / 2], [x0, y0] = mid(start), [x1, y1] = mid(end), N = 34;
  return Array.from({ length: N + 1 }, (_, i) => {
    const at = i / N, t = Math.min(1, at / LANDS), e = smooth(t), rest = Math.max(0, (at - LANDS) / (1 - LANDS)), rock = rest ? Math.exp(-4.2 * rest) * (1 - rest) : 0;
    // A tug upwards before it goes anywhere.
    const tug = Math.sin(Math.min(1, t / .3) * Math.PI) * (t < .3 ? 1 : 0), arc = Math.sin(Math.PI * e), near = 1 + .16 * arc + .02 * Math.sin(rest * 9) * rock;
    const w = (start.width + (end.width - start.width) * e) * near, h = (start.height + (end.height - start.height) * e) * near;
    const x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e - arc * (34 + Math.abs(x1 - x0) * .13) - tug * start.height * .16;
    return { at, box: new DOMRect(x - w / 2, y - h / 2, w, h), turn: way * 360 * smooth(Math.min(1, Math.max(0, (t - .16) / .84))) + way * 8 * Math.sin(rest * 11) * rock, lean: -16 * arc + 9 * Math.cos(rest * 10) * rock * (rest ? 1 : 0), tilt: way * (9 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (1 - t)) };
  });
}

/** Where a card has its place now: its small picture, marked with data-card, in the open book or else on the page. */
function homeOf(url: string): HTMLImageElement | undefined {
  // One that can be picked: not a picture that only waits to be needed, not one that is scenery, and not the one that is held up.
  const good = (el: HTMLElement) => { const pick = el.closest("button, [data-pile]"); return el.isConnected && !!pick && !pick.matches("[data-big]") && !el.closest("[data-big], [inert], [hidden]") && inSight(el.getBoundingClientRect()); };
  if (lastTaken?.dataset.card === url && good(lastTaken)) return lastTaken;
  return [...([...document.querySelectorAll("[role=dialog]")].at(-1) ?? document).querySelectorAll<HTMLImageElement>(`img[data-card="${CSS.escape(url)}"]`)].find(good);
}
/** While a card is held up, its place is empty, and its price waits with it. */
export function useAway(url: string) {
  useLayoutEffect(() => {
    const home = homeOf(url);
    if (!home) return;
    const tag = home.closest("button")?.querySelector<HTMLElement>("[data-corner]"), place = home.closest<HTMLElement>("[data-top]") ?? home, sleeve = home.closest("button")?.querySelector<HTMLElement>("[data-plastic]");
    place.style.visibility = "hidden";
    // Of a pile the others go too: the next one would be seen behind it, and known too soon.
    const pile = home.closest<HTMLElement>("[data-pile]"), fade = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 160, out = pile?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fade, fill: "forwards" });
    out?.finished.then(() => { pile!.style.visibility = "hidden"; }, () => {});
    if (sleeve) sleeve.style.visibility = "hidden";
    if (tag) tag.style.visibility = "hidden";
    return () => {
      out?.cancel();
      if (pile) pile.style.visibility = "";
      place.style.visibility = "";
      if (sleeve) sleeve.style.visibility = "";
      if (!tag) return;
      tag.style.visibility = "";
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) tag.animate([{ opacity: 0, scale: ".7" }, { opacity: 1, scale: "1" }], { duration: 180, easing: "cubic-bezier(.2, .9, .3, 1.2)" });
    };
  }, [url]);
}

/** The size it has there, not that of the room it takes up when it is turned. */
const flat = (el: HTMLElement, lies: HTMLElement) => { const b = el.getBoundingClientRect(), w = lies.offsetWidth, h = lies.offsetHeight; return new DOMRect(b.left + b.width / 2 - w / 2, b.top + b.height / 2 - h / 2, w, h); };
/** Puts a card that is held up in a dialog back in its place, and then closes that. */
export function putBack(dialog: HTMLElement, url: string, close: () => void) {
  if (dialog.dataset.leaving !== undefined) return;
  hurry?.();
  const place = dialog.querySelector<HTMLElement>("[data-big] > div > div"), picture = place?.querySelector("img");
  if (!place || !picture || matchMedia("(prefers-reduced-motion: reduce)").matches) return close();
  const start = place.getBoundingClientRect(), at = homeOf(url), lies = at?.closest<HTMLElement>("[data-floor] li"), home = at && (lies ? flat(at, lies) : at.getBoundingClientRect());
  // On the floor it lies down, turned as it was.
  const floor = lies ? { lean: 54, turn: parseFloat(lies.style.getPropertyValue("--turn")) || 0 } : { lean: 0, turn: 0 };
  dialog.dataset.leaving = "";
  // Painted from the one that is up already: a new picture would have to be read first, and there would be nothing until then.
  const card = document.createElement("div"), paint = document.createElement("canvas"), dots = Math.min(2, devicePixelRatio || 1);
  paint.width = Math.round(start.width * dots); paint.height = Math.round(start.height * dots);
  paint.getContext("2d")?.drawImage(picture, 0, 0, paint.width, paint.height);
  paint.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border-radius:inherit";
  card.append(paint, ...sleeveOf(place.parentElement).slice(0, 1));
  card.style.cssText = `position:fixed;border-radius:4.5% / 3.2%;z-index:2000;left:${start.left}px;top:${start.top}px;width:${start.width}px;height:${start.height}px;pointer-events:none;box-shadow:0 14px 30px rgb(0 0 0 / .42)`;
  dialog.append(card);
  show(place, false);
  const to = (box: DOMRect, more = "") => `translate(${box.left + box.width / 2 - start.left - start.width / 2}px, ${box.top + box.height / 2 - start.top - start.height / 2}px) scale(${box.width / start.width}, ${box.height / start.height}) perspective(1500px) ${more}`;
  const down = home ? 600 : 240;
  playBook(home ? "unpocket" : "cardToss");
  if (home) playBook("pocket", down * .72);
  // What catches the light on the big one goes out under it, rather than all at once.
  show(place, true);
  card.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 70, fill: "backwards" }).finished.then(() => { show(place, false); }, () => {});
  const flight = card.animate(home
    ? wayBack(start, home).map((f) => ({ offset: f.at, transform: to(f.box, `rotateX(${f.lean + floor.lean * (1 - f.high)}deg) rotateY(${f.turn}deg) rotateZ(${f.tilt + floor.turn * (1 - f.high)}deg)`), boxShadow: `0 ${14 * f.high}px ${30 * f.high}px rgb(0 0 0 / ${.42 * f.high})` }))
    : [{ transform: "translateY(0) scale(1)", opacity: 1 }, { transform: "translateY(70px) scale(.8)", opacity: 0 }], { duration: down, easing: home ? "linear" : "ease-in", fill: "both" });
  // On the floor the real one comes up under it before it is gone, as the two never lie quite the same.
  flight.finished.then(() => { if (!lies) return flushSync(close); at!.style.visibility = ""; card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: "forwards" }).finished.then(() => flushSync(close), () => {}); }, () => {});
}
/** Its places on the way back: one single movement, down over its place and into it from above. It never stops on the way. */
export function wayBack(start: DOMRect, home: DOMRect): { at: number; box: DOMRect; turn: number; lean: number; tilt: number; high: number }[] {
  const mid = (b: DOMRect) => [b.left + b.width / 2, b.top + b.height / 2], [x0, y0] = mid(start), [x1, y1] = mid(home), N = 30, way = x1 < x0 ? -1 : 1;
  return Array.from({ length: N + 1 }, (_, i) => {
    const at = i / N, over = smooth(Math.min(1, at / .8)), e = smooth(at), arc = Math.sin(Math.PI * Math.min(1, at * 1.02)) ** 2;
    const near = 1 + .05 * arc, w = (start.width + (home.width - start.width) * over) * near, h = (start.height + (home.height - start.height) * over) * near;
    const x = x0 + (x1 - x0) * over, y = y0 + (y1 - y0) * over - Math.min(56, home.height * .3) * (over - e) * 2.4;
    return { at, box: new DOMRect(x - w / 2, y - h / 2, w, h), turn: way * 14 * arc, lean: -12 * arc, tilt: way * 3 * arc, high: 1 - smooth(Math.max(0, (at - .3) / .7)) };
  });
}
