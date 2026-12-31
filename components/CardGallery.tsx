import type { CSSProperties } from "react";
import { cardKey, type FullArtCard } from "@/lib/fullArtCards";
import CardImage from "./CardImage";
import { OwnedMark } from "./Owned";
import { phone } from "./bookMoves";
import { flyCard } from "./flyCard";
import styles from "./Book.module.css";

/** Takes a small card up into the big place of its book, and goes there on a phone. */
export function pickCard(at: HTMLElement, color: string, change: () => void) {
  const book = at.closest<HTMLElement>("[role=dialog]") ?? document.body;
  flyCard({
    from: at, color, home: at.closest(`.${styles.body}`)?.querySelector<HTMLElement>(`.${styles.gallery} [aria-pressed="true"]`),
    big: () => [...book.querySelectorAll<HTMLElement>(`.${styles.card} .${styles.tilt} > div`)].find((el) => el.offsetWidth),
    change: () => { change(); if (phone()) at.closest(`.${styles.body}`)?.scrollTo({ top: 0 }); },
  });
}

/** Every card there is to look at, by kind. A kind's name is only there when there is more than one kind. */
export function CardGallery({ groups, shown, onPick }: { groups: [name: string, cards: FullArtCard[]][]; shown: FullArtCard; onPick: (card: FullArtCard, at: HTMLElement) => void }) {
  const kinds = groups.filter(([, cards]) => cards.length);
  return kinds.map(([name, cards]) => (
    <section key={name} className={styles.cardKind}>
      {(kinds.length > 1 || name !== "Full art") && <h3>{name}</h3>}
      <ul className={styles.gallery} aria-label={name}>
        {cards.map((c, i) => (
          <li key={cardKey(c.url)} style={{ "--i": Math.min(i, 9) } as CSSProperties}>
            <button aria-pressed={c === shown} title={[c.name, c.set].filter(Boolean).join(", ")} aria-label={[c.name, c.set].filter(Boolean).join(", ")} onClick={(e) => onPick(c, e.currentTarget)}>
              <CardImage url={c.thumb} /><OwnedMark url={c.url} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  ));
}
