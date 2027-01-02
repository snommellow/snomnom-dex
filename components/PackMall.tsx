"use client";

// The shop over all sets: nothing but the packs on their shelves, each with the price tag of the game that was out with it. What is taken goes into the bag, and is paid for there.
import { useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { bag, bySet, cart, inBag, inWords, isBox, putIn } from "@/lib/bag";
import { playBook } from "@/lib/bookSounds";
import { iconOf } from "@/lib/menuIcons";
import type { SetBook } from "@/lib/setShelf";
import { lookOf } from "@/lib/shopGame";
import { costs, everyPack, shortly, type SetFace } from "@/lib/tcgSets";
import Counter from "./Counter";
import { dots } from "./dots";
import { shopPress } from "./shopPress";
import { onePack, Pack } from "./TcgParts";
import looks from "./GameLook.module.css";
import tags from "./PackShop.module.css";
import styles from "./PackMall.module.css";

export const useBag = () => useSyncExternalStore(bag.subscribe, bag.get, bag.none);
export const useCart = () => useSyncExternalStore(cart.subscribe, cart.get, cart.none);
/** Those one can buy a pack of. */
export const sells = ({ set }: SetBook) => !!set.opens && set.packs.length > 0;

/** The way to the checkout that can be seen: on a phone that is the one down by the thumb. */
const nearestTill = () => [...document.querySelectorAll<HTMLElement>("[data-bag]")].findLast((b) => b.getBoundingClientRect().width > 0) ?? null;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** It slides forward to the edge of its shelf, and from there goes to the checkout in the bar, which gives a little. Of several, up to three are seen to go. */
export function drop(pack: HTMLElement, many: number, /** In a shop of its own it is the key there. */ goal = nearestTill(), wait = 0) {
  const from = pack.getBoundingClientRect(), to = goal?.getBoundingClientRect();
  if (!goal || !to?.width || calm()) return;
  const x = to.left + to.width / 2 - from.left - from.width / 2, y = to.top + to.height / 2 - from.bottom;
  for (let i = Math.min(3, many) - 1; i >= 0; i--) {
    const el = pack.cloneNode(true) as HTMLElement;
    el.removeAttribute("data-spot");
    el.style.cssText = `position:fixed;z-index:60;left:${from.left}px;top:${from.top}px;margin:0;pointer-events:none;transform-origin:50% 100%;--pw:${from.width}px;width:${from.width}px`;
    el.ariaHidden = "true";
    (goal.closest("dialog") ?? document.body).append(el);
    const near = `translateY(${from.height * .07}px) scale(1.17)`;
    el.animate([{ transform: "none", easing: "cubic-bezier(.25, .7, .3, 1)" }, { transform: near, offset: .36 }, { transform: near, offset: .44, easing: "cubic-bezier(.55, .05, .6, .8)" }, { transform: `translate(${x}px, ${y + from.height * .07}px) scale(.14)` }], { duration: 620, delay: wait + i * 85, fill: "backwards" })
      .finished.then(() => { el.remove(); goal.animate([{ scale: 1 }, { scale: 1.14 }, { scale: 1 }], { duration: 220, easing: "ease-out" }); }, () => el.remove());
  }
}
/** The one that stood behind it slides up to the front, as soon as its picture is there. */
export async function comeForward(pack: HTMLElement) {
  const img = pack.querySelector("img");
  if (img && !img.complete) { pack.style.visibility = "hidden"; await img.decode().catch(() => {}); pack.style.visibility = ""; }
  pack.animate([{ scale: ".8", translate: "0 -5%", filter: "brightness(.4)" }, { scale: "1", translate: "0 0", filter: "brightness(1)" }], { duration: 340, delay: 110, easing: "cubic-bezier(.3, .7, .3, 1)", fill: "backwards" });
}

/** One thing on its place: what it is stands on the board, and on the front under it what it costs, what is in it, how many, and the key that takes them. */
export function Ware({ set, color, price, title, note, unit, children, onAdd, onSee }: { set: SetFace; color?: string; /** What one of them goes for. */ price?: { price?: number; guess?: 1 }; /** What it is called, for the mark beside the price. */ title: string; /** In a few words what is in it. */ note?: string; /** "pack" or "box". */ unit: "pack" | "box"; /** It stands on the shelf; the part that goes into the bag has `data-ware`, and a key with `data-one` takes one. */ children: ReactNode; /** So many of it are wanted. Without that it can only be looked at. */ onAdd?: (n: number) => void; onSee: (id: string) => void }) {
  const ref = useRef<HTMLElement>(null), [sold, setSold] = useState(0), [many, setMany] = useState(1), style = lookOf(set.day, set.series), goods = () => ref.current?.querySelector<HTMLElement>("[data-ware]");
  useLayoutEffect(() => { const it = goods(); if (sold && it && !calm()) void comeForward(it); }, [sold]);
  const add = (n: number) => {
    if (!onAdd) return;
    playBook("packUp");
    drop(goods()!, n);
    onAdd(n);
    if (n === many) setMany(1);
    setSold(sold + 1);
  };
  const see = () => { document.querySelectorAll("[data-frame][data-from]").forEach((el) => el.removeAttribute("data-from")); ref.current?.setAttribute("data-from", ""); onSee(set.id); };
  const them = (n: number) => `${n} ${n === 1 ? unit : unit === "box" ? "boxes" : "packs"}`;
  return (
    <article ref={ref} data-shelf={unit === "pack" ? set.id : undefined} data-frame={set.id} data-unit={unit} className={styles.one} onClick={(e) => { if ((e.target as HTMLElement).closest("[data-one]")) add(1); }} onClickCapture={(e) => shopPress(e.target, set, {})} style={{ "--c": color ?? "#2b62c9" } as CSSProperties}>
      {children}
      <div className={styles.front}>
        <div className={`${looks.look} ${tags.goods} ${styles.price}`} data-look={style.look} data-era={style.era}>
          {!!price?.price && <span data-sum className={tags.tag}><small key={many} title={many > 1 ? `${them(many)}, ${costs(price)} each` : undefined}>{costs(price, price.price * many)}</small></span>}
          <button className={styles.info} onClick={see} title={`What is in ${title}`} aria-label={`See what is in ${title}`}><i aria-hidden>i</i></button>
        </div>
        {note && <p className={styles.note}>{note}</p>}
        {onAdd && <>
          <div className={styles.many} role="group" aria-label={`How many of ${title}`}><Counter value={many} size={17} onChange={setMany} /></div>
          <button className={styles.buy} data-press="go" onClick={() => add(many)} aria-label={`Add ${them(many)} to the checkout: ${title}`}>Add</button>
        </>}
      </div>
    </article>
  );
}
function Goods({ set, only, onSee }: { set: SetFace; /** Of the app each pack has cards of its own. */ only?: number; onSee: (id: string) => void }) {
  const all = everyPack(set), [front, setFront] = useState(only ?? 0), kinds = only === undefined ? all.packs.length : 1;
  const add = (n: number) => {
    // Of a set with several designs one of each in turn, as they stand on the shelf.
    cart.set(Array.from({ length: n }, (_, i) => (kinds > 1 ? (front + i) % kinds : front)).reduce((b, k) => putIn(b, set.id, k), cart.get()));
    if (kinds > 1) setFront((front + 1 + Math.floor(Math.random() * (all.packs.length - 1))) % all.packs.length);
  };
  return (
    <Ware set={set} color={all.looks?.[front]?.color ?? set.looks?.[0]?.color} price={set} title={set.name} unit="pack" onAdd={add} onSee={onSee}>
      <button className={styles.see} data-press="go" data-one title="Add one" aria-label={`Add one pack of ${set.name} to the checkout`}><span data-ware><Pack set={onePack(all, front)} spot /></span></button>
    </Ware>
  );
}

/** Shelves of the game most of this came out with. */
export function Mall({ sets, big, cut, children }: { sets: SetFace[]; /** There are more than these: only whole rows. */ cut?: boolean; /** Boxes need more room than packs. */ big?: boolean; children: ReactNode }) {
  const look = lookOfMost(sets);
  return <ul className={`${looks.look} ${tags.goods} ${styles.mall} ${dots.variable}`} data-big={big || undefined} data-cut={cut || undefined} data-look={look?.look} data-era={look?.era} data-dots={look?.era === "now" ? undefined : look?.era}>{children}</ul>;
}
export function lookOfMost(sets: SetFace[]) {
  const each = sets.map((s) => lookOf(s.day, s.series));
  return each.reduce<(typeof each)[number] | undefined>((a, b) => (a && each.filter((s) => s.look === a.look).length >= each.filter((s) => s.look === b.look).length ? a : b), undefined);
}
/** The packs of one series. */
export default function PackMall({ books, onSee }: { books: SetBook[]; onSee: (id: string) => void }) {
  const own = books.filter(sells);
  return <Mall sets={own.map((b) => b.set)}>{own.flatMap(({ set }) => (set.series === "tcgp" ? set.packs.map((_, i) => <li key={`${set.id} ${i}`}><Goods set={set} only={i} onSee={onSee} /></li>) : [<li key={set.id}><Goods set={set} onSee={onSee} /></li>]))}</Mall>;
}

/** In the bar: how many are to be paid for, and what they come to. Gimmighoul sits in its chest of coins. */
export function CheckoutButton({ sets, always, low, away, onOpen }: { sets: SetFace[]; /** Also with nothing in it. */ always: boolean; /** The second one, on phones, over the bar at the bottom. */ low?: boolean; /** Something else is open. */ away?: boolean; onOpen: () => void }) {
  const wanted = useCart(), n = inBag(wanted), sum = bySet(wanted).reduce((all, { set, packs }) => all + packs.reduce((n, p) => { const s = sets.find((x) => x.id === set); return n + ((isBox(p) ? s?.boxes?.find((b) => b.id === p)?.price : s?.price) ?? 0); }, 0), 0);
  // eslint-disable-next-line @next/next/no-img-element
  return always || n > 0 ? <button data-bag data-low={low || undefined} data-away={away || undefined} className={styles.bag} onClick={() => { playBook("menu"); onOpen(); }} title="Checkout" aria-label={`Checkout, ${inWords(wanted, (id) => sets.some((s) => s.id === id && s.series === "tk"))}${sum ? `, ${shortly({ price: sum })}` : ""}`}><img src={iconOf(999)} alt="" draggable={false} /><span>Checkout</span>{sum > 0 && <b key={sum}>{shortly({ price: sum })}</b>}{n > 0 && <small>{n.toLocaleString("en-US")}</small>}</button> : null;
}
