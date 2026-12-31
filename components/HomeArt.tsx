"use client";

import { useState } from "react";
import { homePictures } from "@/lib/places";
import CardImage from "./CardImage";
import styles from "./Book.module.css";

/** A cover without a card: the whole official artwork, standing where the Pokémon lives. */
export default function HomeArt({ home, art, onError }: { home?: string; art: string; onError: () => void }) {
  const [failed, setFailed] = useState(0);
  const { urls, left } = home ? homePictures(home) : { urls: [], left: false }, src = urls[failed];
  const next = () => setFailed((n) => n + 1);
  return (
    <div className={styles.homeArt}>
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src} src={src} alt="" aria-hidden loading="lazy" data-left={left || undefined} referrerPolicy="no-referrer" onError={next}
          // Prerendered pictures can fail before React attaches onError.
          ref={(img) => { if (img?.complete && img.naturalWidth === 0 && img.currentSrc) next(); }}
        />
      )}
      <CardImage url={art} onError={onError} />
    </div>
  );
}
