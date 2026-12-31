import type { ReactNode } from "react";
import { homePicture, menuIcon } from "@/lib/menuIcons";
import { formatName } from "@/lib/pokemonNames";
import type { DexEntry } from "@/lib/pokedexDetails";
import styles from "./BookPages.module.css";

// Rows of the games' own menu pictures to tap.
export default function DexPicker({ entries, note, onPick }: { entries: DexEntry[]; note?: (entry: DexEntry) => ReactNode; onPick: (entry: DexEntry) => void }) {
  return (
    <ul className={styles.dex}>
      {entries.map((p) => (
        <li key={p.id}>
          <button onClick={() => onPick(p)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={menuIcon(p.id)} alt="" width={96} height={96} loading="lazy"
              onError={(e) => { if (e.currentTarget.src !== homePicture(p.id)) e.currentTarget.src = homePicture(p.id); }} />
            <span>{formatName(p.name)}</span>
            {note && <small>{note(p)}</small>}
          </button>
        </li>
      ))}
    </ul>
  );
}
