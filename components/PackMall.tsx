"use client";

// The shop over all sets: nothing but the packs on their shelves, each with the price tag of the game that was out with it. What is taken goes into the bag, and is paid for there.
import { useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { Info, Minus, Plus } from "lucide-react";
import { bag, bySet, cart, inBag, putIn } from "@/lib/bag";
import { playBook } from "@/lib/bookSounds";
import { iconOf } from "@/lib/menuIcons";
import type { SetBook } from "@/lib/setShelf";
import { lookOf } from "@/lib/shopGame";
import { costs, everyPack, shortly, type SetFace } from "@/lib/tcgSets";
import { dots } from "./dots";
import { shopPress } from "./shopPress";
import { onePack, Pack } from "./TcgParts";
import looks from "./GameLook.module.css";
import tags from "./PackShop.module.css";
import styles from "./PackMall.module.css";

export const useBag = () => useSyncExternalStore(bag.subscribe, bag.get, bag.none);
export const useCart = () => useSyncExternalStore(cart.subscribe, cart.get, cart.none);
/** So many at once. */
const MOST = 99;
/** Those one can buy a pack of. */
export const sells = ({ set }: SetBook) => !!set.opens && set.packs.length > 0;

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** It slides forward to the edge of its shelf, and from there goes into the bag in the bar, which gives a little. Of several, up to three are seen to go. */
function drop(pack: HTMLElement, many: number) {
  const goal = document.querySelector<HTMLElement>("[data-bag]"), from = pack.getBoundingClientRect(), to = goal?.getBoundingClientRect();
  if (!goal || !to?.width || calm()) return;
  const x = to.left + to.width / 2 - from.left - from.width / 2, y = to.top + to.height / 2 - from.bottom;
  for (let i = Math.min(3, many) - 1; i >= 0; i--) {
    const el = pack.cloneNode(true) as HTMLElement;
    el.removeAttribute("data-spot");
    el.style.cssText = `position:fixed;z-index:60;left:${from.left}px;top:${from.top}px;margin:0;pointer-events:none;transform-origin:50% 100%;--pw:${from.width}px`;
    el.ariaHidden = "true";
    document.body.append(el);
    const near = `translateY(${from.height * .07}px) scale(1.17)`;
    el.animate([{ transform: "none", easing: "cubic-bezier(.25, .7, .3, 1)" }, { transform: near, offset: .36 }, { transform: near, offset: .44, easing: "cubic-bezier(.55, .05, .6, .8)" }, { transform: `translate(${x}px, ${y + from.height * .07}px) scale(.14)` }], { duration: 620, delay: i * 85, fill: "backwards" })
      .finished.then(() => { el.remove(); goal.animate([{ scale: 1 }, { scale: 1.14 }, { scale: 1 }], { duration: 220, easing: "ease-out" }); }, () => el.remove());
  }
}
/** The one that stood behind it slides up to the front, as soon as its picture is there. */
async function comeForward(pack: HTMLElement) {
  const img = pack.querySelector("img");
  if (img && !img.complete) { pack.style.visibility = "hidden"; await img.decode().catch(() => {}); pack.style.visibility = ""; }
  pack.animate([{ scale: ".8", translate: "0 -5%", filter: "brightness(.4)" }, { scale: "1", translate: "0 0", filter: "brightness(1)" }], { duration: 340, delay: 110, easing: "cubic-bezier(.3, .7, .3, 1)", fill: "backwards" });
}

function Goods({ set, only, onSee }: { set: SetFace; /** Of the app each pack has cards of its own. */ only?: number; onSee: (id: string) => void }) {
  const all = everyPack(set), ref = useRef<HTMLElement>(null), [front, setFront] = useState(only ?? 0), [sold, setSold] = useState(0);
  const style = lookOf(set.day, set.series), face = onePack(all, front), [many, setMany] = useState(1);
  useLayoutEffect(() => { const pack = ref.current?.querySelector<HTMLElement>("[data-spot]"); if (sold && pack && !calm()) void comeForward(pack); }, [sold]);
  const add = () => {
    playBook("packUp");
    drop(ref.current!.querySelector<HTMLElement>("[data-spot]")!, many);
    // Of a set with several designs one of each in turn, as they stand on the shelf.
    const kinds = only === undefined ? all.packs.length : 1;
    cart.set(Array.from({ length: many }, (_, i) => (kinds > 1 ? (front + i) % kinds : front)).reduce((b, k) => putIn(b, set.id, k), cart.get()));
    setMany(1);
    setSold(sold + 1);
    if (kinds > 1) setFront((front + 1 + Math.floor(Math.random() * (all.packs.length - 1))) % all.packs.length);
  };
  const see = () => { document.querySelectorAll("[data-frame][data-from]").forEach((el) => el.removeAttribute("data-from")); ref.current!.dataset.from = ""; onSee(set.id); };
  return (
    <article ref={ref} data-shelf={set.id} data-frame={set.id} className={styles.one} onClickCapture={(e) => shopPress(e.target, set, {})} style={{ "--c": all.looks?.[front]?.color ?? set.looks?.[0]?.color ?? "#2b62c9" } as CSSProperties}>
      <button className={styles.see} onClick={see} title="See what is in it" aria-label={`See what is in ${set.name}`}><Pack set={face} spot /></button>
      <div className={styles.front}>
        <h3><button onClick={see} title="See what is in it"><span>{set.name}</span><Info size={16} strokeWidth={2.6} aria-hidden /></button></h3>
        {!!set.price && <span className={`${looks.look} ${tags.goods} ${styles.price}`} data-look={style.look} data-era={style.era}><span className={tags.tag}><small key={many} title={many > 1 ? `${many} packs, ${costs(set)} each` : undefined}>{costs(set, set.price * many)}</small></span></span>}
        <div className={styles.many} role="group" aria-label={`How many packs of ${set.name}`}>
          <button data-press="less" disabled={many < 2} onClick={() => setMany(many - 1)} aria-label="One less"><Minus size={17} strokeWidth={3.2} aria-hidden /></button>
          <output aria-live="polite">{many}</output>
          <button data-press="tick" disabled={many >= MOST} onClick={() => setMany(many + 1)} aria-label="One more"><Plus size={17} strokeWidth={3.2} aria-hidden /></button>
        </div>
        <button className={styles.buy} data-press="go" onClick={add} aria-label={`Add ${many} ${many === 1 ? "pack" : "packs"} of ${set.name} to your bag`}>Add</button>
      </div>
    </article>
  );
}

/** The packs of one series. */
export default function PackMall({ books, onSee }: { books: SetBook[]; onSee: (id: string) => void }) {
  // The shelf is one of the game most of them came out with.
  const own = books.filter(sells), each = own.map(({ set }) => lookOf(set.day, set.series)), look = each.reduce<(typeof each)[number] | undefined>((a, b) => (a && each.filter((s) => s.look === a.look).length >= each.filter((s) => s.look === b.look).length ? a : b), undefined);
  return (
    <ul className={`${looks.look} ${tags.goods} ${styles.mall} ${dots.variable}`} data-look={look?.look} data-era={look?.era} data-dots={look?.era === "now" ? undefined : look?.era}>
      {own.flatMap(({ set }) => (set.series === "tcgp" ? set.packs.map((_, i) => <li key={`${set.id} ${i}`}><Goods set={set} only={i} onSee={onSee} /></li>) : [<li key={set.id}><Goods set={set} onSee={onSee} /></li>]))}
    </ul>
  );
}

/** In the bar: how many wait in it, and what they come to. Kangaskhan carries them in its pouch. */
export function BagButton({ sets, always, onOpen }: { sets: SetFace[]; /** Also with nothing in it. */ always: boolean; onOpen: () => void }) {
  const wanted = useCart(), owned = inBag(useBag()), n = inBag(wanted) || owned, sum = bySet(wanted).reduce((all, { set, packs }) => all + (sets.find((s) => s.id === set)?.price ?? 0) * packs.length, 0);
  // eslint-disable-next-line @next/next/no-img-element
  return always || n > 0 ? <button data-bag className={styles.bag} onClick={() => { playBook("menu"); onOpen(); }} title="Your bag" aria-label={`Your bag, ${n} ${n === 1 ? "pack" : "packs"}${sum ? `, ${shortly({ price: sum })}` : ""}`}><img src={iconOf(115)} alt="" draggable={false} /><span>Bag</span>{sum > 0 && <b key={sum}>{shortly({ price: sum })}</b>}{n > 0 && <small>{n.toLocaleString("en-US")}</small>}</button> : null;
}
