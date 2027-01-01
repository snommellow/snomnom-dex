"use client";

// The bag as its game drew it, with the pocket open that one is in. It moves as it did there: in the Advance's games it shakes when the arrow goes on
// to the next thing, hops when the pocket changes, and FireRed shuts it for a moment before the next flap comes down. In Black and White a pouch first gets its colour and then opens. Later ones only light up another part.
import { useEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import { bagDots, BAG_ART, inSpot, partAt, type BagArt, type Pocket } from "@/lib/bagArt";

const known = new Map<string, Promise<ImageData | undefined>>();
const picture = (art: BagArt) => {
  const had = known.get(art.src) ?? new Promise<ImageData | undefined>((done) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.referrerPolicy = "no-referrer";
    img.onload = () => { const pen = new OffscreenCanvas(img.naturalWidth, img.naturalHeight).getContext("2d", { willReadFrequently: true })!; pen.drawImage(img, 0, 0); done(pen.getImageData(0, 0, img.naturalWidth, img.naturalHeight)); };
    img.onerror = () => { known.delete(art.src); done(undefined); };
    img.src = art.src;
  });
  known.set(art.src, had);
  return had;
};
const FRAME = 1000 / 60;

export default function BagDrawing({ look, pocket, thing, className, onPick }: { /** It was pressed: on the part of a pocket, or only somewhere. */ onPick: (pocket?: Pocket) => void; look: string; pocket: Pocket; /** What the arrow is at. */ thing?: string; className: string }) {
  const ref = useRef<HTMLCanvasElement>(null), was = useRef({ look: "", pocket: "", thing: "" }), dots = useRef<ImageData>(undefined), art = BAG_ART[look];
  useEffect(() => {
    const before = was.current, here = ref.current;
    if (!here) return;
    let gone = false, timer: ReturnType<typeof setTimeout>;
    const same = before.look === look, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, soft = look === "RS" || look === "FRLG" || !!art.half, dot = here.clientHeight / art.h;
    void picture(art).then((all) => {
      if (gone || !all) return;
      dots.current = all;
      // Only what was really seen counts as what was there before.
      was.current = { look, pocket, thing: thing ?? "" };
      const show = (open?: Pocket, half?: boolean) => { here.getContext("2d")!.putImageData(new ImageData(bagDots(art, all, open, half), art.w, art.h), 0, 0); here.dataset.here = ""; };
      if (!same || calm || !soft) return show(pocket);
      if (art.half) {
        // First it has its colour, then it opens.
        if (before.pocket === pocket) return show(pocket);
        show(pocket, true); timer = setTimeout(() => show(pocket), 6 * FRAME);
      } else if (before.pocket !== pocket) {
        if (look === "FRLG") { show(); timer = setTimeout(() => show(pocket), 5 * FRAME); } else show(pocket);
        here.animate([5, 4, 3, 2, 1, 0].map((y) => ({ translate: `0 ${-y * dot}px`, easing: "steps(1)" })), { duration: 6 * FRAME });
      } else if (before.thing !== (thing ?? "")) {
        show(pocket);
        here.animate([{ rotate: "0deg", offset: 0 }, { rotate: "-5deg", offset: .17 }, { rotate: "5deg", offset: .5 }, { rotate: "-5deg", offset: .83 }, { rotate: "0deg", offset: 1 }], { duration: 12 * FRAME });
      }
    });
    return () => { gone = true; clearTimeout(timer); };
  }, [art, look, pocket, thing]);
  const press = (e: MouseEvent) => {
    const b = ref.current!.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * art.w, y = (e.clientY - b.top) / b.height * art.h;
    const part = e.detail && dots.current ? partAt(art, dots.current, Math.floor(x), Math.floor(y)) : undefined;
    if (part !== undefined) return onPick(part || pocket);
    onPick(e.detail && art.spots ? (Object.keys(art.spots) as Pocket[]).find((p) => inSpot(art.spots![p], x, y)) ?? pocket : undefined);
  };
  return <button className={className} style={{ "--h": art.h, "--w": art.w } as CSSProperties} data-press="swap" aria-label="Bag, to the next pocket" onClick={press}><canvas ref={ref} key={look} width={art.w} height={art.h} /></button>;
}
