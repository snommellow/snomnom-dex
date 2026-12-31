import { useEffect, useState } from "react";

// Where the picture really is inside its see-through margins, as shares of the whole, plus its shape.
export interface Trim { x: number; y: number; w: number; h: number; aspect: number }
const known = new Map<string, Trim>();

function measure(img: HTMLImageElement): Trim {
  const W = 120, H = Math.max(1, Math.round((W * img.naturalHeight) / img.naturalWidth));
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, W, H);
  const { data } = ctx.getImageData(0, 0, W, H);
  let left = W, right = -1, top = H, bottom = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (data[(y * W + x) * 4 + 3] < 40) continue;
    left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  if (right < 0) throw new Error("empty picture");
  const w = right - left + 1, h = bottom - top + 1;
  return { x: left / W, y: top / H, w: w / W, h: h / H, aspect: w / h };
}

export function useTrimmed(url: string | null): Trim | null {
  const [, redraw] = useState(0);
  useEffect(() => {
    if (!url || known.has(url)) return;
    let gone = false;
    const done = (trim: Trim) => { known.set(url, trim); if (!gone) redraw((n) => n + 1); };
    const whole = (img: HTMLImageElement) => done({ x: 0, y: 0, w: 1, h: 1, aspect: img.naturalWidth / img.naturalHeight || 1 });
    const load = (readable: boolean) => {
      const img = new Image();
      // Pictures from a site that doesn't let us read them are used whole.
      if (readable) img.crossOrigin = "anonymous";
      img.referrerPolicy = "no-referrer";
      img.onload = () => { try { done(measure(img)); } catch { whole(img); } };
      img.onerror = () => { if (readable) load(false); else whole(img); };
      img.src = url;
    };
    load(url.includes("githubusercontent"));
    return () => { gone = true; };
  }, [url]);
  return (url && known.get(url)) || null;
}
