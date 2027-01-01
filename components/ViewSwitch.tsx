"use client";

import { useState, useSyncExternalStore, type RefObject } from "react";
import { BookImage, LayoutGrid, Library, List, type LucideIcon } from "lucide-react";
import { shelfView, showAs, type ShelfView, type ViewStore } from "./shelfMoves";
import styles from "./ViewSwitch.module.css";

const LOOKS: Partial<Record<ShelfView, [string, LucideIcon]>> = { covers: ["Covers", BookImage], spines: ["Spines", Library], list: ["List", List], icons: ["Icons", LayoutGrid] };

/** How the shelf shows everyone. On a phone only the one in use shows, and a tap brings out the others. */
export default function ViewSwitch({ room, store = shelfView, looks = LOOKS }: { room: RefObject<HTMLDivElement | null>; store?: ViewStore; looks?: Partial<Record<ShelfView, readonly [string, LucideIcon]>> }) {
  const view = useSyncExternalStore(store.subscribe, store.get, store.first), [out, setOut] = useState(false);
  return (
    <div className={styles.view} role="group" aria-label="Show books as" data-out={out || undefined} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOut(false); }}>
      <div>
        {store.views.map((v) => {
          const [label, Icon] = looks[v]!;
          return <button key={v} aria-pressed={v === view} title={label} aria-label={label} onClick={() => { setOut(!out); showAs(room.current!, v, store); }}><Icon size={20} aria-hidden /><span>{label}</span></button>;
        })}
      </div>
    </div>
  );
}
