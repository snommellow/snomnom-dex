import type { ReactNode } from "react";
import type { Theme } from "@/lib/theme";
import { homePicture } from "@/lib/menuIcons";
import styles from "./Phone.module.css";

/** The phone of a theme, lying on its side on a wide screen, with whatever is on its screen. Its sizes follow its font size. */
export default function Phone({ theme, onPoke, children }: { theme: Theme; onPoke?: () => void; children: ReactNode }) {
  const snom = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={homePicture(872)} alt="" draggable={false} />
  );
  return (
    <div className={styles.phone} data-theme={theme}>
      {theme === "rotom" && <>
        {/* Rotom's own bolt, as on the front of the real one. */}
        <svg className={styles.bolt} viewBox="-6 -6 196 320" aria-hidden>
          <path d="M2 320 14 122Q18 105 36 104L112 134Q124 138 129 127L168 10Q177-4 183 8V180Q181 208 160 210L116 203 126 320Z" />
          <path className={styles.shine} d="M22 176 27 124Q29 115 38 116L60 124" />
        </svg>
        <svg className={styles.tail} viewBox="-6 0 92 150" aria-hidden><path d="M0-6 32 136Q39 150 46 136L78-6Z" /></svg>
      </>}
      {theme === "snom" && (
        <svg className={styles.spikes} viewBox="0 0 440 126" aria-hidden>
          {/* The points of its shell. */}
          <path d="M-10 140C6 104 12 84 30 82S58 102 72 122C84 82 92 54 114 52S146 86 160 116C176 66 188 30 214 28S250 74 264 114C280 74 292 48 314 46S346 82 360 118C372 92 382 76 398 76S424 104 442 140Z" />
          <path className={styles.shine} d="M26 96 18 114M106 68 94 100M204 46 188 88M306 62 294 94M392 90 384 108" />
        </svg>
      )}
      <div className={styles.case}>
        <div className={styles.ear} aria-hidden><i /><i /><i /><i /></div>
        <div className={styles.screen}>{children}</div>
      </div>
      {theme === "snom" && (onPoke ? <button className={styles.snom} onClick={onPoke} aria-label="Hear Snom's cry">{snom}</button> : <span className={styles.snom}>{snom}</span>)}
      {theme === "rotom" && onPoke && <button className={styles.poke} onClick={onPoke} aria-label="Hear Rotom's cry" />}
    </div>
  );
}
