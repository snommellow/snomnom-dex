import { useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { homePicture } from "@/lib/menuIcons";
import type { Relative } from "@/lib/familyTree";
import { canFly } from "@/lib/fliers";
import { evolutionItems, itemIconUrl } from "@/lib/itemIcons";
import { worldOf } from "@/lib/typeWorlds";
import styles from "./EvolutionPage.module.css";

const HOME = homePicture;

// Where the columns stand, in % of the whole picture: never in the fold of an open book.
const SPREAD: Record<number, number[]> = { 1: [25], 2: [25, 75], 3: [14, 38, 75], 4: [10.5, 36, 62, 87.5] };
const ONE_PAGE: Record<number, number[]> = { 1: [50], 2: [27, 73], 3: [17, 50, 83], 4: [12.5, 37.5, 62.5, 87.5] };
// With this many rows the names stand beside the pictures instead of under them.
const LIST = 4;
const LISTED: Record<"spread" | "page", Record<number, number[]>> = {
  spread: { 1: [22], 2: [22, 57], 3: [9.5, 26.5, 63] },
  page: { 1: [22], 2: [17, 50] },
};

// The family at home, across both pages: who evolves into whom, and every form next to whoever takes it.
export default function EvolutionPage({ family, current, evolves, title, onOpen, ground, leftPage }: {
  family: Relative[];
  current: string;
  evolves: boolean;
  title: string;
  onOpen: (id: number, form?: string) => void;
  ground: ReactNode;
  leftPage: HTMLElement | null;
}) {
  // Whoever the pointer is on: their way there lights up instead of the open one's.
  const [hovered, setHovered] = useState<string | null>(null);

  const parent = (m: Relative) => family.find((x) => x.key === m.from);
  const childrenOf = (m: Relative) => family.filter((x) => x.from === m.key);
  const column = (m: Relative): number => { const from = parent(m); return from ? column(from) + 1 : 0; };
  const columns = Math.max(...family.map(column)) + 1;
  // Everyone at the end of a branch gets a row; whoever they come from stands in the middle of theirs.
  const ends: Relative[] = [];
  const walk = (m: Relative) => { const next = childrenOf(m); if (next.length) next.forEach(walk); else ends.push(m); };
  family.filter((m) => !parent(m)).forEach(walk);
  const y = (m: Relative): number => {
    const next = childrenOf(m);
    return next.length ? (y(next[0]) + y(next[next.length - 1])) / 2 : ((ends.indexOf(m) + .5) / ends.length) * 100;
  };
  const list = ends.length >= LIST && columns < (leftPage ? 4 : 3);
  const spots = list ? LISTED[leftPage ? "spread" : "page"][columns] : (leftPage ? SPREAD : ONE_PAGE)[columns];
  const x = (m: Relative) => spots[column(m)];

  // The share of the height it has to itself, between the ones above and below it.
  const room = (m: Relative) => Math.min(2 * y(m), 2 * (100 - y(m)), ...family.filter((o) => o !== m && column(o) === column(m)).map((o) => Math.abs(y(o) - y(m)))) / 100;

  const lit = new Set<string>();
  for (let m = family.find((r) => r.key === (hovered ?? current)); m; m = parent(m)) lit.add(m.key);

  // Each page shows its half of one wide picture; everyone is on one page only.
  const scene = (side?: "left" | "right") => (
    <div className={styles.scene} data-side={side}>
      <div className={styles.wide}>
        <div className={styles.ground}>{ground}</div>
        <div className={styles.motes} aria-hidden>{Array.from({ length: 26 }, (_, i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}</div>
        <div className={styles.tree} data-list={list || undefined} style={{ "--columns": columns } as CSSProperties}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            {(["edge", "line", "pulse"] as const).map((layer) => family.map((m) => {
              const from = parent(m);
              if (!from) return null;
              return (
                <path key={layer + m.key} className={styles[layer]} data-form={m.link === "form" || undefined} data-lit={lit.has(m.key) || undefined}
                  style={{ "--glow": worldOf(m.types[0]).bright } as CSSProperties}
                  d={`M${x(from)} ${y(from)}H${(x(from) + x(m)) / 2}V${y(m)}H${x(m)}`} />
              );
            }))}
          </svg>
          {family.filter((m) => !side || (x(m) < 50) === (side === "left")).map((m) => {
            const open = m.key === current;
            return (
              <button
                key={m.key} className={styles.member} aria-current={open || undefined} aria-label={open ? m.name : `Open ${m.name}`}
                data-beside={(list && column(m) > 0) || undefined} data-middle={(list && column(m) > 0 && column(m) < columns - 1) || undefined} data-lit={lit.has(m.key) || undefined} data-how={!!m.how || undefined}
                data-flies={canFly({ name: m.slug ?? "", types: m.types }) || undefined}
                style={{ left: `${x(m)}%`, top: `${y(m)}%`, "--room": room(m), "--n": column(m), "--k": ends.indexOf(m), "--own": worldOf(m.types[0]).bright } as CSSProperties}
                onPointerEnter={() => setHovered(m.key)} onPointerLeave={() => setHovered(null)} onFocus={() => setHovered(m.key)} onBlur={() => setHovered(null)}
                onClick={() => { if (!open) onOpen(m.id, m.slug); }}
              >
                <span className={styles.disc} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <span className={styles.body}><img src={m.image ?? HOME(m.id)} alt="" /></span>
                <span className={styles.name}>
                  <b>{m.name}</b>
                  {m.how && (
                    <small>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {evolutionItems(m.how).map((item) => <img key={item} src={itemIconUrl(item)} alt="" />)}
                      {m.how}
                    </small>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  if (!leftPage) return <div className={styles.phone} style={{ "--rows": ends.length } as CSSProperties}>{scene()}</div>;
  const forms = family.some((m) => m.link === "form");
  return (
    <>
      {createPortal(
        <div className={styles.half}>
          {scene("left")}
          <div className={styles.band}><h2>{evolves ? "Evolution" : "Forms"}</h2><p>{title}</p></div>
        </div>, leftPage,
      )}
      <div className={styles.half}>
        {scene("right")}
        <div className={styles.band} data-side="right">
          {evolves && forms && <p className={styles.key}><i />Evolves<i data-form />Changes form</p>}
        </div>
      </div>
    </>
  );
}
