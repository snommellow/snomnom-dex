"use client";

// The packs or boxes of one line at the till and in the bag: up to three of them, in front of the place they are about.
import { useState, type CSSProperties } from "react";
import type { BoxFace } from "@/lib/bundles";
import type { SetFace } from "@/lib/tcgSets";
import BoxPhoto from "./BoxPhoto";
import { Place } from "./TcgCover";
import { onePack, Pack } from "./TcgParts";
import styles from "./PackBag.module.css";

/** What is not a pack but a box: one of the set's, or a trainer kit. */
export interface Line { key: string; set: SetFace; all: SetFace; packs: number[]; /** What it is, under the name of its set. */ what?: string; name: string; kit?: true; box?: Pick<BoxFace, "picture" | "look">; price?: { price?: number; guess?: 1 } }

/** One of the packs in a picture: in front, or to its right or left. */
interface Seen { id: number; k: number; at: number; gone?: boolean }
/** Which are seen of these, up to three, every design before a second of the same. Those that stay keep their place, and one that is gone is kept to go back behind the front one. */
function seenOf(was: Seen[], packs: number[]): Seen[] {
  const left = [...packs], all = was.map((s) => { const n = s.gone ? -1 : left.indexOf(s.k); if (n >= 0) left.splice(n, 1); return n >= 0 ? s : { ...s, gone: true }; });
  let id = Math.max(0, ...was.map((s) => s.id));
  for (let at = 0; at < 3 && left.length; at++) {
    if (all.some((s) => s.at === at && !s.gone)) continue;
    const other = left.findIndex((k) => !all.some((s) => !s.gone && s.k === k)), [k] = left.splice(Math.max(0, other), 1);
    all.push({ id: ++id, k, at });
  }
  return all.filter((s) => !s.gone || !all.some((o) => o.gone && o.at === s.at && o.id > s.id));
}
export default function PackPicture({ line, alone }: { line: Line; /** By themselves, without the place: large, as an icon in its window, or the front one in a list. */ alone?: "big" | "icon" | "row" }) {
  const now = line.packs.join(), [seen, setSeen] = useState(() => ({ of: now, all: seenOf([], line.packs) }));
  if (seen.of !== now) setSeen({ of: now, all: seenOf(seen.all, line.packs) });
  return <span data-packs-of data-alone={alone} className={styles.picture} style={alone ? undefined : { background: line.all.looks?.[line.packs[0]]?.color ?? "#2b62c9" }} aria-hidden>{!alone && <i><Place view={line.set.view} /></i>}<span>{seen.all.filter((s) => alone !== "row" || (!s.at && !s.gone)).map((s) => <span key={s.id} data-at={s.at} data-gone={s.gone}>{line.box ? <i data-box style={{ "--wide": line.box.look?.wide ?? .7 } as CSSProperties}><BoxPhoto box={line.box} eager /></i> : <Pack set={onePack(line.all, s.k)} eager />}</span>)}</span></span>;
}
