"use client";

import { useEffect, useRef, useState } from "react";
import type { Nature } from "@/lib/characters";
import type { Mascot } from "@/lib/mascot";
import { cryUrl } from "@/lib/typeWorlds";
import Creature from "./Creature";
import { setDown } from "./feet";
import GameText from "./GameText";
import { playCry } from "./play/cries";
import styles from "./PackShop.module.css";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** How each carries itself when it speaks. */
const MOVES: Record<Nature, [Keyframe[], number]> = {
  sleepy: [[{ transform: "none" }, { transform: "scale(1.04, .93)", offset: .55 }, { transform: "none" }], 1300], shy: [[{ transform: "none" }, { transform: "translateX(-9px) scale(.95)" }, { transform: "translateX(-7px) scale(.95)" }, { transform: "none" }], 800],
  fierce: [[{ transform: "none" }, { transform: "scale(1.09) translateX(-4px)" }, { transform: "scale(1.09) translateX(4px)" }, { transform: "scale(1.07) translateX(-3px)" }, { transform: "none" }], 420], proud: [[{ transform: "none" }, { transform: "scale(.99, 1.06)", offset: .4 }, { transform: "scale(.99, 1.06)", offset: .7 }, { transform: "none" }], 950],
  gentle: [[{ transform: "none" }, { transform: "rotate(-3deg)" }, { transform: "rotate(3deg)" }, { transform: "none" }], 900], playful: [[{ transform: "scale(1.05, .93)" }, { transform: "translateY(-24px) scale(.97, 1.04)" }, { transform: "scale(1.05, .94)" }, { transform: "translateY(-14px)" }, { transform: "none" }], 640],
  hungry: [[{ transform: "none" }, { transform: "scale(1.05, .95)" }, { transform: "none" }, { transform: "scale(1.05, .95)" }, { transform: "none" }], 560], naughty: [[{ transform: "none" }, { transform: "rotate(-5deg) translateX(-5px)" }, { transform: "rotate(4deg) translateX(5px)" }, { transform: "rotate(-3deg)" }, { transform: "none" }], 620],
  calm: [[{ transform: "none" }, { transform: "translateY(-6px)" }, { transform: "none" }], 1200],
};
/** The Pokémon of the set, behind the counter. It moves in its own way when `line` changes, and says the next thing when it is tapped. */
export default function Shopkeeper({ who, mood, sprite, line, flies, onTap }: { flies: boolean; who: Mascot; mood: Nature; /** As it was in the game of the time. */ sprite?: string; line: string; onTap: () => void }) {
  const it = useRef<HTMLSpanElement>(null), said = useRef(line), [here, setHere] = useState(false), [none, setNone] = useState(false), old = none ? undefined : sprite;
  useEffect(() => {
    if (said.current === line) return;
    said.current = line;
    if (!still()) it.current?.animate(MOVES[mood][0], { duration: MOVES[mood][1], easing: "ease-in-out" });
  }, [line, mood]);
  return (
    <div className={styles.keeper} data-here={here || undefined}>
      <p className={styles.says} role="status"><GameText text={line} /></p>
      <button onClick={() => { playCry(cryUrl(`/${who.look}.png`, who.id)); onTap(); }} aria-label={`${who.name}, who minds the shop`}>
        <span ref={it}>{/* eslint-disable-next-line @next/next/no-img-element */}
          {old ? <img key={old} src={old} alt="" data-old={old.endsWith(".gif") ? "moves" : ""} crossOrigin="anonymous" onLoad={(e) => { setDown(e.currentTarget, flies); setHere(true); }} onError={() => setNone(true)} /> : <Creature key={who.look} who={who} flies={flies} onHere={() => setHere(true)} />}</span>
      </button>
    </div>
  );
}
