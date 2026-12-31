import type { Place } from "./movies/engine";

/** Where it lies, to the whole dot of the screen: the page draws what lies still that way too, and half a dot more or less shows. */
export const placeOf = (b: DOMRect | undefined): Place | undefined => {
  if (!b?.width) return undefined;
  const dot = (v: number) => Math.round(v * devicePixelRatio) / devicePixelRatio, l = dot(b.left), r = dot(b.right), t = dot(b.top), d = dot(b.bottom);
  return { x: (l + r) / 2, y: (t + d) / 2, w: r - l, h: d - t };
};
/** The shadow that the card has where it lies: without it, it would come all at once when the card is back. */
export const shadowOf = (place: HTMLElement | null | undefined): string => {
  for (let it: Element | null | undefined = place?.querySelector("img"); it && place?.contains(it); it = it.parentElement) { const { boxShadow } = getComputedStyle(it); if (boxShadow && boxShadow !== "none") return boxShadow; }
  return "";
};
/** The card as the page itself shows it: the same picture with the same shadow, as large as it will lie there, so that nothing changes when it takes its place again. */
export function twin(src: string, box: Place, shadow = "") {
  const img = new Image(); img.src = src; img.alt = "";
  img.style.cssText = `position: absolute; left: 0; top: 0; width: ${box.w}px; height: ${box.h}px; max-width: none; object-fit: fill; border-radius: 4.5% / 3.2%; transform-origin: 0 0; z-index: 4; opacity: 0; pointer-events: none;`; img.style.boxShadow = shadow;
  return { img, put: (at: Place, seen: number) => { img.style.transform = `translate(${at.x - at.w / 2}px, ${at.y - at.h / 2}px) scale(${at.w / box.w}, ${at.h / box.h})`; img.style.opacity = String(seen); } };
}
