"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { asReal } from "@/lib/priceMode";
import { flushSync } from "react-dom";
import { ArrowLeft, X } from "lucide-react";
import { binder } from "@/lib/binder";
import { playBook } from "@/lib/bookSounds";
import { insideOf, shortName, type BoxFace, type BoxKind } from "@/lib/bundles";
import { cardKey } from "@/lib/fullArtCards";
import { pulls, withCards } from "@/lib/pulls";
import { lookOf } from "@/lib/shopGame";
import { shopScene, type ShopScene, type World } from "@/lib/shopPlace";
import { costs, mixed, type SetFace, type ShownCard } from "@/lib/tcgSets";
import BoxPhoto from "./BoxPhoto";
import { dots } from "./dots";
import { goOff } from "./leave";
import { OwnedMark, useBinder } from "./Owned";
import { still } from "./PackCards";
import { gain, pay, useMoney } from "./useWallet";
import { shopPress } from "./shopPress";
import Tilt from "./Tilt";
import { onePack, ownedOf, Pack, Small, Worth } from "./TcgParts";
import looks from "./GameLook.module.css";
import pack from "./TcgPack.module.css";
import styles from "./BoxOpen.module.css";

/** Those with a lid on top: it comes off. Out of the others the packs come up behind. */
const LID = new Set<BoxKind>(["etb", "center", "bundle", "display", "build", "kit"]);
/** So many packs are seen standing in it. */
const SEEN = 5;
const FREE = "cubic-bezier(.2, .8, .25, 1)";
const middle = (b: DOMRect) => ({ x: b.left + b.width / 2, y: b.top + b.height / 2 });
const done = (all: (Animation | undefined)[]) => Promise.all(all.map((a) => a?.finished)).catch(() => {});
/** A short press on the lid, before it gives. */
const press = (el: HTMLElement) => done([el.animate([{ transform: "none" }, { transform: "scale(1.025, .955)" }, { transform: "scale(.995, 1.012)" }], { duration: 170, easing: "ease-in-out" })]);
/** The lid lifts off and is gone, and what is in the box stands up. */
function unpack(el: HTMLElement) {
  const lid = el.querySelector<HTMLElement>("[data-lid]"), packs = [...el.querySelectorAll<HTMLElement>("[data-in] > span")];
  void lid?.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(-46%) rotate(-3deg)", opacity: 1, offset: .5 }, { transform: "translate(7%, -78%) rotate(9deg)", opacity: 0 }], { duration: 430, easing: "cubic-bezier(.25, .7, .45, 1)", fill: "forwards" });
  return done(packs.map((p, i) => p.animate([{ translate: "0 62%" }, { translate: "0 -5%", offset: .72 }, { translate: "0 0" }], { duration: 400, delay: (lid ? 110 : 0) + i * 36, easing: "cubic-bezier(.25, .7, .3, 1)", fill: "backwards" })));
}
/** Each of them up out of the box at `from`, and on to where it belongs, one after the other. */
function outOf(from: DOMRect, all: HTMLElement[], gap: number) {
  const a = middle(from), top = from.top + from.height * .2;
  all.forEach((el, i) => {
    const box = el.getBoundingClientRect(), b = middle(box), small = Math.min(1, (from.width * .36) / box.width), x = a.x - b.x;
    el.animate([{ transform: `translate(${x}px, ${top - b.y}px) scale(${small})`, opacity: 0 }, { transform: `translate(${x * .82}px, ${top - from.height * .34 - b.y}px) scale(${small * 1.25})`, opacity: 1, offset: .32 }, { transform: "none", opacity: 1 }], { duration: 600, delay: i * gap, easing: FREE, fill: "backwards" });
  });
}
/** The box itself: in one piece, or open with its packs standing in it. */
function TheBox({ box, off, packs = [] }: { box: BoxFace; off: boolean; /** Those that are seen in it. */ packs?: SetFace[] }) {
  const lid = LID.has(box.kind);
  return <>
    {off && packs.length > 0 && <span data-in className={styles.inside} aria-hidden>{packs.map((p, i) => <span key={i} style={{ "--d": i - (packs.length - 1) / 2, zIndex: -Math.round(Math.abs(i - (packs.length - 1) / 2) * 2) } as CSSProperties}><Pack set={p} eager /></span>)}</span>}
    <span className={styles.body} data-cut={(off && lid) || undefined}><BoxPhoto box={box} eager /></span>
    {off && lid && <span data-lid className={styles.lid} aria-hidden><BoxPhoto box={box} eager /></span>}
  </>;
}

/** A trainer box or a bundle on the table: its lid comes off, its packs stand up in it, and the card that comes along is the first out of it. */
export default function BoxOpen({ box, set, shelf, from, promos, extra, owned, onPacks, onPaid }: { /** It was paid for at the till. */ owned?: boolean; /** It was paid for: from now on its packs are one's own. */ onPaid: (packs: number[]) => void; box: BoxFace; set: SetFace; /** With all of its designs. */ shelf: SetFace; /** Where it stood in the shop. */ from: () => DOMRect | undefined; /** It has one of these, or all of them. */ promos: ShownCard[]; /** The cards its extra pack is filled from. */ extra?: ShownCard[]; /** Which packs are in it, and where each is. */ onPacks: (kinds: number[], from: DOMRect[]) => void }) {
  const [come] = useState(() => { const any = (of: ShownCard[], n: number) => { const left = [...of]; return Array.from({ length: Math.min(n, of.length) }, () => left.splice(Math.floor(Math.random() * left.length), 1)[0]); }; return [...(box.all ? promos : any(promos, 1)), ...any(extra ?? [], box.plus?.[1] ?? 0)]; }), card = come[0] as ShownCard | undefined, many = come.length > 1, [off, setOff] = useState(false), [open, setOpen] = useState(false), it = useRef<HTMLButtonElement>(null), out = useRef<HTMLDivElement>(null), busy = useRef(false), mine = useBinder();
  const [kinds] = useState(() => mixed(shelf.packs.length, box.packs, `${Math.random()}`));
  const money = useMoney(), short = !owned && !off && money !== undefined && (box.price ?? 0) > money;
  // It comes from where it stood.
  useLayoutEffect(() => {
    const el = it.current!, was = from();
    if (!was?.width || still()) return;
    el.style.animation = "none";
    const now = el.getBoundingClientRect(), a = middle(was), b = middle(now), x = a.x - b.x, y = a.y - b.y, size = was.width / now.width;
    el.animate([{ transform: `translate(${x}px, ${y}px) scale(${size})` }, { transform: `translate(${x * .42}px, ${y * .42 - 34}px) scale(${size + (1 - size) * .66})`, offset: .45, easing: "cubic-bezier(.3, .3, .3, 1)" }, { transform: "none" }], { duration: 460, easing: "cubic-bezier(.4, 0, .8, .7)" });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- only as it comes
  /** Paid the moment it is opened. */
  const buy = () => { if (owned) return onPaid(kinds); if (money === undefined) return; pay(box.price ?? 0); onPaid(kinds); };
  const left = come.filter((c) => !mine[cardKey(c.url)]);
  const packsOut = () => { const all = [...it.current!.querySelectorAll<HTMLElement>("[data-in] > span")].map((p) => p.getBoundingClientRect()); onPacks(kinds, kinds.map((_, i) => all[i % all.length] ?? it.current!.getBoundingClientRect())); };
  const go = async () => {
    if (busy.current || short) return;
    busy.current = true;
    const el = it.current!;
    if (open) return packsOut();
    playBook("packUp");
    if (!still()) await press(el);
    buy();
    if (card) { if (money !== undefined) gain(come); pulls.set(withCards(pulls.get(), come)); }
    flushSync(() => setOff(true));
    playBook("unpocket");
    if (!still()) await unpack(el);
    if (!it.current) return;
    if (!card) return packsOut();
    const was = el.getBoundingClientRect();
    flushSync(() => setOpen(true));
    busy.current = false;
    if (still()) return;
    const now = el.getBoundingClientRect(), a = middle(was), b = middle(now);
    el.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(${was.width / now.width})` }, { transform: "none" }], { duration: 560, easing: "cubic-bezier(.35, .05, .15, 1)" });
    outOf(was, [...out.current!.children] as HTMLElement[], 90);
  };
  return (
    <div data-stage className={`${pack.stage} ${styles.stage}`} data-open={open || undefined}>
      <div className={styles.table}>
        {open && card && <div ref={out} className={styles.promos} data-many={many || undefined} style={{ "--n": come.length } as CSSProperties}>{come.map((c) => <div key={c.url} className={styles.promo}><Tilt><span className={styles.card}><Small card={c} sharp eager now /><OwnedMark url={c.url} /></span></Tilt><Worth card={c} /></div>)}</div>}
        <button ref={it} className={styles.box} style={{ "--wide": box.look?.wide ?? .7 } as CSSProperties} onClick={() => void go()} aria-label={open ? `Open the ${box.packs} packs` : "Open the box"}><TheBox box={box} off={off} packs={kinds.slice(0, SEEN).map((k) => onePack(shelf, k))} /></button>
      </div>
      <p className={styles.say}><b>{open ? (many ? `${come.length} cards` : card!.name) : shortName(box)}</b>{open ? (many ? (box.plus ? "The promo cards and the Classic pack" : "The cards that come with the box") : "The card that comes with the box") : <>{insideOf(box)}{box.price && !owned && `, ${costs(box)}`}</>}</p>
      <div className={styles.keys}>
        {open && card && <button className={pack.skip} onClick={() => { if (left.length) { binder.set({ ...binder.get(), ...Object.fromEntries(left.map((c) => [cardKey(c.url), ownedOf(c)])) }); playBook("pocket"); } else { for (const c of come) binder.toggle(ownedOf(c)); playBook("unpocket"); } }}>{left.length ? (many ? "Put them in my binder" : "Put it in my binder") : "In my binder"}</button>}
        <button className={pack.main} disabled={short} onClick={() => void go()}>{open ? `Open ${box.packs} packs` : short ? "Not enough money" : "Open the box"}</button>
      </div>
      {!open && <div hidden>{come.map((c) => <span key={c.url}><Small card={c} eager /><Small card={c} sharp eager /></span>)}{[...new Set(kinds)].map((k) => <Pack key={k} set={onePack(shelf, k)} eager />)}</div>}
      <span hidden>{set.name}</span>
    </div>
  );
}

/** A trainer kit: no luck in it, always the same two decks. They are dealt out on the table. */
export function KitOpen({ place, box, decks, set, world, onTorn, onInfo, onClose }: { /** It was paid for at the till: called when it is open. */ onTorn?: () => void; box: BoxFace; decks: { name: string; cards: ShownCard[] }[]; set: SetFace; world: World; /** Picked for the bag it is out of. */ place?: ShopScene; onInfo: (cards: ShownCard[], at: number, from: HTMLElement) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), it = useRef<HTMLButtonElement>(null), [off, setOff] = useState(false), [open, setOpen] = useState(false), mine = useBinder(), busy = useRef(false), money = useMoney(), short = !onTorn && money !== undefined && (box.price ?? 0) > money;
  const all = decks.flatMap((d) => d.cards).filter((c) => c.url), left = all.filter((c) => !mine[cardKey(c.url)]), view = place ?? shopScene(world, set, all, undefined), style = lookOf(set.day, set.series);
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
    if (!still()) { await press(it.current!); flushSync(() => setOff(true)); void unpack(it.current!); await new Promise((r) => setTimeout(r, 260)); }
    if (!it.current) return;
    const was = it.current.getBoundingClientRect(), { seen } = pulls.get();
    flushSync(() => setOpen(true));
    // They count as seen, but there is no luck to it. A second box brings no new ones.
    const first = all.some((c) => !seen[cardKey(c.url)]);
    onTorn?.();
    if (money !== undefined) { if (!onTorn) pay(box.price ?? 0); gain(all, !first); }
    if (first) pulls.set(withCards(pulls.get(), all.map(asReal), asReal(box).price));
    playBook("deal");
    if (!still()) outOf(was, [...ref.current!.querySelectorAll<HTMLElement>("[data-dealt]")], 16);
  };
  const back = () => goOff(ref.current?.querySelector<HTMLElement>("[data-stage]"), () => { busy.current = false; setOff(false); setOpen(false); });
  const keep = () => { binder.set({ ...binder.get(), ...Object.fromEntries(left.map((c) => [cardKey(c.url), ownedOf(c)])) }); playBook("pocket"); };
  return (
    <dialog ref={ref} className={`${pack.desk} ${looks.look} ${dots.variable}`} onClickCapture={(e) => shopPress(e.target, set, { go: pack.main, tick: pack.skip, back: pack.close })} data-at={open ? "all" : "tear"} data-look={style.look} data-dots={style.era === "now" ? undefined : style.era} aria-label={box.name} onCancel={(e) => { e.preventDefault(); close(); }} onClose={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()} onPointerMove={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
      <div className={pack.scene} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {view && <img src={view.src} data-map={view.map && ""} style={view.map && ({ "--w": view.map.w, "--h": view.map.h } as CSSProperties)} onLoad={(e) => { e.currentTarget.dataset.here = ""; }} alt="" referrerPolicy="no-referrer" />}
      </div>
      {!open ? (
        <div data-stage className={`${pack.stage} ${styles.stage}`}>
          <div className={styles.table}><button ref={it} className={styles.box} style={{ "--wide": box.look?.wide ?? .7 } as CSSProperties} onClick={() => void go()} aria-label="Open the box"><TheBox box={box} off={off} /></button></div>
          <p className={styles.say}><b>{set.name.replace(/ \(.*/, "").replace("trainer", "Trainer")}</b>{insideOf(box)}{box.price && !onTorn && `, ${costs(box)}`}</p>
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
          <div className={styles.keys}><button className={pack.skip} onClick={onTorn ? close : back}>{onTorn ? "Back to your bag" : "Back to the box"}</button><button className={pack.main} disabled={!left.length} onClick={keep}>Put all in my binder</button></div>
        </div>
      )}
      <button className={pack.close} onClick={open && !onTorn ? back : close} aria-label={open && !onTorn ? "Back to the box" : "Close"}>{open && !onTorn ? <ArrowLeft size={24} aria-hidden /> : <X size={24} aria-hidden />}</button>
    </dialog>
  );
}
