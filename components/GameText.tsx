// What somebody says, the way the game it looks like puts it on the screen: letter by letter, and all at once where that game does so.
// The whole of it has its place from the start, so nothing moves while it comes. How fast each game is stands in GameText.module.css.
import type { CSSProperties } from "react";
import styles from "./GameText.module.css";

export default function GameText({ text }: { text: string }) {
  const letters = [...text];
  return <span key={text} className={styles.text} style={{ "--n": letters.length } as CSSProperties}><span className="sr-only">{text}</span><span aria-hidden>{letters.map((l, i) => <i key={i} style={{ "--i": i } as CSSProperties}>{l}</i>)}</span><b aria-hidden /></span>;
}
