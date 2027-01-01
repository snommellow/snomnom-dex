"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { insideOf, shortName, type BoxFace } from "@/lib/bundles";
import { playBook } from "@/lib/bookSounds";
import { kitsOf, type Kit } from "@/lib/kits";
import type { SetBook } from "@/lib/setShelf";
import { costs, showCard, type SetFace, type TcgSeries } from "@/lib/tcgSets";
import BoxPhoto from "./BoxPhoto";
import { BoxMall, KitMall } from "./BoxMall";
import { Place } from "./TcgCover";
import { Logo, Small } from "./TcgParts";
import styles from "./Bundles.module.css";

/** So many sets are there at first, and so many boxes of each. */
const SETS = 8, BOXES = 5;

/** What is sold with several packs in it stands here set by set, as in a shop, and the kits with two decks on the other side. */
export default function Bundles({ sets, series, kits, shop, books, onOpen, onRow }: { sets: SetFace[]; series: TcgSeries[]; /** On shelves, as the packs in the shop view. */ shop?: boolean; kits: SetBook[]; /** The kits' own books, where those are wanted as spines. */ books?: ReactNode; /** The shop, with this box. */ onOpen: (set: string, box: true | number) => void; onRow: (set: string) => void }) {
  const [side, setSide] = useState<"boxes" | "kits">("boxes"), [every, setEvery] = useState(false), all = sets.filter((s) => s.boxes?.length).sort((a, b) => b.day.localeCompare(a.day)), at = all.length ? side : "kits";
  return (
    <div className={styles.shop} data-mall={shop || undefined}>
      {all.length > 0 && <div className={styles.sides} role="group" aria-label="Show">{([["boxes", "Boxes"], ["kits", "Trainer Kits"]] as const).map(([id, name]) => <button key={id} aria-pressed={at === id} onClick={() => { if (at !== id) { playBook("tick"); setSide(id); } }}>{name}</button>)}</div>}
      <div key={at} className={styles.room}>
        {shop ? (at === "boxes" ? <BoxMall sets={sets} series={series} onSee={onRow} /> : <KitMall kits={kits} onSee={onRow} />) : at === "boxes" ? <>
          <div className={styles.bays}>{(every ? all : all.slice(0, SETS)).map((set, i) => <Bay key={set.id} set={set} late={i >= SETS} onOpen={onOpen} />)}</div>
          {all.length > SETS && <button className={styles.more} onClick={() => { playBook("tick"); setEvery(!every); }}>{every ? "Show fewer sets" : `Show all ${all.length} sets`}</button>}
        </> : books ?? <ul className={styles.kits}>{kitsOf(kits.map((b) => b.set)).map((kit) => <KitStand key={kit.decks[0].set.id} kit={kit} onOpen={onOpen} onRow={onRow} />)}</ul>}
      </div>
    </div>
  );
}

/** One set: its logo, and its boxes on the board under it. */
function Bay({ set, late, onOpen }: { set: SetFace; late?: boolean; onOpen: (set: string, box: number) => void }) {
  const [every, setEvery] = useState(false), all = set.boxes!, few = all.length > BOXES && !every, shown = few ? all.slice(0, BOXES - 1) : all;
  return (
    <section className={styles.bay} data-every={every || undefined} data-late={late || undefined} style={{ "--n": Math.min(all.length, BOXES), ...colour(set) } as CSSProperties} aria-label={set.name}>
      <span className={styles.scene} aria-hidden><Place view={set.view} /></span>
      <h3 title={set.name}><Logo set={set}>{set.name}</Logo></h3>
      <ul>
        {shown.map((box) => (
          <li key={box.id}><button onClick={() => onOpen(set.id, box.id)} title={box.name} aria-label={`${box.name}: ${insideOf(box)}`}>
            <Stand box={box} />
            <span className={styles.board}><b>{shortName(box)}</b><small>{insideOf(box)}</small>{!!box.price && <em>{costs(box)}</em>}</span>
          </button></li>
        ))}
        {all.length > BOXES && <li><button className={styles.rest} onClick={() => { playBook("tick"); setEvery(!every); }}>
          <span className={styles.heap}>{few && all.slice(BOXES - 1, BOXES + 2).map((box) => <i key={box.id}><BoxPhoto box={box} /></i>)}</span>
          <span className={styles.board}><b>{few ? `${all.length - BOXES + 1} more boxes` : "Show fewer"}</b></span>
        </button></li>}
      </ul>
    </section>
  );
}
/** Its own colour, as its frame on the shelf of packs has. */
const colour = (set: SetFace): Record<string, string> => (set.looks?.[0]?.color ? { "--k": set.looks[0].color } : {});
const Stand = ({ box }: { box: BoxFace }) => <span className={styles.stand}><i data-kind={box.kind} style={{ "--wide": box.look?.wide ?? .7 } as CSSProperties}><BoxPhoto box={box} /></i></span>;

/** One kit: its box, with a card of each of the two decks behind it. The box opens it, a deck its own book. */
function KitStand({ kit, onOpen, onRow }: { kit: Kit; onOpen: (set: string, box: true) => void; onRow: (set: string) => void }) {
  const { set } = kit.decks[0], photo = set.packs[0] ? { picture: set.packs[0], look: set.looks?.[0] ?? null } : set.box ? { picture: set.box.photo, look: set.box.look } : undefined, two = kit.decks.length > 1 && kit.decks[1].set !== set;
  return (
    <li style={colour(set) as CSSProperties}>
      <span className={styles.scene} aria-hidden><Place view={set.view} /></span>
      <div className={styles.kit}>
        {kit.decks.map(({ set, star, name }, i) => star && <button key={`${set.id} ${i}`} className={styles.star} data-side={i ? "right" : "left"} data-spot={two ? set.id : undefined} onClick={() => onRow(set.id)} tabIndex={-1} aria-hidden title={name}><Small card={showCard(set, star)} /></button>)}
        {photo && <button className={styles.box} data-spot={two ? undefined : set.id} style={{ "--wide": photo.look?.wide ?? .7 } as CSSProperties} onClick={() => (set.packs.length ? onOpen(set.id, true) : onRow(set.id))} aria-label={set.packs.length ? `Open the box: ${kit.name}` : kit.name}><BoxPhoto box={photo} /></button>}
      </div>
      <div className={styles.board}>
        <b>{kit.name}</b><small>{set.day.slice(0, 4)}</small>{!!kit.price && <em>{costs(kit.price)}</em>}
        <p>{two ? kit.decks.map(({ set, name }) => <button key={set.id} onClick={() => onRow(set.id)} aria-label={`The deck with ${name}`}>{name}</button>) : <button onClick={() => onRow(set.id)}>{set.count} cards</button>}</p>
      </div>
    </li>
  );
}
