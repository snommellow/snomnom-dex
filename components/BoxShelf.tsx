"use client";

import { useState, type CSSProperties } from "react";
import { insideOf, shortName, type BoxFace } from "@/lib/bundles";
import { playBook } from "@/lib/bookSounds";
import { costs, type SetFace } from "@/lib/tcgSets";
import BoxPhoto from "./BoxPhoto";
import styles from "./BoxShelf.module.css";

const FIRST = 18;
/** Everything that is sold with several packs in it, the newest first. */
export default function BoxShelf({ sets, onOpen }: { sets: SetFace[]; onOpen: (set: string, box: number) => void }) {
  const [every, setEvery] = useState(false), all = sets.filter((s) => s.boxes?.length).sort((a, b) => b.day.localeCompare(a.day)).flatMap((set) => set.boxes!.map((box) => ({ set, box }))), shown = every ? all : all.slice(0, FIRST);
  if (!all.length) return null;
  return (
    <div className={styles.shelf}>
      <h3>Trainer boxes and bundles</h3>
      <ul>
        {shown.map(({ set, box }, i) => (
          <li key={`${set.id} ${box.id}`} data-new={i >= FIRST || undefined}><button onClick={() => onOpen(set.id, box.id)} title={box.name} aria-label={`${box.name}: ${insideOf(box)}`}><Shown box={box} /><b>{set.name}</b><span>{shortName(box)}</span><small>{insideOf(box)}{box.price && <em>{costs(box)}</em>}</small></button></li>
        ))}
      </ul>
      {all.length > FIRST && <button className={styles.more} onClick={() => { playBook("tick"); setEvery(!every); }}>{every ? "Show fewer" : `Show all ${all.length}`}</button>}
      <h3>Trainer kits</h3>
    </div>
  );
}
const Shown = ({ box }: { box: BoxFace }) => <i data-kind={box.kind} style={{ "--wide": box.look?.wide ?? .7 } as CSSProperties}><BoxPhoto box={box} /></i>;
