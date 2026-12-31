"use client";

import { useMemo, type CSSProperties } from "react";
import { DEX_REGIONS } from "@/lib/dexRegions";
import { treasuresOf } from "@/lib/seriesLand";
import type { SetFace } from "@/lib/tcgSets";
import { Land } from "./Land";
import { onePack, Pack, Small, type PickCard } from "./TcgParts";
import shelf from "./Shelf.module.css";
import styles from "./SeriesBanner.module.css";

/** Over the shelves of a series, as over those of a region: its name on the map, and the best there is in it. */
export default function SeriesBanner({ name, color, land, sets, first, onPick, onOpen }: { name: string; color: string; land: string; sets: SetFace[]; first?: boolean; onPick: PickCard; onOpen: (id: string) => void }) {
  const { packs, cards } = useMemo(() => treasuresOf(sets), [sets]), short = name.replace("Pokémon TCG ", "");
  return (
    <div className={`${shelf.banner} ${styles.banner}`} style={{ "--r": color } as CSSProperties}>
      <Land className={shelf.land} region={land} loading={first ? "eager" : "lazy"} style={{ objectPosition: `50% ${DEX_REGIONS.find((r) => r.name === land)?.view ?? 45}%` }} />
      <div className={`${shelf.slab} ${styles.slab}`}>
        <h2 data-long={short.length > 9 || undefined}>{short}</h2>
        <p>{sets.length} {sets.length === 1 ? "set" : "sets"}</p>
      </div>
      <div className={styles.best}>
        {packs.length > 0 && (
          <div role="group" aria-label={`Top packs of ${name}`}>
            <ol>{packs.map((s) => <li key={s.id}><button className={styles.pack} onClick={() => onOpen(s.id)} title={s.name} aria-label={s.name}><Pack set={onePack(s, 0)} /></button></li>)}</ol>
          </div>
        )}
        <div role="group" aria-label={`Top cards of ${name}`}>
          <ol>{cards.map((c, i) => <li key={`${c.set.id} ${c.number}`}><button className={styles.card} onClick={(e) => onPick(cards, i, e.currentTarget)} title={c.name} aria-label={`${c.name}, ${c.set.name}`}><Small card={c} eager={first} /></button></li>)}</ol>
        </div>
      </div>
    </div>
  );
}
