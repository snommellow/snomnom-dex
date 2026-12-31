"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { asReal } from "@/lib/priceMode";
import { flushSync } from "react-dom";
import { ArrowLeft, X } from "lucide-react";
import { binder } from "@/lib/binder";
import { playBook } from "@/lib/bookSounds";
import { insideOf, shortName, type BoxFace } from "@/lib/bundles";
import { cardKey } from "@/lib/fullArtCards";
import { pulls, withCards } from "@/lib/pulls";
import { lookOf } from "@/lib/shopGame";
import { shopScene, type World } from "@/lib/shopPlace";
import { costs, type SetFace, type ShownCard } from "@/lib/tcgSets";
import BoxPhoto from "./BoxPhoto";
import { dots } from "./dots";
import { goOff } from "./leave";
import { OwnedMark, useBinder } from "./Owned";
import { still } from "./PackCards";
import { gain, pay, useMoney } from "./useWallet";
import { shopPress } from "./shopPress";
import Tilt from "./Tilt";
import { ownedOf, Small, Worth } from "./TcgParts";
import looks from "./GameLook.module.css";
import pack from "./TcgPack.module.css";
import styles from "./BoxOpen.module.css";

/** It gives a start, and another, and then what is in it comes out. */
const shake = (el: HTMLElement) => el.animate([{ transform: "none" }, { transform: "rotate(-2.4deg) translateY(-1%)" }, { transform: "rotate(2.6deg) translateY(-2%)" }, { transform: "rotate(-1.6deg) scale(1.03)" }, { transform: "none" }], { duration: 420, easing: "ease-in-out" }).finished.catch(() => {});
const middle = (b: DOMRect) => ({ x: b.left + b.width / 2, y: b.top + b.height / 2 });
/** Each of them out of `from` to where it belongs, one after the other. */
function outOf(from: DOMRect, all: HTMLElement[], gap: number) {
  const a = middle(from);
  all.forEach((el, i) => { const box = el.getBoundingClientRect(), b = middle(box); el.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(${Math.min(1, (from.width * .4) / box.width)}) rotate(${i % 2 ? 9 : -9}deg)`, opacity: 0 }, { opacity: 1, offset: .22 }, { transform: "none", opacity: 1 }], { duration: 560, delay: i * gap, easing: "cubic-bezier(.2, .8, .25, 1)", fill: "backwards" }); });
}

/** A trainer box or a bundle on the table: opened, the card that comes along is the first out of it, and then its packs. */
export default function BoxOpen({ box, set, promos, extra, onPacks, onPaid }: { /** It was paid for: from now on its packs are one's own. */ onPaid: () => void; box: BoxFace; set: SetFace; /** It has one of these, or all of them. */ promos: ShownCard[]; /** The cards its extra pack is filled from. */ extra?: ShownCard[]; onPacks: (from: DOMRect) => void }) {
  const [come] = useState(() => { const any = (of: ShownCard[], n: number) => { const left = [...of]; return Array.from({ length: Math.min(n, of.length) }, () => left.splice(Math.floor(Math.random() * left.length), 1)[0]); }; return [...(box.all ? promos : any(promos, 1)), ...any(extra ?? [], box.plus?.[1] ?? 0)]; }), card = come[0] as ShownCard | undefined, many = come.length > 1, [open, setOpen] = useState(false), it = useRef<HTMLButtonElement>(null), out = useRef<HTMLDivElement>(null), busy = useRef(false), mine = useBinder();
  const money = useMoney(), short = !open && money !== undefined && (box.price ?? 0) > money;
  /** Paid the moment it is opened. */
  const buy = () => { if (money === undefined) return; pay(box.price ?? 0); onPaid(); };
  const left = come.filter((c) => !mine[cardKey(c.url)]);
  const go = async () => {
    if (busy.current || short) return;
    const el = it.current!;
    if (open || !card) { busy.current = true; if (!open) buy(); if (!open && !still()) { playBook("packUp"); await shake(el); } return onPacks(el.getBoundingClientRect()); }
    busy.current = true;
    playBook("packUp");
    if (!still()) await shake(el);
    const was = el.getBoundingClientRect();
    buy();
    if (money !== undefined) gain(come);
    flushSync(() => setOpen(true));
    pulls.set(withCards(pulls.get(), come));
    playBook("unpocket");
    busy.current = false;
    if (still()) return;
    const now = el.getBoundingClientRect(), a = middle(was), b = middle(now);
    el.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(${was.width / now.width})` }, { transform: "none" }], { duration: 520, easing: "cubic-bezier(.35, .05, .15, 1)" });
    outOf(was, [...out.current!.children] as HTMLElement[], 90);
  };
  return (
    <div data-stage className={`${pack.stage} ${styles.stage}`} data-open={open || undefined}>
      <div className={styles.table}>
        {open && card && <div ref={out} className={styles.promos} data-many={many || undefined} style={{ "--n": come.length } as CSSProperties}>{come.map((c) => <div key={c.url} className={styles.promo}><Tilt><span className={styles.card}><Small card={c} sharp eager now /><OwnedMark url={c.url} /></span></Tilt><Worth card={c} /></div>)}</div>}
        <button ref={it} className={styles.box} style={{ "--wide": box.look?.wide ?? .7 } as CSSProperties} onClick={() => void go()} aria-label={open ? `Open the ${box.packs} packs` : "Open the box"}><BoxPhoto box={box} eager /></button>
      </div>
      <p className={styles.say}><b>{open ? (many ? `${come.length} cards` : card!.name) : shortName(box)}</b>{open ? (many ? (box.plus ? "The promo cards and the Classic pack" : "The cards that come with the box") : "The card that comes with the box") : <>{insideOf(box)}{box.price && `, ${costs(box)}`}</>}</p>
      <div className={styles.keys}>
        {open && card && <button className={pack.skip} onClick={() => { if (left.length) { binder.set({ ...binder.get(), ...Object.fromEntries(left.map((c) => [cardKey(c.url), ownedOf(c)])) }); playBook("pocket"); } else { for (const c of come) binder.toggle(ownedOf(c)); playBook("unpocket"); } }}>{left.length ? (many ? "Put them in my binder" : "Put it in my binder") : "In my binder"}</button>}
        <button className={pack.main} disabled={short} onClick={() => void go()}>{open ? `Open ${box.packs} packs` : short ? "Not enough money" : "Open the box"}</button>
      </div>
      {!open && <div hidden>{come.map((c) => <span key={c.url}><Small card={c} eager /><Small card={c} sharp eager /></span>)}</div>}
      <span hidden>{set.name}</span>
    </div>
  );
}

/** A trainer kit: no luck in it, always the same two decks. They are dealt out on the table. */
export function KitOpen({ box, decks, set, world, onInfo, onClose }: { box: BoxFace; decks: { name: string; cards: ShownCard[] }[]; set: SetFace; world: World; onInfo: (cards: ShownCard[], at: number, from: HTMLElement) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), it = useRef<HTMLButtonElement>(null), [open, setOpen] = useState(false), mine = useBinder(), busy = useRef(false), money = useMoney(), short = money !== undefined && (box.price ?? 0) > money;
  const all = decks.flatMap((d) => d.cards).filter((c) => c.url), left = all.filter((c) => !mine[cardKey(c.url)]), view = shopScene(world, set, all, undefined), style = lookOf(set.day, set.series);
  useLayoutEffect(() => { const d = ref.current!; d.showModal(); return () => d.close(); }, []);
  useEffect(() => { for (const c of decks.flatMap((d) => d.cards)) if (c.thumb) { const i = new Image(); i.src = c.thumb; } }, [decks]);
  const close = () => {
    const desk = ref.current!;
    if (desk.dataset.leaving !== undefined) return;
    if (still()) return onClose();
    desk.dataset.leaving = "";
    playBook("packDown");
    void desk.querySelector("[data-stage]")!.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(5vh) scale(.94)", offset: .55 }, { opacity: 0, transform: "translateY(5vh) scale(.94)" }], { duration: 500, easing: "cubic-bezier(.5, 0, .5, 1)", fill: "forwards" }).finished.then(onClose, onClose);
  };
  const go = async () => {
    if (busy.current || short) return;
    busy.current = true;
    playBook("packUp");
    if (!still()) await shake(it.current!);
    const was = it.current!.getBoundingClientRect(), { seen } = pulls.get();
    flushSync(() => setOpen(true));
    // They count as seen, but there is no luck to it. A second box brings no new ones.
    const first = all.some((c) => !seen[cardKey(c.url)]);
    if (money !== undefined) { pay(box.price ?? 0); gain(all, !first); }
    if (first) pulls.set(withCards(pulls.get(), all.map(asReal), asReal(box).price));
    playBook("deal");
    if (!still()) outOf(was, [...ref.current!.querySelectorAll<HTMLElement>("[data-dealt]")], 16);
  };
  const back = () => goOff(ref.current?.querySelector<HTMLElement>("[data-stage]"), () => { busy.current = false; setOpen(false); });
  const keep = () => { binder.set({ ...binder.get(), ...Object.fromEntries(left.map((c) => [cardKey(c.url), ownedOf(c)])) }); playBook("pocket"); };
  return (
    <dialog ref={ref} className={`${pack.desk} ${looks.look} ${dots.variable}`} onClickCapture={(e) => shopPress(e.target, set, { go: pack.main, tick: pack.skip, back: pack.close })} data-at={open ? "all" : "tear"} data-look={style.look} data-dots={style.era === "now" ? undefined : style.era} aria-label={box.name} onCancel={(e) => { e.preventDefault(); close(); }} onClose={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()} onPointerMove={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
      <div className={pack.scene} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {view && <img src={view.src} data-map={view.map && ""} style={view.map && ({ "--w": view.map.w, "--h": view.map.h } as CSSProperties)} onLoad={(e) => { e.currentTarget.dataset.here = ""; }} alt="" referrerPolicy="no-referrer" />}
      </div>
      {!open ? (
        <div data-stage className={`${pack.stage} ${styles.stage}`}>
          <div className={styles.table}><button ref={it} className={styles.box} style={{ "--wide": box.look?.wide ?? .7 } as CSSProperties} onClick={() => void go()} aria-label="Open the box"><BoxPhoto box={box} eager /></button></div>
          <p className={styles.say}><b>{set.name.replace(/ \(.*/, "").replace("trainer", "Trainer")}</b>{insideOf(box)}{box.price && `, ${costs(box)}`}</p>
          <div className={styles.keys}><button className={pack.main} disabled={short} onClick={() => void go()}>{short ? "Not enough money" : "Open the box"}</button></div>
        </div>
      ) : (
        <div data-stage className={styles.dealt}>
          {decks.map((d) => (
            <section key={d.name} aria-label={d.name}>
              <h2>{d.name}</h2>
              <ol>{d.cards.map((c) => <li key={c.number} data-dealt><button onClick={(e) => onInfo([c], 0, e.currentTarget)} title={c.name} aria-label={c.name}><Small card={c} eager />{c.url ? <OwnedMark url={c.url} /> : <span>{c.name}</span>}</button></li>)}</ol>
            </section>
          ))}
          <div className={styles.keys}><button className={pack.skip} onClick={back}>Back to the box</button><button className={pack.main} disabled={!left.length} onClick={keep}>Put all in my binder</button></div>
        </div>
      )}
      <button className={pack.close} onClick={open ? back : close} aria-label={open ? "Back to the box" : "Close"}>{open ? <ArrowLeft size={24} aria-hidden /> : <X size={24} aria-hidden />}</button>
    </dialog>
  );
}
