"use client";

import { memo, useState, type ReactNode } from "react";
import { iconOf } from "@/lib/menuIcons";
import type { SetBook } from "@/lib/setShelf";
import { placePicture, smallPlace } from "@/lib/shopPlace";
import { grainStyle } from "@/lib/grain";
import { costs, showCard, type SetFace } from "@/lib/tcgSets";
import BookCover from "./BookCover";
import CardImage from "./CardImage";
import { useNear } from "./CardSlot";
import { BACK } from "./flyCard";
import { Side } from "./SpineFace";
import { load, Logo, Pack, Small } from "./TcgParts";
import book from "./Book.module.css";
import styles from "./TcgCover.module.css";

export type { SetBook };
export type OpenSet = (opened: { item: SetBook; book?: HTMLElement; spine?: HTMLElement }) => void;

export const tonesOf = (color: string) => ({ deep: `color-mix(in srgb, ${color} 72%, #140c2c)`, bright: `color-mix(in srgb, ${color} 42%, #fff)` });
/** The Pokémon of its best card that has one. */
export const starOf = ({ best }: SetFace) => { const id = best.find((r) => typeof r[3] === "number" && r[3])?.[3]; return id ? iconOf(id as number) : undefined; };

export function TcgSide({ item: { set, color }, className }: { item: SetBook; className?: string }) {
  const { deep, bright } = tonesOf(color);
  return <Side name={set.name} image={starOf(set)} foot={set.day.slice(0, 4)} deep={deep} band={bright} className={className} grain={grainStyle(set.grain, set.id)} />;
}

/** Where it is from, behind the cards on its cover. Until it is there, and without one, that is the colour of the book. */
export function Place({ view }: { view?: string }) {
  // Not every picture is there in a smaller size as well.
  const [whole, setWhole] = useState(false), [ready, setReady] = useState(false);
  if (!view) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={(img) => { if (img?.complete && img.naturalWidth) setReady(true); }} suppressHydrationWarning className={styles.view} data-ready={ready || undefined} src={whole ? placePicture(view) : smallPlace(view)} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onLoad={() => setReady(true)} onError={() => setWhole(true)} />;
}

/** Its pack, with its best two cards behind it: first the one with the Pokémon it is about. */
function PackArt({ set }: { set: SetFace }) {
  const all = [...(set.front ? [set.front] : []), ...(set.art ?? []), ...set.best], two = all.filter((r, i) => all.findIndex((x) => x[1] === r[1]) === i).slice(0, 2);
  return <>
    {two.map((r) => <span key={r[0]} className={styles.card}><Small card={showCard(set, r)} /></span>)}
    <Pack set={set} />
  </>;
}

/** Its finest card over the whole front, as on the books of the Pokédex: sharp, and out of focus only where something is printed on it. */
function Front({ set }: { set: SetFace }) {
  // Another one, if there is no picture of it after all.
  const [at, setAt] = useState(0), all = set.front ? [set.front, ...set.best] : [], row = all[Math.min(at, all.length - 1)];
  // There are none of its cards at all.
  if (!set.front || !row) return <div className={styles.ground}><Place view={set.view} /></div>;
  const card = showCard(set, row), whole = at === 0 && set.whole;
  return (whole ? ["", book.text] : ["", book.soft, book.softer]).map((focus) => (
    <div key={focus} className={`${styles.art} ${focus}`} data-whole={whole || undefined} data-framed={set.series === "tcgp" || undefined}>
      <CardImage url={card.url} onError={focus ? undefined : () => setAt((n) => Math.min(n + 1, all.length - 1))} />
    </div>
  ));
}

export const TcgCover = memo(function TcgCover({ item, onOpen }: { item: SetBook; onOpen?: OpenSet }) {
  const { set, series, color, mine, have = 0 } = item, title = series.replace("Pokémon TCG ", "").toUpperCase(), many = `${set.count} ${set.count === 1 ? "card" : "cards"}`, year = set.day.slice(0, 4);
  // On the shelf of its own series that needs no saying on every book.
  const among = !set.shelf, far = have >= set.count ? `All ${set.count}` : `${have} / ${set.count}`;
  const head = <div className={styles.head}><b data-long={set.name.length > 26 || undefined}>{set.name}</b><small>{among ? null : have ? far.replace(" / ", " of ") : many}{set.price ? <span data-sum className={styles.price}>{costs(set)}</span> : null}</small></div>;
  return (
    <BookCover
      id={set.id} color={color}
      spine={(className) => <TcgSide item={item} className={className} />}
      onOpen={onOpen && ((it) => onOpen({ item, book: it }))}
      onHover={() => { load(set.id).catch(() => {}); }}
      grain={grainStyle(set.grain, set.id)}
      masthead={mine ? "BINDER" : among ? year : <span style={title.length > 13 ? { letterSpacing: ".02em" } : undefined}>{title.length > 16 ? title.split(" ")[0] : title}</span>}
      corner={<span className="text-white font-black tabular-nums leading-none" style={{ fontSize: among && have ? 10 : 9, letterSpacing: ".04em", ...(among && have && !mine ? { color: "#ffe27a" } : {}) }}>{mine || !among ? year : have ? far : many}</span>}
      {...(mine ? {
        plain: true, name: null,
        art: <Fan urls={mine.best.map((c) => c.url)} view={set.view}><div className={styles.title}><Logo set={set}><b>{set.name}</b></Logo></div></Fan>,
        pills: <span className={styles.pill}>{mine.count >= set.count ? `All ${many}` : `${mine.count} of ${many}`}</span>,
      } : {
        name: null, pills: null, figure: <i className={styles.tall} />,
        art: set.packs.length ? <div className={`${styles.ground} ${styles.shop}`}><Place view={set.view} />{head}<PackArt set={set} /></div>
          // Its own name is on the card as well, so this one goes when the book is picked up.
          : <><Front set={set} /><div className={`${styles.over} ${set.front ? book.over : ""}`}>{head}</div></>,
      })}
    />
  );
});

/** The front of a binder of one's own: a card of it, with two more behind that one. */
export const Fan = ({ urls: [front, ...more], view, blur, children }: { urls: string[]; view?: string; /** A card, out of focus. */ blur?: string; children: ReactNode }) => (
  <div className={styles.ground}>
    <Place key={view} view={view} />
    {blur && <span key={blur} className={styles.blur}><CardImage url={blur} loading="lazy" /></span>}
    {more.slice(0, 2).map((url) => <span key={url} className={styles.card}><CardImage url={url} loading="eager" /></span>)}
    <span className={styles.top}><CardImage url={front ?? BACK} loading="eager" /></span>
    {children}
  </div>
);

/** Holds its place until it is near the screen. */
export const TcgSlot = memo(function TcgSlot({ item, eager, onOpen }: { item: SetBook; eager: boolean; onOpen: OpenSet }) {
  const [shown, ref] = useNear(eager);
  return shown ? <TcgCover item={item} onOpen={onOpen} /> : <div ref={ref} className="pokedex-slot" style={{ borderColor: item.color, color: item.color }}>{item.set.name}</div>;
});
