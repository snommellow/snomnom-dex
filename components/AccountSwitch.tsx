"use client";

// The two ways to play, each with its own binder: in the bar, in a box of their own. On a phone only the one that is on has room, and a tap goes to the other.
import { useState } from "react";
import { Repeat } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { menuIcon } from "@/lib/menuIcons";
import { playMode, PLAYS, type Play } from "@/lib/playMode";
import { goOff } from "./leave";
import { usePrices } from "./usePrices";
import styles from "./AccountSwitch.module.css";

/** The wallet, the market and the gift come and go with it: what stays in the bar slides to its new place, and what is new comes up. */
function makeWay(nav: Element | null) {
  const all = () => (nav ? [...nav.querySelectorAll<HTMLElement>("ul, [data-mode]"), ...[...nav.parentElement!.children].filter((c): c is HTMLElement => c !== nav && c instanceof HTMLElement), ...nav.querySelectorAll<HTMLElement>("li")] : []);
  const was = new Map(all().map((el) => [el, el.getBoundingClientRect().left]));
  requestAnimationFrame(() => {
    for (const el of all()) {
      const from = was.get(el), by = from === undefined ? 0 : from - el.getBoundingClientRect().left;
      if (from === undefined) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
      else if (Math.abs(by) > 1 && el.tagName !== "LI") el.animate([{ transform: `translateX(${by}px)` }, { transform: "none" }], { duration: 300, easing: "cubic-bezier(.2, .8, .3, 1)" });
    }
  });
}

export default function AccountSwitch() {
  const { mode } = usePrices(), [picked, setPicked] = useState<Play | null>(null), [failed, setFailed] = useState(false), at = picked ?? (mode.coins ? "adventure" : "creative");
  const go = async (key: Play, el: HTMLElement) => {
    const alone = [...el.parentElement!.children].filter((c) => c.checkVisibility()).length === 1, play = key === at && alone ? (at === "adventure" ? "creative" : "adventure") : key;
    if (play === at || picked) return;
    playBook("slide");
    setFailed(false);
    setPicked(play);
    const main = () => document.querySelector("main"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = await playMode.set(play, (change) => goOff(main(), () => { change(); if (!calm) makeWay(el.closest("[data-apps]")); if (!calm) requestAnimationFrame(() => main()?.animate([{ opacity: 0, transform: "translateY(3vh)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.2, .8, .3, 1)" })); }));
    setFailed(!fine);
    setPicked(null);
  };
  return (
    <div className={styles.switch} role="group" aria-label="How you play" data-mode data-at={at} data-failed={failed || undefined}>
      {(Object.keys(PLAYS) as Play[]).map((key) => (
        <button key={key} aria-pressed={at === key} title={at === key ? PLAYS[key].name : `Switch to ${PLAYS[key].name}`} onClick={(e) => void go(key, e.currentTarget)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={menuIcon(PLAYS[key].host)} alt="" draggable={false} /><span>{PLAYS[key].name}</span><Repeat size={15} strokeWidth={3} aria-hidden />
        </button>
      ))}
      {failed && <p role="status">That didn’t load. Try again.</p>}
    </div>
  );
}
