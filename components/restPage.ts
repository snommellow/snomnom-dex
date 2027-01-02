/** The page under what covers all of it: thousands of covers that nobody sees, and yet each card that lands above them had the browser
 *  look at every one again. Set aside, it is there as before, as high and scrolled as far, only not worked out. What is given back wakes it. */
export function restPage(above: HTMLElement): () => void {
  const pages = [...document.querySelectorAll<HTMLElement>("main")].filter((m) => !m.contains(above) && !m.style.contentVisibility).map((el) => ({ el, high: el.offsetHeight }));
  for (const { el, high } of pages) Object.assign(el.style, { boxSizing: "border-box", height: `${high}px`, contentVisibility: "hidden" });
  return () => { for (const { el } of pages.splice(0)) Object.assign(el.style, { boxSizing: "", height: "", contentVisibility: "" }); };
}
