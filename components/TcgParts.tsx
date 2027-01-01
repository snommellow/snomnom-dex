"use client";

// What the shelf of sets and their binders share.
import { createContext, useState, type CSSProperties, type ReactNode } from "react";
import { Crown, Diamond, Sparkle, Star } from "lucide-react";
import type { OwnedCard } from "@/lib/binder";
import type { SetHistory } from "@/lib/tcgHistory";
import { packPicture, type PackLook } from "@/lib/packLook";
import { rareMarks } from "@/lib/rareMarks";
import { costs, shortly, everyPack, type SetFace, type ShownCard } from "@/lib/tcgSets";
import { BACK } from "./flyCard";
import RareMarks from "./RareMarks";
import tag from "./Worth.module.css";
import styles from "./TcgClient.module.css";

/** Every set there is, for what is opened deep down in one of them. */
export const AllSets = createContext<SetFace[]>([]);
const files = new Map<string, Promise<unknown>>();
export function load<T>(file: string, from = "tcg-sets"): Promise<T> {
  let asked = files.get(`${from}/${file}`) as Promise<T> | undefined;
  if (!asked) {
    asked = fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/${from}/${encodeURIComponent(file)}.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<T>; });
    files.set(`${from}/${file}`, asked);
    asked.catch(() => files.delete(`${from}/${file}`));
  }
  return asked;
}
/** What the cards of a set went for before. */
export const loadHistory = (set: string) => load<SetHistory>(set, "tcg-history");
export const dateOf = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString("en-US", { month: "long", year: "numeric" });
/** As it goes into the binder. */
export const ownedOf = (c: ShownCard): OwnedCard => ({ url: c.url, name: c.name, set: c.set.name, ...(c.id ? { id: c.id } : c.who ? { who: c.who } : {}) });
export type PickCard = (cards: ShownCard[], at: number, from: HTMLElement) => void;

const fetched = new Set<string>();
/** The pictures of all its packs, before they are needed. */
export function readyPacks(set: SetFace) {
  for (const src of everyPack(set).packs) if (!fetched.has(src)) { fetched.add(src); const img = new Image(); img.decoding = "async"; img.src = packPicture(src); }
}
/** One pack out of its photo. Until all of it is there it is only a shape in its colour, never half a picture. */
/** Those that were seen already: one that turns up somewhere else is there from its first moment, or it would blink on its way. */
const SEEN = new Set<string>();
export function PackPhoto({ src, look, eager }: { src: string; look?: PackLook | null; eager?: boolean }) {
  const small = packPicture(src), [is, setIs] = useState<"here" | "small-failed" | undefined>(() => (SEEN.has(small) ? "here" : undefined)), [known] = useState(is === "here"), [x, y, w, h] = look?.box ?? [0, 0, 1, 1];
  return <>
    {is !== "here" && <i className={styles.soon} aria-hidden style={{ background: look?.color }} />}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img ref={(img) => { if (img?.complete && img.naturalWidth) setIs("here"); }} src={is === "small-failed" ? src : small} onLoad={() => { if (is !== "small-failed") SEEN.add(small); setIs("here"); }} onError={() => { if (small !== src) setIs("small-failed"); }} data-here={is === "here" || undefined} alt="" loading={eager || known ? "eager" : "lazy"} decoding={known ? "sync" : "async"} style={{ left: `${(-x / w) * 100}%`, top: `${(-y / h) * 100}%`, width: `${100 / w}%`, height: `${100 / h}%`, clipPath: look?.cut }} />
  </>;
}
/** Its booster pack, cut out of its photo, with the others of the app behind it. Promos never came in one: those have a card's back, or the box they are in. */
export function Pack({ set, spot, eager }: { set: SetFace; eager?: boolean; /** Its binder comes out of this one. */ spot?: boolean }) {
  return (
    <span className={styles.pack} data-count={set.packs.length} data-spot={spot ? set.id : undefined}>
      {(set.packs.length ? set.packs : [set.box?.photo ?? BACK]).map((src, i) => {
        const look = set.packs.length ? set.looks?.[i] : set.box?.look;
        return (
          <span key={src} data-none={(!set.packs.length && !set.box) || undefined} data-box={(!set.packs.length && !!set.box) || undefined} data-wide={!!look?.wide || undefined} style={look?.wide ? { "--wide": look.wide } as CSSProperties : undefined}>
            <PackPhoto src={src} look={look} eager={eager} />
          </span>
        );
      })}
    </span>
  );
}
/** One of its packs only. */
export const onePack = (set: SetFace, i: number): SetFace => ({ ...set, packs: set.packs.slice(i, i + 1), looks: [set.looks?.[i] ?? null] });
/** One of its packs in front in the middle, and its other designs looking out from behind it, to the right and to the left in turn. */
export function PackStack({ set }: { set: SetFace }) {
  const all = everyPack(set), n = Math.max(1, all.packs.length), sides = Math.ceil((n - 1) / 2);
  return <span className={styles.stack} style={{ "--sides": sides, "--tight": Math.min(1, 2 / Math.max(1, sides)) } as CSSProperties}>{Array.from({ length: n }, (_, i) => <span key={i} data-design={i} style={{ "--k": Math.ceil(i / 2), "--way": i % 2 ? 1 : -1, zIndex: 20 - i } as CSSProperties}><Pack eager set={all.packs.length ? onePack(all, i) : all} /></span>)}</span>;
}
export const MARKS = { crown: Crown, star: Star, shiny: Sparkle, diamond: Diamond };
/** What it goes for, or the marks of how rare it is. */
export function Worth({ card, marks, whole, silent }: { card: ShownCard; /** Its marks say nothing by themselves. */ silent?: boolean; marks?: boolean; /** With room for all of a long price. */ whole?: boolean }) {
  const own = marks ? rareMarks(card) : [], long = costs(card), few = shortly(card), price = whole || few === long ? long : <><span className={tag.long}>{long}</span><span className={tag.short}>{few}</span></>;
  if (!own.length) return card.price ? <em>{price}</em> : card.rare ? <em data-rare>{card.rare}</em> : null;
  return <em className={tag.tag} data-priced={card.price ? "" : undefined}><span className={tag.marks} data-marks data-many={own.length > 2 || undefined}><RareMarks marks={own} title={card.rare} silent={silent} /></span>{!!card.price && price}</em>;
}
export function Logo({ set, children = null }: { set: SetFace; /** What to show when it has none. */ children?: ReactNode }) {
  const [bad, setBad] = useState(false);
  // eslint-disable-next-line @next/next/no-img-element
  return set.logo && !bad ? <img className={styles.logo} src={set.logo} alt="" loading="lazy" decoding="async" onError={() => setBad(true)} /> : children;
}
/** The picture of a card, small, or `sharp` where it is shown large. It always says which card it is, so that one put back finds its place. */
export function Small({ card, eager, sharp, now }: { card: ShownCard; eager?: boolean; sharp?: boolean; /** Never a moment without its picture. */ now?: boolean }) {
  const [bad, setBad] = useState(0), src = [...(sharp ? [card.url, card.thumb] : [card.thumb, card.url]), BACK].slice(bad).find(Boolean)!;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" data-back={bad > 1 || undefined} data-card={card.url || undefined} loading={eager ? "eager" : "lazy"} decoding={now ? "sync" : "async"} draggable={false} onError={() => setBad((b) => Math.min(2, b + 1))} />;
}

