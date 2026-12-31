"use client";

// The picture of the card on top, out of focus, behind everything. A new one only comes once it is loaded and the last one has come in
// completely, however fast the cards are thrown: then there is never a jump. Those in between are left out.
import { useEffect, useEffectEvent, useRef, useState } from "react";

interface Layer { key: number; src: string; off?: boolean }
export default function Room({ src, art }: { src?: string; /** A picture that fills all of it, for the very best. */ art?: string }) {
  const [layers, setLayers] = useState<Layer[]>([]), [fills, setFills] = useState<Layer[]>([]), busy = useRef(false), wanted = useRef<string>(undefined), shown = useRef<string>(undefined), key = useRef(0);
  const come = () => {
    const url = wanted.current;
    if (busy.current || url === shown.current) return;
    if (!url) { shown.current = undefined; return setLayers([]); }
    busy.current = true;
    const img = new Image();
    img.src = url;
    const there = () => {
      // Another one is on top by now.
      if (wanted.current !== url) { busy.current = false; return come(); }
      shown.current = url;
      setLayers((l) => [...l, { key: ++key.current, src: url }]);
    };
    img.decode().then(there, () => { busy.current = false; shown.current = url; });
  };
  const change = useEffectEvent((next?: string) => { wanted.current = next; come(); });
  useEffect(() => { change(src); }, [src]);
  const fill = useEffectEvent((next?: string) => setFills((l) => [...l.map((x) => ({ ...x, off: true })), ...(next ? [{ key: ++key.current, src: next }] : [])]));
  useEffect(() => { const t = setTimeout(() => fill(art), 0); return () => clearTimeout(t); }, [art]);
  return (
    <>
      {layers.map((s) => <i key={s.key} data-new style={{ backgroundImage: `url("${s.src}")` }} onAnimationEnd={() => { busy.current = false; setLayers((l) => l.filter((x) => x.key >= s.key)); come(); }} />)}
      {fills.map((s) => <b key={s.key} data-off={s.off || undefined} style={{ backgroundImage: `url("${s.src}")` }} onTransitionEnd={() => { if (s.off) setFills((l) => l.filter((x) => x.key !== s.key)); }} />)}
    </>
  );
}
