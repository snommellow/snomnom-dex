"use client";

import { useMemo, type CSSProperties } from "react";
import { DEX_REGIONS } from "@/lib/dexRegions";
import { treasuresOf } from "@/lib/seriesLand";
import type { SetBook } from "@/lib/setShelf";
import { Land } from "./Land";
import { Logo, onePack, Pack, Small, type PickCard } from "./TcgParts";
import shelf from "./Shelf.module.css";
import styles from "./SeriesBanner.module.css";

/** Its first set is called like the series itself, and has the logo of it. */
const plain = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Over the shelves of a series, as over those of a region: its logo on the map, how far along one is, and the best there is in it. */
export default function SeriesBanner({ name, color, land, books, first, onPick, onOpen }: { name: string; color: string; land: string; books: SetBook[]; first?: boolean; onPick: PickCard; onOpen: (id: string) => void }) {
  const { sets, packs, cards } = useMemo(() => { const sets = books.map((b) => b.set); return { sets, ...treasuresOf(sets) }; }, [books]), short = name.replace("Pokémon TCG ", ""), named = sets.find((s) => s.logo && plain(s.name) === plain(name));
  const have = books.reduce((n, b) => n + (b.have ?? 0), 0), all = sets.reduce((n, s) => n + s.count, 0), n = (x: number) => x.toLocaleString("en-US");
  return (
    <div className={`${shelf.banner} ${styles.banner}`} style={{ "--r": color } as CSSProperties}>
      <Land className={shelf.land} region={land} loading={first ? "eager" : "lazy"} style={{ objectPosition: `50% ${DEX_REGIONS.find((r) => r.name === land)?.view ?? 45}%` }} />
      <div className={`${shelf.slab} ${styles.slab}`}>
        <h2 data-long={short.length > 9 || undefined} aria-label={short}>{named ? <Logo set={named}>{short}</Logo> : short}</h2>
        <p>{sets.length} {sets.length === 1 ? "set" : "sets"}{have > 0 && <span>{have >= all ? `All ${n(all)} cards` : `${n(have)} of ${n(all)} cards`}</span>}</p>
        {have > 0 && <i className={styles.far} style={{ "--full": Math.min(1, have / all) } as CSSProperties} aria-hidden />}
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
