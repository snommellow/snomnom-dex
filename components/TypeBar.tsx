// How a type is shown everywhere in a book: its symbol on a block of its colour, and anything about it on the deeper one.
import type { CSSProperties, ReactNode } from "react";
import type { MoveInfo } from "@/lib/moves";
import { formatTerm } from "@/lib/pokemonNames";
import { TYPE_COLOR, typeIconUrl } from "@/lib/typeColors";
import { worldOf } from "@/lib/typeWorlds";
import MoveCategoryIcon from "./MoveCategoryIcon";
import styles from "./TypeBar.module.css";

export const colorsOf = (type = "normal") => ({ "--type": TYPE_COLOR[type], "--type-deep": worldOf(type).deep }) as CSSProperties;

/** Only the symbol. */
export const TypeBlock = ({ type }: { type: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <span className={styles.block} style={colorsOf(type)} title={formatTerm(type)}><img src={typeIconUrl(type)} alt={formatTerm(type)} /></span>
);

/** A type, or something of that type, by name. */
export const TypeBar = ({ type, children, end }: { type: string; children?: ReactNode; end?: ReactNode }) => (
  <span className={styles.bar} style={colorsOf(type)}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={typeIconUrl(type)} alt={children ? formatTerm(type) : ""} />
    <b>{children ?? formatTerm(type)}</b>{end && <span>{end}</span>}
  </span>
);

/** A move: what it is called, how it hits and how hard, and how it is learned. */
export function MoveBar({ name, info, how }: { name: string; info?: MoveInfo; how?: string }) {
  const [type = "normal", category, power] = info ?? [];
  return (
    <span className={styles.bar} data-move style={{ ...colorsOf(type), "--len": Math.max(11, formatTerm(name).length) } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={typeIconUrl(type)} alt={formatTerm(type)} />
      <b>{formatTerm(name)}</b>
      <small>{category && <MoveCategoryIcon category={category} />}{power && <strong aria-label={`Power ${power}`}>{power}</strong>}{how && <span>{how}</span>}</small>
    </span>
  );
}
