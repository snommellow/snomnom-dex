"use client";

import { useEffect, useRef, useState } from "react";
import type { Stage } from "@/lib/modelStage";
import { modelUrl, type ModelFile } from "@/lib/models";
import styles from "./SpritesPage.module.css";

const DECODER = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/draco/`;

/** A Pokémon to turn around by hand. What draws it is only fetched here. */
export default function Model3D({ file, name, back, onBy }: { file: ModelFile; name: string; back: boolean; onBy: (by?: string) => void }) {
  const host = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null), side = useRef(back), says = useRef(onBy);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [share, setShare] = useState(0), [tried, setTried] = useState(0), [turned, setTurned] = useState(false);
  const [path, bytes] = file;
  useEffect(() => { says.current = onBy; });
  useEffect(() => {
    let gone = false;
    import("@/lib/modelStage").then(({ stageModel }) => {
      if (gone || !host.current) return;
      stage.current = stageModel(host.current, {
        url: modelUrl([path, bytes]), decoder: DECODER, weight: bytes, angle: side.current ? Math.PI : 0, calm: matchMedia("(prefers-reduced-motion: reduce)").matches,
        onProgress: setShare, onReady: (by) => { setState("ready"); says.current(by); }, onError: () => setState("failed"), onTurned: () => setTurned(true),
      });
    }).catch(() => { if (!gone) setState("failed"); });
    return () => { gone = true; stage.current?.dispose(); stage.current = null; };
  }, [path, bytes, tried]);
  useEffect(() => {
    if (side.current === back) return;
    side.current = back;
    stage.current?.face(back ? Math.PI : 0);
  }, [back]);
  return (
    <>
      <div
        ref={host} className={styles.model} data-here={state === "ready" || undefined} role="group" tabIndex={state === "ready" ? 0 : -1}
        aria-label={`${name} in 3D. Drag it, or use the arrow keys, to turn it.`}
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault(); e.stopPropagation();
          setTurned(true);
          stage.current?.turn(e.key === "ArrowLeft" ? -0.5 : 0.5);
        }}
      />
      {state === "loading" && <span className={styles.wait} role="status" aria-label="Loading the 3D model"><small>{Math.round(share * 100)}%</small></span>}
      {state === "ready" && !turned && <p className={styles.hint} aria-hidden>Drag to turn</p>}
      {state === "failed" && <div className={styles.failed} role="alert"><p>The 3D model didn’t load.</p><button onClick={() => { host.current?.focus(); setState("loading"); setShare(0); setTried((n) => n + 1); }}>Try again</button></div>}
    </>
  );
}
