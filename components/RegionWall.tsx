"use client";

import { useState } from "react";
import { MAPS } from "@/lib/regionMaps";
import { Land } from "./Land";
import styles from "./Shelf.module.css";

/** The map of the region you are in, out of focus behind the shelves. The next one fades in over it. */
export default function RegionWall({ region }: { region: string }) {
  const [[now, before], setShown] = useState<[string, string | null]>([region, null]);
  if (region !== now) setShown([region, now]);
  return (
    <div className={styles.wall} aria-hidden>
      {/* A new region without a map: just its colour. */}
      {(MAPS[now] ? [before, now] : []).map((name) => name && <Land key={name} region={name} data-new={(name === now && !!before) || undefined} />)}
    </div>
  );
}
