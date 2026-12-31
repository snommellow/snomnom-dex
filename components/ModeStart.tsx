"use client";

// The first thing anybody is asked: Adventure or Creative.
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { playBook } from "@/lib/bookSounds";
import { homePicture } from "@/lib/menuIcons";
import { playMode, PLAYS, type Play } from "@/lib/playMode";
import { Land } from "./Land";
import { leave } from "./leave";
import styles from "./ModeStart.module.css";

export default function ModeStart() {
  const open = useSyncExternalStore(playMode.subscribe, playMode.open, playMode.unknown);
  return open ? <Choice /> : null;
}
function Choice() {
  const ref = useRef<HTMLDialogElement>(null), [picked, setPicked] = useState<Play | null>(null), [failed, setFailed] = useState(false);
  useEffect(() => { const d = ref.current!; d.showModal(); d.focus({ preventScroll: true }); return () => d.close(); }, []);
  const pick = async (play: Play) => {
    if (picked) return;
    playBook("catch");
    setFailed(false);
    setPicked(play);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, [fine] = await Promise.all([playMode.set(play), new Promise((r) => setTimeout(r, calm ? 0 : 620))]);
    if (!fine) { setPicked(null); setFailed(true); return; }
    leave(ref.current, playMode.done);
  };
  return (
    <dialog ref={ref} className={styles.ask} aria-labelledby="how" tabIndex={-1} onCancel={(e) => { e.preventDefault(); if (!picked) leave(ref.current, playMode.skip); }}>
      <h2 id="how">How do you want to play?</h2>
      <div className={styles.both} data-picked={picked ?? undefined}>
        {(Object.keys(PLAYS) as Play[]).map((key) => { const it = PLAYS[key]; return (
          <button key={key} data-on={picked === key || undefined} style={{ "--p": it.color } as CSSProperties} onClick={() => void pick(key)}>
            <Land className={styles.land} region={it.land} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.host} src={homePicture(it.host)} alt="" draggable={false} />
            <span><b>{it.name}</b>{it.line}</span>
          </button>
        ); })}
      </div>
      <p role="status">{failed ? "That didn’t load. Try again." : "You can switch any time in the settings, and each keeps its own binder."}</p>
    </dialog>
  );
}
