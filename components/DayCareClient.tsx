"use client";

import { useMemo, useState, useSyncExternalStore, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cared } from "@/lib/care";
import { caughtIn, caughtList } from "@/lib/caught";
import type { Cast, Stage } from "@/lib/simulation";
import CareRoom from "./CareRoom";
import { MusicButton } from "./Music";
import { Friends } from "./MyPokemon";
import RegionWall from "./RegionWall";
import shelf from "./Shelf.module.css";
import bar from "./CardBar.module.css";
import styles from "./Collect.module.css";

/** The Pokémon one looks after, the best friends first. */
export default function DayCareClient({ cast, stages }: { cast: Cast[]; stages: Stage[] }) {
  const [caring, setCaring] = useState<string | null>(null);
  const caught = useSyncExternalStore(caughtList.subscribe, caughtList.get, caughtList.none), care = useSyncExternalStore(cared.subscribe, cared.get, cared.none);
  const by = useMemo(() => new Map(cast.map((c) => [c.key, c])), [cast]), own = useMemo(() => caughtIn(caught, ""), [caught]);
  return (
    <div className={`${shelf.room} ${styles.room}`} style={{ "--wall": "#8a4a63" } as CSSProperties}>
      <RegionWall region="Johto" />
      <header className={`${shelf.bar} ${bar.bar}`}>
        <div data-keys className={`${shelf.row} ${styles.row}`}>
          <Link href="/" className={shelf.back} title="Back to menu" aria-label="Back to menu"><ArrowLeft size={22} aria-hidden /></Link>
          <h1>Day Care</h1>
          <MusicButton />
        </div>
      </header>
      <main className={styles.main}><Friends by={by} cast={cast} own={own} care={care} onCare={setCaring} /></main>
      {caring && by.get(caring) && <CareRoom key={caring} who={by.get(caring)!} care={care[caring]} stages={stages} onClose={() => setCaring(null)} />}
    </div>
  );
}
