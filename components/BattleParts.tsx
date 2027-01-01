"use client";

// What a battle is made of, for the apps that show one: the plates, an attack that flies over, and who is hit.
import type { CSSProperties } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import type { Ill } from "@/lib/abilityDex";
import { playHit } from "@/lib/bookSounds";
import { thrownUrl, type Fighter } from "@/lib/typeMatch";
import { cryUrl } from "@/lib/typeWorlds";
import { calm } from "./ready";
import { TypeBlock } from "./TypeBar";
import styles from "./BattleParts.module.css";

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const cryOf = (f: Fighter) => cryUrl(null, f.look);
/** The address of its picture on its book: a form has its own. */
export const bookOf = (f: Fighter) => `/pokedex#${f.id}${f.slug ? ` ${f.slug}` : ""}`;
const ILLS: Record<Ill | "cnf", string> = { cnf: "Confused", par: "Paralyzed", brn: "Burned", psn: "Poisoned", tox: "Badly poisoned", slp: "Asleep" };

/** Name, types and health, in the corners where the games have them. */
export function Plate({ f, left, level, away, ill, stat }: { f: Fighter; /** Without it there is no battle going on. */ left?: number; level?: number; away?: boolean; /** What it suffers from. */ ill?: Ill | "cnf"; /** What went up or down. */ stat?: { name: string; down?: boolean } }) {
  return (
    <div className={styles.plate} data-away={away || undefined}>
      <b style={{ "--len": Math.max(11, f.name.length) } as CSSProperties}>{f.name}</b>
      {level && <small>Lv. {level}</small>}
      <span>{f.types.map((t) => <TypeBlock key={t} type={t} />)}</span>
      {(ill || stat) && <em key={ill ?? stat!.name} data-ill={ill} data-down={stat?.down || undefined}>{ill ? ILLS[ill] : <>{stat!.name}{stat!.down ? <ArrowDown size={15} strokeWidth={4} aria-label="down" /> : <ArrowUp size={15} strokeWidth={4} aria-label="up" />}</>}</em>}
      {left !== undefined && <i role="meter" aria-label={`Health of ${f.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(left * 100)}><u style={{ transform: `scaleX(${left})`, background: left > .5 ? "#35c46a" : left > .2 ? "#ffc21f" : "#ff4b3e" }} /></i>}
    </div>
  );
}

/** Plays one attack from `from` to `to`, as far as it is still wanted. */
export async function strike(stage: HTMLElement, from: HTMLElement, to: HTMLElement, hit: { by: string; times: number }, land: () => void) {
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), box = stage.getBoundingClientRect(), dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
  if (calm()) return land();
  from.animate([{ transform: "none" }, { transform: `translate(${dx * -.05}px, ${dy * -.05}px)`, offset: .35 }, { transform: `translate(${dx * .14}px, ${dy * .14}px)`, offset: .6 }, { transform: "none" }], { duration: 520, easing: "ease-in-out" });
  await wait(240);
  const size = box.width * .085;
  await Promise.all(Array.from({ length: 7 }, (_, i) => {
    const one = new Image();
    one.src = thrownUrl(hit.by); one.alt = ""; one.className = styles.thrown; one.ariaHidden = "true";
    const side = (i % 2 ? 1 : -1) * (i + 1) * size * .16, turn = (i % 2 ? 1 : -1) * 40 * (i % 3);
    Object.assign(one.style, { width: `${size}px`, height: `${size}px`, left: `${a.left + a.width / 2 - box.left - size / 2}px`, top: `${a.top + a.height / 2 - box.top - size / 2}px` });
    stage.append(one);
    return one.animate([{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, offset: .15 }, { transform: `translate(${dx * .5}px, ${dy * .5 - box.height * .12 + side}px) scale(1.05) rotate(${turn}deg)`, offset: .5 }, { opacity: 1, offset: .88 }, { opacity: 0, transform: `translate(${dx + side * .7}px, ${dy + side * .5}px) scale(1.25) rotate(${turn * 2}deg)` }], { duration: 460, delay: i * 55, easing: "cubic-bezier(.4, .1, .7, 1)", fill: "both" }).finished.catch(() => {}).then(() => { one.remove(); if (!i) { land(); recoil(to, hit.times, dx); } });
  }));
}
/** The harder it is hit the further it is thrown back. What doesn’t hurt it goes by. */
export function recoil(el: HTMLElement, times: number, dx: number) {
  if (!times) return;
  const far = Math.sign(dx) * (4 + times * 7);
  playHit("soft", { size: .5, hard: Math.min(1, .3 + times * .2) });
  el.animate([{ transform: "none" }, { transform: `translateX(${far}px)`, offset: .18 }, { transform: `translateX(${-far * .45}px)`, offset: .42 }, { transform: `translateX(${far * .25}px)`, offset: .66 }, { transform: "none" }], { duration: 420, easing: "ease-out" });
  // The games blink who is hit.
  el.animate([1, .25, 1, .25, 1, .25, 1].map((opacity) => ({ opacity })), { duration: 420, easing: "steps(1)" });
}
