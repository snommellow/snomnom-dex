"use client";

// On phones a swipe to the side goes to the tab on that side, wherever there are tabs: a list of them only has to say `data-swipe`.
// Books, cards and pulls turn their own pages that way, and say nothing.
import { useEffect } from "react";

const PHONE = "(max-width: 760px) and (pointer: coarse)";
/** What a finger moves to the side itself. */
const TAKEN = "input, textarea, select, canvas, [contenteditable], [data-no-swipe], [popover], [role=slider], [role=menu], [role=listbox]";

/** Whether something between here and there can be moved sideways by a finger. */
function slides(el: Element | null, end: Element | null) {
  for (; el && el !== end && el !== document.body; el = el.parentElement) {
    const { overflowX, touchAction } = getComputedStyle(el);
    if (touchAction === "none" || touchAction === "pan-y") return true;
    if (el.scrollWidth > el.clientWidth + 2 && (overflowX === "auto" || overflowX === "scroll")) return true;
  }
  return false;
}
/** The tabs of the window one is in, or of the page. */
function tabsFor(el: Element) {
  const room = el.closest("dialog[open], [data-desk]");
  return [...(room ?? document).querySelectorAll<HTMLElement>("[data-swipe]")].find((t) => t.closest("dialog, [data-desk]") === room && t.offsetWidth > 0 && !t.closest("[inert]"));
}
function goTo(tabs: HTMLElement, by: 1 | -1) {
  const all = [...tabs.querySelectorAll<HTMLButtonElement>("button")];
  // Where the tabs are turned by an arrow on either side, it is that one.
  if (tabs.dataset.swipe === "arrows") return all.at(by > 0 ? -1 : 0)?.click();
  const at = all.findIndex((b) => b.matches("[aria-current], [aria-selected=true], [aria-pressed=true]")), next = at < 0 ? undefined : all[at + by];
  if (next && !next.disabled) next.click();
}

export default function SwipeTabs() {
  useEffect(() => {
    let from: { x: number; y: number; t: number; el: Element } | null = null;
    const down = (e: TouchEvent) => {
      const [f] = e.touches, el = e.target as Element;
      // The very edge belongs to the browser: there it goes back a page.
      from = e.touches.length > 1 || !matchMedia(PHONE).matches || f.clientX < 24 || f.clientX > innerWidth - 24 || (visualViewport?.scale ?? 1) > 1.05 || el.closest(TAKEN) ? null : { x: f.clientX, y: f.clientY, t: e.timeStamp, el };
    };
    const up = (e: TouchEvent) => {
      const was = from, [f] = e.changedTouches;
      from = null;
      if (!was || !f) return;
      const x = f.clientX - was.x, y = f.clientY - was.y;
      if (Math.abs(x) < 56 || Math.abs(x) < Math.abs(y) * 1.8 || e.timeStamp - was.t > 700 || !was.el.isConnected) return;
      const tabs = tabsFor(was.el);
      if (tabs && !slides(was.el, was.el.closest("dialog[open], [data-desk]"))) goTo(tabs, x < 0 ? 1 : -1);
    };
    const off = () => { from = null; };
    document.addEventListener("touchstart", down, { passive: true });
    document.addEventListener("touchend", up, { passive: true });
    document.addEventListener("touchcancel", off, { passive: true });
    return () => { document.removeEventListener("touchstart", down); document.removeEventListener("touchend", up); document.removeEventListener("touchcancel", off); };
  }, []);
  return null;
}
