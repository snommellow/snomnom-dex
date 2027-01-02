/** What fills the screen is one page: a finger or a wheel on it never moves the page under it. An iPhone does that even under a window,
 *  and then its bars come and go as well. What can be scrolled in the window itself still can, also in one that lies over it. */
export function stayPut(above: HTMLElement): () => void {
  const stop = new AbortController(), more = (v: string) => v === "auto" || v === "scroll";
  const scrolls = (from: EventTarget | null) => {
    for (let el = from instanceof Element ? from : null; el; el = el.parentElement) {
      const high = el.scrollHeight > el.clientHeight + 1, wide = el.scrollWidth > el.clientWidth + 1;
      if (high || wide) { const css = getComputedStyle(el); if ((high && more(css.overflowY)) || (wide && more(css.overflowX))) return true; }
      if (el === above) return false;
    }
    return false;
  };
  // Looked up once for each touch, not at every move of it.
  let free = false;
  const on = { signal: stop.signal, passive: true }, hold = { signal: stop.signal, passive: false };
  above.addEventListener("touchstart", (e) => { free = e.touches.length > 1 || scrolls(e.target); }, on);
  above.addEventListener("touchmove", (e) => { if (!free && e.cancelable) e.preventDefault(); }, hold);
  above.addEventListener("wheel", (e) => { if (!e.ctrlKey && e.cancelable && !scrolls(e.target)) e.preventDefault(); }, hold);
  return () => stop.abort();
}
