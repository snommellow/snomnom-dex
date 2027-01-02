// What is left of the packs goes by in about a second, however many there are: card after card flies off to either side, faster and faster.
// All of it is drawn on one canvas, so that a phone keeps up with forty packs as well as with two.
import type { ShownCard } from "@/lib/tcgSets";
import { tierOf } from "@/lib/openPack";
import { BACK } from "./flyCard";

/** So long all of it takes, one card's way off, and so many go by at most: more could not be told apart. */
const ALL = 740, WAY = 240, MOST = 36;
/** One that goes by, and out of which pack it is. */
export interface Passing { src: string; pack: number }

/** Those that are seen going by: a few of every pack, its best one last. */
export function passing(packs: ShownCard[][], from = 0): Passing[] {
  const left = packs.slice(from), each = Math.max(1, Math.floor(MOST / Math.max(1, left.length))), every = Math.max(1, Math.ceil(left.length / MOST));
  return left.flatMap((p, i) => (i % every ? [] : p.toSorted((a, b) => tierOf(a.rare) - tierOf(b.rare)).slice(-each).map((c) => ({ src: c.thumb || c.url || BACK, pack: from + i }))));
}
const pictures = new Map<string, HTMLImageElement>();
const picture = (src: string) => { let it = pictures.get(src); if (!it) { it = new Image(); it.src = src; pictures.set(src, it); } return it; };
/** On their way ahead, so that none goes by empty. */
export function fetchPassing(list: Passing[]) { pictures.clear(); picture(BACK); for (const p of list) picture(p.src).decode().catch(() => {}); }

/** They fly off from `box`. Says which pack it is at; done when the last one is gone. */
export function rush(host: HTMLElement, box: { left: number; top: number; width: number; height: number }, list: Passing[], onPack: (pack: number) => void): Promise<() => void> {
  const canvas = document.createElement("canvas"), g = canvas.getContext("2d"), w = innerWidth, h = innerHeight, dpr = Math.min(2, devicePixelRatio);
  canvas.width = w * dpr; canvas.height = h * dpr;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:20;pointer-events:none";
  const off = () => canvas.remove(), n = list.length;
  if (!g || !n) return Promise.resolve(off);
  host.append(canvas);
  const start = list.map((_, i) => (i / n) ** .72 * (ALL - WAY)), cx = box.left + box.width / 2, cy = box.top + box.height / 2, far = w / 2 + box.width, back = picture(BACK);
  const put = (src: string, x: number, y: number, turn: number) => {
    const img = picture(src), it = img.complete && img.naturalWidth ? img : back;
    g.setTransform(dpr, 0, 0, dpr, (cx + x) * dpr, (cy + y) * dpr); g.rotate(turn);
    g.beginPath(); g.roundRect(-box.width / 2, -box.height / 2, box.width, box.height, box.width * .045); g.save(); g.clip();
    if (it.naturalWidth) g.drawImage(it, -box.width / 2, -box.height / 2, box.width, box.height);
    g.restore();
  };
  return new Promise((done) => {
    let from = 0, pack = -1;
    const draw = (now: number) => {
      from ||= now;
      const t = now - from, top = start.findIndex((s) => s > t), at = top < 0 ? n : top;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
      if (at < n) put(list[at].src, 0, 0, 0);
      for (let i = at - 1; i >= 0; i--) {
        const p = (t - start[i]) / WAY, side = i % 2 ? -1 : 1;
        if (p < 1) put(list[i].src, side * far * p ** 1.25, Math.sin(i * 2.4) * 60 * p, side * .55 * p);
      }
      const is = list[Math.min(at, n - 1)].pack;
      if (is !== pack) { pack = is; onPack(is); }
      if (t < ALL) requestAnimationFrame(draw); else done(off);
    };
    requestAnimationFrame(draw);
  });
}
