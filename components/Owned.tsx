"use client";

// Marking the cards one has, on every Cards page.
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { binder, type OwnedCard } from "@/lib/binder";
import { playBook } from "@/lib/bookSounds";
import { cardKey } from "@/lib/fullArtCards";
import { usePrices } from "./usePrices";
import { useCopies } from "./useWallet";
import styles from "./Owned.module.css";

export const useBinder = () => useSyncExternalStore(binder.subscribe, binder.get, binder.none);

/** A card in its sleeve, ticked. With `data-fresh` around it, the card drops in and the tick is drawn. */
export const SleeveIcon = ({ size }: { size?: number }) => (
  <svg className={styles.icon} width={size && size * .8} height={size} viewBox="0 0 24 30" aria-hidden>
    <g data-card><rect x="5.4" y="2.2" width="14.6" height="22" rx="1.6" transform="rotate(9 12 26)" /></g>
    <rect data-pouch x="1.4" y="7.6" width="18" height="21" rx="2" />
    <path data-tick d="m5.8 18.3 3.4 3.6 5.8-7.1" pathLength={1} />
  </svg>
);
/** Under the big card. */
export function OwnButton({ card }: { card: OwnedCard }) {
  const key = cardKey(card.url), on = !!useBinder()[key], has = !!useCopies()[key], { coins } = usePrices().mode;
  // In Adventure one has what one pulled or bought.
  if (coins && !on && !has) return null;
  return (
    <button className={styles.own} aria-pressed={on} onClick={(e) => { e.stopPropagation(); playBook(binder.toggle(card) ? "pocket" : "unpocket"); }}>
      {on ? <SleeveIcon size={27} /> : <Plus size={20} strokeWidth={3} aria-hidden />}{on ? "In your binder" : coins ? "Put in binder" : "I have this card"}
    </button>
  );
}

/** On the corner of a small one that is in the binder. */
export function OwnedMark({ url, show = false }: { url: string; /** It makes its entrance also when the card was in there before. */ show?: boolean }) {
  // Only what changes under one's eyes moves; a page full of them just stands there.
  const on = !!useBinder()[cardKey(url)], [was, setWas] = useState({ on, url }), [fresh, setFresh] = useState(show && on);
  // Another card in the same pocket, as when a page is turned, is no news.
  if (on !== was.on || url !== was.url) { setWas({ on, url }); setFresh(url === was.url); }
  return on || fresh ? <i className={styles.mark} data-fresh={fresh || undefined} data-off={!on || undefined}><SleeveIcon />{on && <span>In your binder</span>}</i> : null;
}
/** The same mark with the price tag beside it, so that neither covers the other. */
export const Corner = ({ url, show, children }: { url?: string; show?: boolean; children: ReactNode }) => <span className={styles.corner} data-corner>{url && <OwnedMark url={url} show={show} />}{children}</span>;
