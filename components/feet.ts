/** How much of a picture is empty below what stands in it, from 0 to 1. Each is only looked at once. */
const known = new Map<string, number>();
function emptyBelow(img: HTMLImageElement): number {
  const had = known.get(img.currentSrc);
  if (had !== undefined) return had;
  const w = 128, h = Math.max(1, Math.round((w * img.naturalHeight) / Math.max(1, img.naturalWidth))), canvas = new OffscreenCanvas(w, h), pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen) return 0;
  pen.drawImage(img, 0, 0, w, h);
  let y = h;
  try {
    const { data } = pen.getImageData(0, 0, w, h);
    const full = (row: number) => { let n = 0; for (let x = 0; x < w; x++) if (data[(row * w + x) * 4 + 3] > 90) n++; return n > 0; };
    while (y > 0 && !full(y - 1)) y--;
  } catch { return 0; } // It may not be looked into: then it stays as it is.
  const empty = y ? 1 - y / h : 0;
  known.set(img.currentSrc, empty);
  return empty;
}
/** Sets it down on what it stands on. Only those that fly stay in the air, when they are shown flying and not just sitting there. */
export function setDown(img: HTMLImageElement, flies: boolean) {
  const empty = emptyBelow(img);
  img.style.position = "relative";
  // The picture lies in its box as large as it can, at the bottom.
  const put = () => { const high = Math.min(img.offsetHeight, (img.offsetWidth * img.naturalHeight) / Math.max(1, img.naturalWidth)); img.style.top = flies && empty > .1 ? "" : `${(empty * high).toFixed(1)}px`; };
  put();
  new ResizeObserver(put).observe(img);
}
