"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Money from "./Money";
import { usePrices } from "./usePrices";
import { useMoney } from "./useWallet";
import { ChevronLeft, ChevronRight, Info, Minus, Plus, X } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { affords, costs, dollars, stocked, type SetFace, type ShownCard } from "@/lib/tcgSets";
import { mascotOf, plainName, type Mascot } from "@/lib/mascot";
import { moodOf, naturesOf, talkOf, type Facts, type Self } from "@/lib/shopTalk";
import type { Character, Nature } from "@/lib/characters";
import { insideOf, shortName, type BoxFace } from "@/lib/bundles";
import BoxPhoto from "./BoxPhoto";
import Shopkeeper from "./Shopkeeper";
import { Logo, onePack, Pack } from "./TcgParts";
import { gameShop, genOf, oldSprite } from "@/lib/shopGame";
import ShopDecor, { useDecor } from "./ShopDecor";
import { dots } from "./dots";
import styles from "./PackShop.module.css";

const ALL = 30;
/** So many boxes stand on it at once; where it is narrow there are three more places. */
const BOXES = 15, PLACES = 18;
/** Who was there the last time: then it is somebody else. */
let last: number | undefined;
export interface Shift { who: Mascot; mood: Nature; seed: number; self?: Self; ties: { rival?: string; prey?: string; friend?: string } }
export async function shiftOf(keepers: Mascot[], cards: ShownCard[]): Promise<Shift | undefined> {
  const others = keepers.length > 1 ? keepers.filter((k) => k.look !== last) : keepers, who = others[Math.floor(Math.random() * others.length)];
  if (!who) return;
  const is = await import("@/lib/characters.json").then(({ default: all }) => (all as unknown as Record<string, Character>)[who.id]).catch(() => undefined);
  const known = (ids?: number[]) => { const c = cards.find((x) => x.id && x.id !== who.id && ids?.includes(x.id)); return c && plainName(c.name); };
  return { who, mood: moodOf(naturesOf(who.id, is?.natures)), seed: Math.random(), self: is, ties: { rival: known(is?.rivals), prey: known(is?.hunts), friend: known(is?.likes) } };
}
export const atWork = (s: Shift) => { last = s.who.look; };
/** The rack in the shop: thirty packs, and one takes as many as one likes. */
export default function PackShop({ set, first, keepers, facts, cards, types, fliers, side: start = "packs", onTake, onBox, onInfo, onClose }: { /** Which of both is on the shelf first. */ side?: "packs" | "boxes"; /** One of the boxes was bought. */ onBox: (box: BoxFace, /** Where it stood. */ from?: DOMRect) => void; /** Who can mind it: every time another one. */ keepers: Mascot[]; /** What it has to tell. */ facts: Facts; cards: ShownCard[]; /** By number. */ types: string[][]; /** Who stays in the air. */ fliers?: number[]; onClose: () => void; set: SetFace; /** The kind that was tapped. */ first: number; onTake: (kinds: number[], from: DOMRect[]) => void; onInfo: () => void }) {
  const kinds = set.packs.length, [order] = useState(() => stocked(kinds, ALL)), kindOf = (i: number) => order[i].kind;
  const game = gameShop(set.day), decor = useDecor(genOf(set.day, cards.flatMap((c) => c.id ?? [])));
  const rack = useRef<HTMLOListElement>(null), [taken, setTaken] = useState<number[]>([]), [kind, setKind] = useState(first), [leaving, setLeaving] = useState(false), [touched, setTouched] = useState(false);
  // The boxes stand on the same boards, each in a row of its own from the top down.
  const boxes = set.boxes ?? [], [side, setSide] = useState(boxes.length ? start : "packs"), [box, setBox] = useState(0);
  const [turning, setTurning] = useState(0), pages = Math.ceil(boxes.length / BOXES), [page, setPage] = useState(0), [clear, setClear] = useState(false), at = (i: number) => boxes[(page * BOXES + i) % boxes.length];
  /** The next boxes: these go, and those come down where they stood. */
  const leaf = (by: number) => { if (clear) return; playBook("stockBoxes"); setTurning((t) => t + 1); setClear(true); setTimeout(() => { setPage((p) => (p + by + pages) % pages); setBox(0); setClear(false); setTurning((t) => t + 1); }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 420); };
  useEffect(() => { if (!turning) return; const done = setTimeout(() => setTurning(0), 900); return () => clearTimeout(done); }, [turning]);
  /** One lot goes back into the shelf from left to right, and the other comes down on the boards right behind it. */
  const turn = (next: "packs" | "boxes") => { if (next === side) return; playBook(next === "boxes" ? "stockBoxes" : "stockPacks"); setTip(-1); setTurning((t) => t + 1); setSide(next); };
  const picked = at(box), money = useMoney(), over = (sum = 0) => (money === undefined ? 0 : Math.max(0, sum - money)), buy = (i: number) => { const it = at(i); if (over(it.price)) return; playBook("packUp"); if (matchMedia("(prefers-reduced-motion: reduce)").matches) return onBox(it); setBox(i); setLeaving(true); setTimeout(() => onBox(it, rack.current?.parentElement?.querySelectorAll("[data-kind] > span")[i]?.getBoundingClientRect()), 150); };
  const toggle = (i: number) => {
    const on = !taken.includes(i);
    playBook(on ? "packUp" : "packDown");
    setTip(-1);
    setKind(kindOf(i));
    setTouched(true);
    setTaken(on ? [...taken, i] : taken.filter((t) => t !== i));
  };
  /** So many: some of every version, but in the app first those of the one that was touched last, as other cards are in the others. */
  const nth = (i: number) => order.slice(0, i).filter((o) => o.kind === kindOf(i)).length;
  const take = (n: number) => {
    const goal = Math.max(0, Math.min(ALL, n));
    if (goal === taken.length) return;
    setTip(-1);
    if (goal < taken.length) return setTaken(taken.slice(0, goal));
    const rest = Array.from({ length: ALL }, (_, i) => i).filter((i) => !taken.includes(i)).sort((a, b) => (set.series === "tcgp" ? Number(kindOf(a) !== kind) - Number(kindOf(b) !== kind) : nth(a) - nth(b)) || a - b);
    setTaken([...taken, ...rest.slice(0, goal - taken.length)]);
  };
  const go = () => {
    if (short) return;
    const list = taken.length ? taken : [Array.from({ length: ALL }, (_, i) => i).find((i) => kindOf(i) === kind) ?? 0], packs = [...rack.current!.querySelectorAll<HTMLElement>("button")];
    const from = list.map((i) => packs[i].getBoundingClientRect()), send = () => onTake(list.map(kindOf), from);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return send();
    // Everything else makes way, and they go on from where they are.
    setLeaving(true);
    playBook("packUp");
    setTimeout(() => onTake(list.map(kindOf), list.map((i) => packs[i].getBoundingClientRect())), 150);
  };
  // The one that is opened when none was taken.
  const alone = Array.from({ length: ALL }, (_, i) => i).find((i) => kindOf(i) === kind) ?? 0;
  const n = taken.length, sum = side === "boxes" ? picked.price : set.price && set.price * Math.max(1, n), short = over(sum), can = affords(money, set.price, ALL), cost = set.price && costs({ price: set.price * Math.max(1, n), guess: set.guess }), [tip, setTip] = useState(-1);
  const [shift, setShift] = useState<Shift>(), all = useRef({ keepers, cards });
  useEffect(() => {
    let gone = false;
    void shiftOf(all.current.keepers, all.current.cards).then((s) => { if (gone || !s) return; atWork(s); setShift(s); });
    return () => { gone = true; };
  }, []);
  // In the app every pack is about somebody else.
  const about = (kind: number) => (kinds > 1 && cards.some((c) => c.from?.length === 1 && c.from[0] === kind) ? mascotOf(cards, kind, {})?.name : undefined);
  const talk = useMemo(() => {
    if (!shift) return;
    let n = shift.seed;
    return talkOf({ id: shift.who.id, name: shift.who.name, type: types[shift.who.id]?.[0], mood: shift.mood, facts, self: shift.self, ties: shift.ties, random: () => (n = (n * 7.13 + .37) % 1) });
  }, [shift, facts, types]);
  const { shown } = usePrices(), paying = money !== undefined && !!sum, lately = !shown?.packs ? " these days" : shown.coins ? "" : " back then";
  const line = !talk ? "" : leaving ? talk.bye : short && (n || side === "boxes") ? `That is ${dollars(sum!)}. You need ${dollars(short)} more.` : tip >= 0 ? talk.tips[tip % talk.tips.length] : side === "boxes" ? `${shortName(picked)}: ${insideOf(picked)}.${picked.price ? ` ${costs(picked)}${lately}.` : ""}` : !n ? (touched ? talk.back : talk.hello) : `${talk.taken(n, n === ALL, n === 1 ? about(kindOf(taken[0])) : undefined)}${cost ? ` ${cost}${lately}.` : ""}`;
  return (
    <div className={`${styles.shop} ${dots.variable}`} data-era={game.era} data-game={game.code || undefined} data-leaving={leaving || undefined} style={{ "--c": set.looks?.[first]?.color ?? set.looks?.[0]?.color ?? "#2b62c9" } as CSSProperties}>
      <header className={styles.sign}>
        <Logo set={set}><h2>{set.name}</h2></Logo>
        {money !== undefined && <p className={styles.purse} aria-label="Your money"><Money of={money} short /></p>}
        <button data-press="back" onClick={onClose} aria-label="Close"><X size={24} aria-hidden /></button>
      </header>
      <i className={styles.plank} data-ledge="0" aria-hidden /><ShopDecor decor={decor} at="ground" />
      <div className={styles.floor}>
      <div className={styles.case} data-ledge="18"><i aria-hidden /><ShopDecor decor={decor} at="shelf" fliers={fliers} not={shift?.who.id} /><ol ref={rack} className={styles.rack} data-turning={!!turning || undefined} data-off={side === "boxes" || undefined} inert={side === "boxes"} aria-label="Packs on the shelf">
        {Array.from({ length: ALL }, (_, i) => {
          const at = taken.indexOf(i);
          return (
            <li key={i} style={{ "--i": i, "--row": order[i].row } as CSSProperties}>
              <button data-pack={kindOf(i)} data-goes={leaving && (at >= 0 || (!n && i === alone)) || undefined} aria-pressed={at >= 0} aria-label={`Pack ${i + 1}${kinds > 1 ? `, kind ${kindOf(i) + 1}` : ""}`} disabled={leaving} onClick={() => toggle(i)}>
                <Pack set={onePack(set, kindOf(i))} />
                {at >= 0 && <b>{at + 1}</b>}
              </button>
              {!!set.price && i % 5 === 2 && <small aria-hidden>{costs(set)}</small>}
            </li>
          );
        })}
      </ol>
      {boxes.length > 0 && <ol className={styles.boxes} data-turning={!!turning || undefined} data-on={(side === "boxes" && !clear) || undefined} inert={side !== "boxes"} aria-label="Boxes on the shelf">
        {Array.from({ length: PLACES }, (_, i) => { const b = at(i); return (
          <li key={i} style={{ "--i": i } as CSSProperties}><button data-kind={b.kind} style={{ "--wide": b.look?.wide ?? .7 } as CSSProperties} data-goes={(leaving && i === box) || undefined} aria-pressed={i === box} aria-label={`${shortName(b)}, ${insideOf(b)}`} disabled={leaving} onClick={() => { if (i === box) return buy(i); playBook("packUp"); setBox(i); }}><BoxPhoto box={b} /></button>{b.price && <small aria-hidden>{costs(b)}</small>}</li>
        ); })}
      </ol>}
      {pages > 1 && <div className={styles.leaf} data-on={side === "boxes" || undefined} inert={side !== "boxes"} role="group" aria-label="More boxes"><button data-press="swap" onClick={() => leaf(-1)} aria-label="The boxes before"><ChevronLeft size={26} strokeWidth={3} aria-hidden /></button><button data-press="swap" onClick={() => leaf(1)} aria-label="More boxes"><ChevronRight size={26} strokeWidth={3} aria-hidden /></button></div>}
      </div>
      </div>
      {shift && <Shopkeeper who={shift.who} flies={!!fliers?.includes(shift.who.id)} mood={shift.mood} sprite={oldSprite(game, shift.who.look)} line={line} onTap={() => setTip(tip + 1)} />}
      <footer className={styles.counter} data-ledge="0">
        <button className={styles.info} data-press="info" onClick={onInfo}><Info size={21} aria-hidden />More info</button>
        {boxes.length > 0 && <div className={`${styles.many} ${styles.which}`} data-side={side} role="group" aria-label="On the shelf"><button data-press="swap" aria-pressed={side === "packs"} onClick={() => turn("packs")}>Packs</button><button data-press="swap" aria-pressed={side === "boxes"} onClick={() => turn("boxes")}>Boxes</button></div>}
        <div className={styles.amount}><div className={styles.many} data-off={side === "boxes" || undefined} inert={side === "boxes"} role="group" aria-label="How many packs">
          <button data-press="less" onClick={() => take(n - 1)} disabled={!n} aria-label="One less"><Minus size={21} strokeWidth={3} aria-hidden /></button>
          <output aria-live="polite">{n || 1}</output>
          <button data-press="tick" onClick={() => take(Math.max(1, n) + 1)} disabled={Math.max(1, n) >= can} aria-label="One more"><Plus size={21} strokeWidth={3} aria-hidden /></button>
          {[10, ALL].map((x) => <button key={x} data-press="tick" aria-pressed={n === x} disabled={x > can} onClick={() => take(n === x ? 0 : x)}>{x === ALL ? "All 30" : x}</button>)}
          {can < ALL && <button data-press="tick" aria-pressed={can > 0 && n === can && n !== 10} disabled={!can} aria-label={`As many as you can pay: ${can}`} onClick={() => take(n === can ? 0 : can)}>Max</button>}
        </div>{boxes.length > 0 && <p className={styles.many} data-off={side === "packs" || undefined} aria-hidden={side === "packs"}><span key={picked.id}>{insideOf(picked)}</span></p>}</div>
        <button className={styles.go} data-press="go" disabled={leaving || short > 0} onClick={side === "boxes" ? () => buy(box) : go}>{([["Take the box", !paying && side === "boxes"], [`Open ${Math.max(2, n)} packs`, !paying && side === "packs" && n > 1], ["Open the pack", !paying && side === "packs" && n < 2], ["Not enough money", short > 0], [`Pay ${dollars(sum ?? 0)}`, paying && !short]] as const).map(([text, on], i) => (i || boxes.length > 0) && (i < 3 || paying) && <span key={i} data-off={!on || undefined} aria-hidden={!on}>{text}</span>)}</button>
      </footer>
    </div>
  );
}
