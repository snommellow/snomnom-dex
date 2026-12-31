"use client";

// A card worth keeping isn't thrown on the floor: a clear sleeve is pushed over it, and it goes on the pile in the corner. That can be
// opened to look at them again, and to take one out of its sleeve. When all packs are done, those in a sleeve go into one's binder.
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from "react";
import { Undo2, X } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import type { ShownCard } from "@/lib/tcgSets";
import type { Thrown } from "./CardFloor";
import { heldAs } from "./heldAs";
import { still } from "./PackCards";
import { Small } from "./TcgParts";
import game from "./GameSheet.module.css";
import styles from "./CardSleeve.module.css";

/** `id` is which card of which pack it is. */
export interface Sleeved { id: string; card: ShownCard }
export interface Sleeve { /** They get their sleeves and fly onto the pile. */ keep: (all: Thrown[]) => void }
/** The sleeve is on; the card lies on the pile. */
const ON = 420, IN = 860;
/** So many are drawn: what is under those isn't seen. */
const SEEN = 6;
/** Every card lies a little differently, and always the same. */
const lean = (id: string) => { let n = 5; for (const c of id) n = (n * 31 + c.charCodeAt(0)) % 997; return { turn: (n % 13) - 6, x: (n % 7) - 3, y: (n % 5) - 2 }; };
/** Clear plastic over whatever it lies in. */
export const Plastic = ({ on = true }: { on?: boolean }) => <i className={styles.plastic} data-on={on || undefined} data-plastic aria-hidden />;

/** How a card in the row lies when it is on the pile. */
const onPile = (from: DOMRect, box: DOMRect, id: string) => { const l = lean(id); return `translate(${from.left + from.width / 2 + l.x - box.left - box.width / 2}px, ${from.top + from.height / 2 + l.y - box.top - box.height / 2}px) scale(${from.width / box.width}) rotate(${l.turn}deg)`; };

/** The row goes back onto the pile, each as it lay there. `drop` gets those that were taken out: they come down with the others. */
export function pileUp(sheet: HTMLElement, drop: (out: HTMLElement[]) => void, done: () => void) {
  if (sheet.dataset.leaving !== undefined) return;
  const rows = [...sheet.querySelectorAll<HTMLElement>("li")], out = rows.filter((li) => li.dataset.on === undefined), kept = rows.filter((li) => li.dataset.on !== undefined), from = document.querySelector("[data-sleeves]")?.getBoundingClientRect();
  sheet.dataset.leaving = "";
  sheet.style.pointerEvents = "none";
  if (out.length) drop(out);
  if (still() || !from?.width) return done();
  for (const li of out) li.style.visibility = "hidden";
  const ways = [sheet.animate([{}, { backgroundColor: "rgb(18 12 40 / 0)" }], { duration: 300, easing: "ease-in-out", fill: "forwards" }), ...kept.map((li, i) => (li.firstElementChild as HTMLElement).animate([{}, { transform: onPile(from, li.getBoundingClientRect(), li.dataset.id!) }], { duration: 360, delay: Math.min(i, 14) * 24, easing: "cubic-bezier(.45, 0, .15, 1)", fill: "forwards" }))];
  if (kept.length) { playBook("cardUp"); setTimeout(() => playBook("pocket"), 280); }
  Promise.all(ways.map((w) => w.finished)).then(done, done);
}

export default function CardSleeve({ sleeveRef, pile, gone, spread, onOpen }: { /** They lie in a row now. */ spread: boolean; sleeveRef: Ref<Sleeve>; pile: Sleeved[]; gone: boolean; onOpen: () => void }) {
  const ref = useRef<HTMLButtonElement>(null), [coming, setComing] = useState<ReadonlySet<string>>(new Set()), there = pile.filter((p) => !coming.has(p.id));
  /** On a phone it lies beside the price, where there is room; elsewhere in the corner. */
  const settle = () => { const it = ref.current, says = it?.parentElement?.querySelector("[data-says]")?.getBoundingClientRect(); if (it && says?.height) it.style.setProperty("--b", `${Math.max(12, innerHeight - (says.top + says.height / 2) - it.offsetHeight / 2)}px`); };
  useEffect(() => { addEventListener("resize", settle); return () => removeEventListener("resize", settle); }, []);
  useLayoutEffect(settle, [pile.length]);
  useImperativeHandle(sleeveRef, () => ({
    keep: (all) => {
      const it = ref.current, desk = it?.parentElement, own = all.filter((t) => t.el && t.id);
      if (still() || !it || !desk || !own.length) return;
      settle();
      setComing((c) => new Set([...c, ...own.map((t) => t.id!)]));
      const left = it.offsetLeft, top = it.offsetTop;
      own.forEach((t) => {
        const { box, wait = 0 } = t, el = t.el!, id = t.id!, was = heldAs(el), ghost = document.createElement("span"), copy = el.cloneNode(true) as HTMLElement, sleeve = document.createElement("i"), lies = lean(id);
        // One that was in its sleeve before keeps it on.
        const had = !!el.querySelector(`.${styles.plastic}`);
        for (const a of ["data-top", "data-first"]) copy.removeAttribute(a);
        // Light and glitter stay behind.
        copy.querySelectorAll("img").forEach((img) => { img.decoding = "sync"; });
        copy.querySelectorAll("i").forEach((x) => x.remove());
        copy.style.cssText = "position:absolute;inset:0;width:100%;height:100%;transform:none;visibility:visible;animation:none";
        ghost.setAttribute("aria-hidden", "true");
        ghost.className = styles.kept;
        sleeve.className = styles.plastic;
        Object.assign(ghost.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
        ghost.append(copy, sleeve);
        desk.append(ghost);
        // It is laid flat, and stops glowing, while the sleeve goes on.
        const leaning = [...copy.querySelectorAll<HTMLElement>("[style*='--on']")];
        void ghost.offsetWidth;
        for (const l of leaning) l.style.setProperty("--on", "0");
        ghost.dataset.flat = "";
        const x = left + it.offsetWidth / 2 + lies.x - box.left - box.width / 2, y = top + it.offsetHeight / 2 + lies.y - box.top - box.height / 2, small = it.offsetWidth / box.width;
        const to = (dx: number, dy: number, s: number, r: number, how = was.flat) => `${how} translate(${dx}px, ${dy}px) scale(${s}) rotate(${r}deg)`;
        if (!had) sleeve.animate([{ transform: "translateY(60%)", opacity: 0 }, { opacity: 1, offset: .25 }, { transform: "none", opacity: 1 }], { duration: ON - 60, delay: wait, easing: "cubic-bezier(.3, .1, .2, 1)", fill: "both" });
        setTimeout(() => playBook("cardUp"), wait);
        setTimeout(() => playBook("pocket"), wait + IN - 120);
        const lain = () => { setComing((c) => new Set([...c].filter((k) => k !== id))); requestAnimationFrame(() => requestAnimationFrame(() => ghost.remove())); };
        ghost.animate([
          { transform: to(was.x, was.y, 1, was.turn, was.leaning), easing: "cubic-bezier(.2, .8, .3, 1)" },
          { transform: to(0, 0, .96, 0), offset: .3, easing: "linear" },
          { transform: to(0, 0, .96, 0), offset: ON / IN, easing: "cubic-bezier(.45, 0, .15, 1)" },
          { transform: to(x, y, small, lies.turn) },
        ], { duration: IN, delay: wait, fill: "both" }).finished.then(lain, lain);
      });
    },
  }), []);
  return (
    <button ref={ref} className={styles.pile} data-sleeves data-empty={!there.length || undefined} data-gone={gone || undefined} data-spread={spread || undefined} inert={!there.length || gone} onClick={onOpen} title="Look at them again" aria-label={`${there.length} in sleeves. Look at them again`}>
      {there.slice(-SEEN).map((p) => { const l = lean(p.id); return <span key={p.id} style={{ transform: `translate(${l.x}px, ${l.y}px) rotate(${l.turn}deg)` }}><Small card={p.card} eager /><Plastic /></span>; })}
      <b key={there.length} className={game.mini}>{there.length}</b>
    </button>
  );
}

/** All that are in sleeves, small and side by side where the pile is. A tap shows one large; its corner takes it out, or puts it back. Beside them it closes. */
export function SleeveTray({ cards, isOn, onTurn, onInfo, onClose }: { cards: Sleeved[]; isOn: (id: string) => boolean; onTurn: (id: string, on: boolean) => void; onInfo: (card: ShownCard, from: HTMLElement) => void; onClose: () => void }) {
  const list = useRef<HTMLUListElement>(null);
  // They spread out from the pile.
  useLayoutEffect(() => {
    const from = document.querySelector("[data-sleeves]")?.getBoundingClientRect(), row = list.current;
    if (!from?.width || !row) return;
    row.style.setProperty("--b", `${Math.max(12, innerHeight - from.bottom)}px`);
    if (still()) return;
    const all = [...row.children].map((li) => ({ el: li.firstElementChild as HTMLElement, box: li.getBoundingClientRect(), id: (li as HTMLElement).dataset.id! }));
    const ways = all.map(({ el, box, id }, i) => el.animate([{ transform: onPile(from, box, id) }, { transform: "none" }], { duration: 420, delay: Math.min(i, 14) * 22, easing: "cubic-bezier(.25, .8, .25, 1)", fill: "backwards" }));
    return () => ways.forEach((w) => w.cancel());
  }, []);
  return (
    <section data-sheet className={styles.tray} role="dialog" aria-label="Cards in sleeves">
      <button className={styles.beside} onClick={onClose} aria-label="Close" autoFocus />
      <ul ref={list}>
        {cards.map(({ id, card }) => {
          const on = isOn(id), does = on ? "Take out" : "Put back";
          return (
            <li key={id} data-id={id} data-on={on || undefined}>
              <button className={`${styles.look} ${game.ringed}`} onClick={(e) => onInfo({ ...card, sleeved: on }, e.currentTarget)} title={card.name} aria-label={`Look at ${card.name}`}><Small card={card} sharp eager /><Plastic on={on} /></button>
              <button className={styles.out} title={does} aria-label={`${does}: ${card.name}`} onClick={() => { playBook(on ? "unpocket" : "pocket"); onTurn(id, !on); }}><span className={`${game.mini} ${game.press}`}>{on ? <X size={17} strokeWidth={3.4} aria-hidden /> : <Undo2 size={17} strokeWidth={3.2} aria-hidden />}</span></button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
