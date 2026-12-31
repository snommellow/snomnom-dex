"use client";

import { pictureChoice, type PictureChoice } from "@/lib/pictureChoice";
import { playBook } from "@/lib/bookSounds";
import styles from "./PictureSwitch.module.css";

const KINDS: [PictureChoice, string][] = [["game", "Photo"], ["anime", "Anime"]];

/** The picture on the first pages, where a Pokémon has two: from Scarlet & Violet or from the anime. */
export default function PictureSwitch({ now, inPage, leaving }: { now: PictureChoice; inPage?: boolean; leaving?: boolean }) {
  return (
    <div className={styles.wrap} data-in-page={inPage || undefined} data-leaving={leaving || undefined} inert={leaving} data-holds role="group" aria-label="Picture">
      <div className={styles.pair}>
        {KINDS.map(([kind, label]) => (
          <button key={kind} aria-pressed={now === kind} onClick={() => { if (now !== kind) { pictureChoice.set(kind); playBook("page"); } }}>{label}</button>
        ))}
      </div>
    </div>
  );
}
