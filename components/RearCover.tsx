import type { ReactNode } from "react";
import PokeBall from "./PokeBall";
import styles from "./RearCover.module.css";

/** The back of an open book, seen when the last page has been turned: where it is from, and what is said about it. */
export default function RearCover({ masthead, corner, name, text, picture, spine, children }: { masthead: string; corner?: ReactNode; name: string; text?: string | null; picture?: ReactNode; /** Its side, the same as on the shelf. */ spine: ReactNode; children?: ReactNode }) {
  return (<>
    <div className={styles.rear} data-rear aria-hidden>
      <p className={styles.top}><b>{masthead}</b><span>{corner}</span></p>
      <div className={styles.panel}>
        {picture || <PokeBall className={styles.ball} />}
        <h3>{name}</h3>
        {(text || children) && (
          <div className={styles.box}>
            {text && <p className={styles.text} data-long={text.length > 150 || undefined}>{text}</p>}
            {children && <div className={styles.foot}>{children}</div>}
          </div>
        )}
      </div>
    </div>
    {/* What there is between the two covers, only seen while it is on the move. */}
    <div className={styles.side} data-edge="spine" aria-hidden>{spine}</div>
    <div className={styles.side} data-edge="pages" aria-hidden />
  </>);
}

/** How thick a book is next to its height: as on the spine shelf. */
export const depthOf = (half: HTMLElement) => ((half.offsetHeight + 18) * 48) / 248;
/** The spine and the pages of a shut book that is on the move, there from a quarter of the way until just before the end. */
export function thicken(half: HTMLElement, options: KeyframeAnimationOptions) {
  const rear = half.querySelector<HTMLElement>("[data-rear]");
  if (!rear) return [];
  const depth = depthOf(half), all = [...half.querySelectorAll<HTMLElement>("[data-edge]")].map((el) => {
    const as = (much: number, offset?: number) => ({ transform: `rotateY(${el.dataset.edge === "spine" ? -90 : 90}deg) scaleX(${much})`, visibility: "visible", ...(offset !== undefined && { offset }) });
    el.style.width = `${depth}px`;
    return el.animate([as(0.02), as(1, 0.25), as(1, 0.85), as(0.02)], options);
  });
  const at = (z: number) => `translateZ(${-z}px) rotateY(180deg)`;
  return [...all, rear.animate([{ transform: at(3) }, { transform: at(depth), offset: 0.25 }, { transform: at(depth), offset: 0.85 }, { transform: at(3) }], options)];
}
