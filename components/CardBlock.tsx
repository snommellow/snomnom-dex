// The cards still to come, as one solid block: under the next one; round it runs a side made of card edges, like that of a book.
import type { CSSProperties } from "react";
import { BACK } from "./flyCard";
import styles from "./TcgPack.module.css";

/** Its outline, a rounded one, as straight pieces: where the middle of each is, which way it looks, and how long it is. Sides are 0 to 1 of the card, corners in parts of their radius. */
const STEPS = 4, HALF = 90 / STEPS / 2, turn = (deg: number) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
const n = (x: number) => Number(x.toFixed(4));
const PIECES = [0, 1, 2, 3].flatMap((q) => {
  const way = q * 90, [x, y] = turn(way), side = { x: `calc(var(--w) * ${n((x + 1) / 2)})`, y: `calc(var(--h) * ${n((y + 1) / 2)})`, long: `calc(var(${q % 2 ? "--w" : "--h"}) - var(--r) * 2 + 1px)`, way };
  // The corner after it, clockwise.
  const [cx, cy] = turn(way + 45).map(Math.sign), long = 2 * Math.tan((HALF * Math.PI) / 180);
  return [side, ...Array.from({ length: STEPS }, (_, i) => { const to = way + HALF * (2 * i + 1), [a, b] = turn(to); return { x: `calc(var(--w) * ${(cx + 1) / 2} + var(--r) * ${n(a - cx)})`, y: `calc(var(--h) * ${(cy + 1) / 2} + var(--r) * ${n(b - cy)})`, long: `calc(var(--r) * ${n(long)} + 1px)`, way: to }; })];
});

export default function CardBlock({ many }: { /** So many cards. */ many: number }) {
  return (
    <span className={styles.block} style={{ "--deep": many } as CSSProperties} aria-hidden>
      <i className={styles.foot} hidden={!many} />
      {/* What one sees while all of it is turned over. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.rear} src={BACK} alt="" draggable={false} decoding="sync" />
      {many > 0 && PIECES.map((p, i) => <i key={i} className={styles.edge} style={{ left: p.x, top: p.y, height: p.long, transform: `translateY(-50%) rotateZ(${p.way}deg) rotateY(90deg)`, "--dark": n(.13 + .13 * Math.sin((p.way * Math.PI) / 180)) } as CSSProperties} />)}
    </span>
  );
}
