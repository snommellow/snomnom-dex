"use client";

// The two saves of the binder, one for each way to play.
import { useState } from "react";
import { playBook } from "@/lib/bookSounds";
import { menuIcon } from "@/lib/menuIcons";
import { playMode, PLAYS, type Play } from "@/lib/playMode";
import { goOff } from "./leave";
import { usePrices } from "./usePrices";
import styles from "./AccountSwitch.module.css";

export default function AccountSwitch() {
  const { mode } = usePrices(), [picked, setPicked] = useState<Play | null>(null), [failed, setFailed] = useState(false), at = picked ?? (mode.coins ? "adventure" : "creative");
  const go = async (play: Play) => {
    if (play === at || picked) return;
    playBook("slide");
    setFailed(false);
    setPicked(play);
    const main = () => document.querySelector("main"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = await playMode.set(play, (change) => goOff(main(), () => { change(); if (!calm) requestAnimationFrame(() => main()?.animate([{ opacity: 0, transform: "translateY(3vh)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.2, .8, .3, 1)" })); }));
    setFailed(!fine);
    setPicked(null);
  };
  return (
    <div className={styles.switch} role="group" aria-label="Whose binder" data-at={at} data-failed={failed || undefined}>
      {(Object.keys(PLAYS) as Play[]).map((key) => (
        <button key={key} aria-pressed={at === key} title={`${PLAYS[key].name} binder`} onClick={() => void go(key)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={menuIcon(PLAYS[key].host)} alt="" draggable={false} /><span>{PLAYS[key].name}</span>
        </button>
      ))}
      {failed && <p role="status">That didn’t load. Try again.</p>}
    </div>
  );
}
