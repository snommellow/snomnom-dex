"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { dotOf, iconOf, LAST_DOTS, sheetOf, thingsFor, walkersFor, type Decor, type Thing, type Walker } from "@/lib/shopDecor";
import { cryUrl } from "@/lib/typeWorlds";
import Creature from "./Creature";
import { playCry } from "./play/cries";
import styles from "./PackShop.module.css";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
interface Put { /** Out of another time than the rest. */ gen?: number; thing: Thing; x: number; y: number }
export interface Shown { gen: number; seed: number; shelf: Put[]; ground: Put[]; list: Decor }
/** From one number many. */
const dice = (seed: number) => { let n = Math.floor(seed * 2147483646) + 1; return () => (n = (n * 48271) % 2147483647) / 2147483647; };

/** What stands about on this visit: other things every time. */
export function useDecor(gen: number): Shown | undefined {
  const [shown, setShown] = useState<Shown>();
  useEffect(() => {
    let here = true;
    void import("@/lib/shop-decor.json").then(({ default: all }) => {
      if (!here) return;
      const list = all as unknown as Decor, seed = Math.random(), random = dice(seed), things = thingsFor(list, gen, 7, random);
      // On top of the shelf they stand in two small groups, with room to walk in between; before the shopkeeper on the board, at both ends.
      const left = 2 + random() * 8, right = 72 + random() * 8, up = [left, left + 6.5, right, right + 6.5, right + 13];
      const down = [0, 84];
      setShown({ gen, seed, list, shelf: up.flatMap((x, i) => (things[i] ? [{ thing: things[i], x, y: 0 }] : [])), ground: down.flatMap((x, i) => (things[i + 5] ? [{ thing: things[i + 5], x, y: 0 }] : [])) });
    }, () => {});
    return () => { here = false; };
  }, [gen]);
  return shown;
}

function Stands({ put: { thing: [file, , under], x, y }, dots, i }: { put: Put; dots: number; i: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={styles.thing} src={iconOf(file)} alt="" draggable={false} data-dots={dots ? "" : undefined} onLoad={(e) => {
    const { currentTarget: img } = e;
    if (dots) img.style.setProperty("--s", `${img.naturalWidth * dots}px`);
    img.dataset.in = "";
  }} style={{ "--x": `${x}%`, "--y": `${y}px`, "--s": "46px", "--u": under, "--late": `${.25 + i * .05}s` } as CSSProperties} />;
}

/** One that walks to and fro up there, stops, looks round and goes on. */
function Walks({ who, flies, dots, nth }: { flies: boolean; who: Walker; dots: number; nth: number }) {
  const ref = useRef<HTMLButtonElement>(null), body = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current!, it = body.current!, room = () => Math.max(0, el.parentElement!.clientWidth - el.offsetWidth);
    let x = room() * (.3 + nth * .28), timer: ReturnType<typeof setTimeout>, way: Animation | undefined, steps: Animation | undefined;
    const sheet = who.w * who.frames * dots;
    /** To look down, right or left: the first, third and seventh row. */
    const face = (row: number) => { if (dots) it.style.backgroundPositionY = `${-row * who.h * dots}px`; else if (row) it.style.transform = `scaleX(${row === 2 ? -1 : 1})`; };
    el.style.transform = `translateX(${x}px)`;
    face(0);
    if (still()) return;
    const walk = () => {
      const all = room(), far = (.12 + Math.random() * .34) * all, to = Math.max(0, Math.min(all, x + (x < all * .18 ? far : x > all * .82 ? -far : Math.random() < .5 ? far : -far))), time = (Math.abs(to - x) / (dots ? 46 : 38)) * 1000;
      face(to > x ? 2 : 6);
      if (dots) steps = it.animate([{ backgroundPositionX: "0px" }, { backgroundPositionX: `${-sheet}px` }], { duration: (who.time / 60) * 1000, iterations: Infinity, easing: `steps(${who.frames})` });
      // Those of today have no steps drawn: they get along in small hops.
      else steps = it.animate([{ translate: "0 0", easing: "cubic-bezier(.2, .6, .4, 1)" }, { translate: "0 -9px", easing: "cubic-bezier(.6, 0, .8, .4)" }, { translate: "0 0" }], { duration: 340, iterations: Math.max(1, Math.round(time / 340)) });
      way = el.animate([{ transform: `translateX(${x}px)` }, { transform: `translateX(${to}px)` }], { duration: Math.max(200, time), easing: "linear", fill: "forwards" });
      x = to;
      way.onfinish = () => { el.style.transform = `translateX(${x}px)`; way?.cancel(); steps?.cancel(); face(0); timer = setTimeout(walk, 900 + Math.random() * 2800); };
    };
    timer = setTimeout(walk, 700 + nth * 900);
    return () => { clearTimeout(timer); if (way) way.onfinish = null; way?.cancel(); steps?.cancel(); };
  }, [who, dots, nth]);
  const hop = () => { playCry(cryUrl(`/${who.id}.png`, who.id)); if (!still()) ref.current?.animate([{ translate: "0 0" }, { translate: "0 -20px" }, { translate: "0 0" }, { translate: "0 -9px" }, { translate: "0 0" }], { duration: 460, easing: "ease-in-out" }); };
  return (
    <button ref={ref} className={styles.walker} onClick={hop} aria-label="A Pokémon on the shelf" tabIndex={-1} style={dots ? { marginBottom: -who.foot * dots } : undefined}>
      {dots ? <i ref={body} style={{ width: who.w * dots, height: who.h * dots, backgroundImage: `url(${sheetOf(who)})`, backgroundSize: `${who.w * who.frames * dots}px ${who.h * 8 * dots}px` }} />
        : <span ref={body} style={{ display: "block" }}><Creature who={{ id: who.id, look: who.id }} flies={flies} /></span>}
    </button>
  );
}

/** Small things of the time of a set, on top of the shelf and beside the shopkeeper. */
export default function ShopDecor({ decor, at, fliers, not }: { decor?: Shown; /** The numbers of those that fly. */ fliers?: number[]; at: "shelf" | "ground"; /** Who minds the shop: that one isn't up there as well. */ not?: number }) {
  if (!decor) return null;
  const dotsOf = (gen: number) => (gen <= LAST_DOTS ? dotOf(gen) : 0), dots = dotsOf(decor.gen), all = at === "shelf" ? walkersFor(decor.list, decor.gen, 3, dice(decor.seed)).filter((w) => w.id !== not).slice(0, 2) : [];
  return (
    <div className={at === "shelf" ? styles.ledge : styles.ground} data-own={decor[at].some((p) => p.gen) || undefined}>
      {decor[at].map((p, i) => <Stands key={p.thing[0]} put={p} dots={dotsOf(p.gen ?? decor.gen)} i={i} />)}
      {all.map((w, i) => <Walks key={w.id} who={w} flies={!!fliers?.includes(w.id)} dots={dots} nth={i} />)}
    </div>
  );
}
