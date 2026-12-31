"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { bondOf, careFor, cared, heartsOf, type Care, type Deed } from "@/lib/care";
import { BERRIES, tasteOf, type Berry, type Character, type Nature } from "@/lib/characters";
import { lineFor } from "@/lib/characterLines";
import { itemIconUrl } from "@/lib/itemIcons";
import { movingPicture } from "@/lib/menuIcons";
import { elsewhere, newestModel } from "@/lib/moving";
import type { Mood } from "@/lib/portraits";
import { PROPS, type Cast, type Stage } from "@/lib/simulation";
import { cryUrl } from "@/lib/typeWorlds";
import { leave } from "./leave";
import { playCry } from "./play/cries";
import Grab from "./play/Grab";
import { Line } from "./play/Talk";
import { Hearts, placeOf, whole } from "./MyPokemon";
import styles from "./CareRoom.module.css";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const TOO = { cheri: "spicy", chesto: "dry", pecha: "sweet", rawst: "bitter", aspear: "sour" } as const;

const chance = () => Math.random();
/** One Pokémon and nothing else: stroke it, give it a berry, throw it a ball. */
export default function CareRoom({ who, care, stages, onClose }: { who: Cast; care?: Care; stages: Stage[]; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), it = useRef<HTMLDivElement>(null), air = useRef<HTMLDivElement>(null), stroke = useRef<{ x: number; y: number; far: number } | null>(null), busy = useRef(false), turn = useRef(0);
  const [nature, setNature] = useState<Nature>("gentle"), [line, setLine] = useState(`${who.name} is looking at you.`), [mood, setMood] = useState<Mood>("Normal"), [bad, setBad] = useState(0);
  const model = newestModel(who.look ?? String(who.id)), pictures = useMemo(() => [model, model && elsewhere(model), movingPicture(`${who.no}.ogg`), whole(who.picture)].filter((x): x is string => !!x), [model, who]);
  // Every Pokémon has a place of its own, the same one each time.
  const place = stages[who.id % Math.max(1, stages.length)], hearts = heartsOf(care), cry = cryUrl(`/${who.no}.png`, who.id);
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close(); }, []);
  useEffect(() => {
    let on = true;
    void import("@/lib/characters.json").then(({ default: all }) => { const is = (all as unknown as Record<string, Character>)[who.id]; if (on && is) setNature(is.natures[0]); });
    return () => { on = false; };
  }, [who.id]);

  /** Hearts rise from where it was touched. */
  const rise = (x: number, y: number, n = 1) => {
    if (still()) return;
    for (let i = 0; i < n; i++) {
      const heart = document.createElement("i");
      heart.style.cssText = `left:${x + (chance() - .5) * 70 * Math.min(1, n - 1)}px;top:${y}px`;
      air.current!.append(heart);
      heart.animate([{ transform: "translate(-50%, 0) scale(.3)", opacity: 0 }, { transform: "translate(-50%, -34px) scale(1.15)", opacity: 1, offset: .25 }, { transform: `translate(calc(-50% + ${(chance() - .5) * 70}px), -150px) scale(.9)`, opacity: 0 }], { duration: 1200, delay: i * 90, easing: "ease-out", fill: "backwards" }).finished.then(() => heart.remove(), () => heart.remove());
    }
  };
  const move = (frames: Keyframe[], duration: number) => (still() ? Promise.resolve() : it.current!.animate(frames, { duration, easing: "ease-in-out" }).finished.then(() => {}, () => {}));
  const hop = (times = 1, high = 26) => move(Array.from({ length: times }, () => [{ transform: "translateY(0) scale(1.05, .94)" }, { transform: `translateY(${-high}px) scale(.97, 1.04)` }, { transform: "translateY(0) scale(1.05, .94)" }]).flat().concat([{ transform: "none" }]), 330 * times);
  const did = (deed: Deed) => {
    const before = Math.floor(heartsOf(cared.get()[who.key]));
    careFor(who.key, deed);
    const after = heartsOf(cared.get()[who.key]);
    if (Math.floor(after) > before) setTimeout(() => { setLine(`${who.name}: ${bondOf(after).toLowerCase()}!`); setMood("Joyous"); playBook("reveal2"); const b = it.current?.getBoundingClientRect(); if (b) rise(b.left + b.width / 2, b.top + b.height * .3, 9); void hop(2, 34); }, 700);
  };
  const pet = (x: number, y: number) => {
    turn.current++;
    did("pet");
    rise(x, y);
    playBook("munch");
    if (turn.current % 3 === 1) { playCry(cry, true); setLine(lineFor(who.name, nature, Math.floor(hearts * 3), false, turn.current)); }
    setMood(hearts >= 1 || turn.current > 4 ? "Joyous" : nature === "shy" ? "Surprised" : "Happy");
    void move([{ transform: "none" }, { transform: "scale(1.06, .93) rotate(-1.6deg)" }, { transform: "scale(.98, 1.03) rotate(1.4deg)" }, { transform: "none" }], 420);
  };
  /** Something flies to it from where it was let go. */
  const send = async (src: string, from: { x: number; y: number }, size: number) => {
    const box = it.current!.getBoundingClientRect(), img = document.createElement("img"), to = { x: box.left + box.width / 2, y: box.top + box.height * .42 };
    img.src = src; img.alt = "";
    img.style.cssText = `width:${size}px;left:${from.x - size / 2}px;top:${from.y - size / 2}px`;
    air.current!.append(img);
    if (!still()) await img.animate([{ transform: "none" }, { transform: `translate(${(to.x - from.x) / 2}px, ${(to.y - from.y) / 2 - 130}px) rotate(190deg)` }, { transform: `translate(${to.x - from.x}px, ${to.y - from.y}px) rotate(360deg)` }], { duration: 520, easing: "ease-in-out", fill: "forwards" }).finished.catch(() => {});
    return img;
  };
  const feed = async (berry: Berry, at?: { x: number; y: number }) => {
    if (busy.current) return;
    busy.current = true;
    const taste = tasteOf(nature, berry), img = await send(itemIconUrl(`${berry}-berry`), at ?? { x: innerWidth / 2, y: innerHeight - 90 }, 60), box = it.current!.getBoundingClientRect();
    for (let i = 0; i < 3; i++) { playBook("munch"); img.style.scale = String(1 - (i + 1) / 3.4); await move([{ transform: "none" }, { transform: "scale(1.05, .93)" }, { transform: "none" }], 230); }
    img.remove();
    if (taste === "leaves") { setMood("Pain"); setLine(`${who.name} pulls a face. Too ${TOO[berry]}!`); playBook("wrong"); await move([{ transform: "none" }, { transform: "rotate(-5deg)" }, { transform: "rotate(5deg)" }, { transform: "none" }], 420); }
    else { setMood(taste === "loves" ? "Inspired" : "Happy"); setLine(taste === "loves" ? `${who.name} loves that berry!` : `${who.name} munches it down.`); rise(box.left + box.width / 2, box.top + box.height * .3, taste === "loves" ? 6 : 2); did("fed"); await hop(taste === "loves" ? 3 : 1); }
    busy.current = false;
  };
  const play = async (at?: { x: number; y: number }) => {
    if (busy.current) return;
    busy.current = true;
    setLine(`${who.name} is after the ball!`); setMood("Determined");
    const ball = await send(PROPS.ball.pic, at ?? { x: innerWidth / 2, y: innerHeight - 90 }, 84), side = chance() < .5 ? -1 : 1;
    playBook("boing"); playCry(cry, true);
    if (!still()) void ball.animate([{ transform: `${getComputedStyle(ball).transform} translate(0, 0)` }, { transform: `${getComputedStyle(ball).transform} translate(${side * 130}px, -190px) rotate(${side * 300}deg)`, easing: "ease-in" }, { transform: `${getComputedStyle(ball).transform} translate(${side * 20}px, 30px) rotate(${side * 420}deg)` }], { duration: 760, easing: "ease-out", fill: "forwards" });
    await hop(2, 46);
    playBook("boing");
    if (!still()) await ball.animate([{ opacity: 1 }, { opacity: 0, translate: `${side * 60}vw -20vh` }], { duration: 480, easing: "ease-in", fill: "forwards" }).finished.catch(() => {});
    ball.remove();
    setMood("Joyous"); setLine(`${who.name} wants to do that again!`);
    did("played");
    const box = it.current?.getBoundingClientRect();
    if (box) rise(box.left + box.width / 2, box.top + box.height * .3, 3);
    busy.current = false;
  };
  const away = () => leave(ref.current, onClose);
  return (
    <dialog ref={ref} className={styles.room} aria-label={`Look after ${who.name}`} onCancel={(e) => { e.preventDefault(); away(); }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {place && <img className={styles.place} src={placeOf(place.file, 1280)} alt="" referrerPolicy="no-referrer" onError={(e) => { const i = e.currentTarget, own = placeOf(place.file, 960); if (i.src !== own) i.src = own; }} />}
      <header><div><h2>{who.name}</h2><Hearts care={care} /><p>{bondOf(hearts)}</p></div><button onClick={away} aria-label="Close"><X size={24} aria-hidden /></button></header>
      <div
        className={styles.spot} role="button" tabIndex={0} aria-label={`Pet ${who.name}`}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const b = it.current!.getBoundingClientRect(); pet(b.left + b.width / 2, b.top + b.height * .3); } }}
        onPointerDown={(e) => { stroke.current = { x: e.clientX, y: e.clientY, far: 0 }; pet(e.clientX, e.clientY); e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const s = stroke.current; if (!s) return; s.far += Math.hypot(e.clientX - s.x, e.clientY - s.y); s.x = e.clientX; s.y = e.clientY; if (s.far > 210) { s.far = 0; pet(e.clientX, e.clientY); } }}
        onPointerUp={() => { stroke.current = null; }} onPointerCancel={() => { stroke.current = null; }} onDragStart={(e) => e.preventDefault()}
      >
        <i className={styles.ground} />
        <div ref={it} className={styles.it}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pictures[Math.min(bad, pictures.length - 1)]} alt={who.name} draggable={false} onError={() => setBad((b) => b + 1)} />
        </div>
      </div>
      <footer>
        <div className={styles.says} aria-live="polite"><Line line={line} face={{ key: who.key, icon: whole(who.icon), mood }} /></div>
        <div className={styles.things} data-source>
          {(Object.keys(BERRIES) as Berry[]).map((b) => (
            // eslint-disable-next-line @next/next/no-img-element
            <Grab key={b} className={styles.thing} title={`${b[0].toUpperCase()}${b.slice(1)} Berry, ${BERRIES[b]}`} label={`Give it a ${b} berry`} onDrop={(at) => void feed(b, at)}><img src={itemIconUrl(`${b}-berry`)} alt="" draggable={false} /><span>{BERRIES[b]}</span></Grab>
          ))}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <Grab className={styles.thing} title="Poké Ball" label="Throw it a ball" onDrop={(at) => void play(at)}><img src={PROPS.ball.pic} alt="" referrerPolicy="no-referrer" draggable={false} /><span>play</span></Grab>
        </div>
      </footer>
      <div ref={air} className={styles.air} aria-hidden />
    </dialog>
  );
}
