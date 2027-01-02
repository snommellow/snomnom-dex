"use client";

// The floor in front of the table: every card that is thrown aside comes down there and stays. Its edge is always seen; with a press
// on the arrow there, or on it, or with a swipe down, one looks down on all of it. Never by itself.
import { useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from "react";
import { flushSync } from "react-dom";
import { playBook } from "@/lib/bookSounds";
import { landing, PILE, type Fallen } from "@/lib/cardFloor";
import type { ShownCard } from "@/lib/tcgSets";
import { ChevronsDown } from "lucide-react";
import { OwnedMark } from "./Owned";
import { heldAs } from "./heldAs";
import { still } from "./PackCards";
import styles from "./CardFloor.module.css";

export interface Thrown { card: ShownCard; /** Which card of which pack, for the sleeves. */ id?: string; /** What is thrown, and where it was before one took it. */ el?: HTMLElement; box: DOMRect; dx: number; dy: number; speed: number; wait?: number; /** It lies somewhere else already: it only leaves the hand. */ gone?: boolean }
export interface Floor { drop: (all: Thrown[]) => void; /** The last so many go back up into the hand. */ lift: (many: number) => void; clear: () => void }
type Lying = Fallen & { card: ShownCard; /** Which card of which pack. */ of?: string };

export default function CardFloor({ floorRef, gone, onLook, onInfo, onSleeve }: { /** Into a sleeve with it after all. */ onSleeve: (id: string) => void; floorRef: Ref<Floor>; gone: boolean; /** Down at it, or up again. */ onLook: () => void; onInfo: (card: ShownCard, from: HTMLElement) => void }) {
  const ref = useRef<HTMLDivElement>(null), next = useRef(0), [lying, setLying] = useState<Lying[]>([]);
  const at = (id: number) => ref.current?.querySelector<HTMLElement>(`[data-id="${id}"]`);
  useImperativeHandle(floorRef, () => ({
    drop: (all) => {
      const news = all.map((t) => t.gone ? undefined : ({ ...landing(t.dx, t.dy, t.speed, Math.random), id: next.current++, card: t.card, of: t.id }));
      flushSync(() => setLying((l) => [...l, ...news.filter((x) => x !== undefined)].slice(-PILE)));
      if (still()) return;
      all.forEach(({ el, box, dx, dy, wait = 0 }, i) => {
        const it = news[i] && at(news[i].id), desk = ref.current?.parentElement;
        if (!desk) return;
        const come = () => it?.animate([{ opacity: 0, translate: "0 -10px 30px" }, { opacity: 1, translate: "0 0 0" }], { duration: 380, delay: wait + (el ? 300 : 0), easing: "ease-out", fill: "backwards" }).finished.then(() => { if (!i) playBook("cardLand"); }, () => {});
        if (!el) return void come();
        const was = heldAs(el), ghost = document.createElement("span"), copy = el.cloneNode(true) as HTMLElement, far = Math.hypot(dx, dy) || 1, side = dx / far, high = dy / far, on = Math.max(innerWidth, innerHeight) * .95;
        for (const a of ["data-top", "data-first"]) copy.removeAttribute(a);
        copy.querySelectorAll("img").forEach((img) => { img.decoding = "sync"; });
        copy.querySelectorAll("i").forEach((i) => i.remove());
        copy.style.cssText = "position:absolute;inset:0;width:100%;height:100%;transform:none;visibility:visible;animation:none";
        ghost.setAttribute("aria-hidden", "true");
        ghost.className = styles.falling;
        Object.assign(ghost.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
        ghost.append(copy);
        desk.append(ghost);
        // Out of sight the way it was sent.
        const gone = () => ghost.remove();
        ghost.animate([{ transform: `${was.leaning} translate(${was.x}px, ${was.y}px) rotate(${was.turn}deg)` }, { transform: `${was.flat} translate(${was.x + side * on}px, ${was.y + high * on}px) rotate(${was.turn + side * 34}deg)` }], { duration: 420, delay: wait, easing: "cubic-bezier(.3, .3, .6, 1)", fill: "both" }).finished.then(gone, gone);
// Its place down there shows softly once it is out of sight: nothing shoots in from the side.
        come();
      });
    },
    lift: (many) => {
      if (!many) return;
      const ids = lying.slice(-many).map((l) => l.id), off = () => setLying((l) => l.filter((x) => !ids.includes(x.id)));
      if (still()) return off();
      Promise.all(ids.map((id, i) => at(id)?.animate([{}, { translate: "0 -70vh 160px", opacity: 0 }], { duration: 300, delay: i * 14, easing: "cubic-bezier(.5, 0, .8, .5)", fill: "forwards" }).finished)).then(off, off);
    },
    clear: () => setLying([]),
  }), [lying]);
  return (
    <div ref={ref} className={styles.floor} data-floor data-gone={gone || undefined} onClick={onLook}>
      <ul aria-label="Cards on the floor">
        {lying.map((l, i) => (
          <li key={l.id} data-id={l.id} title={l.card.name} style={{ left: `${l.x}%`, top: `${l.z}%`, "--turn": `${l.turn}deg`, "--i": i } as CSSProperties}>
            {/* From the table a tap looks down at the pile; from there it takes a card up. */}
            <button aria-label={`${l.card.name}: what there is to know about it`} onClick={(e) => { if (!ref.current?.closest("[data-down]")) return; e.stopPropagation(); const { of } = l; onInfo(of ? { ...l.card, onSleeve: () => { setLying((all) => all.filter((x) => x.id !== l.id)); onSleeve(of); } } : l.card, e.currentTarget); }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.card.thumb || l.card.url} data-card={l.card.url || undefined} alt="" draggable={false} />
              <OwnedMark url={l.card.url} />
            </button>
          </li>
        ))}
      </ul>
      {lying.length > 0 && <button className={styles.look} onClick={(e) => { e.stopPropagation(); onLook(); }} aria-label="Look at the pile, or back at the pack" title="The pile"><ChevronsDown size={36} strokeWidth={3} aria-hidden /></button>}
    </div>
  );
}
