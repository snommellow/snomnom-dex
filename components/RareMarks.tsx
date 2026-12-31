import type { CSSProperties } from "react";
import type { Metal, RareMark, Shape } from "@/lib/rareMarks";
import styles from "./RareMarks.module.css";

type Dot = [number, number];
const ring = (n: number, out: number, inn: number, turn = -90, cy = 12): Dot[] => Array.from({ length: n * 2 }, (_, i) => { const a = ((turn + (i * 180) / n) * Math.PI) / 180, r = i % 2 ? inn : out; return [12 + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const PATHS: Partial<Record<Shape, Dot[]>> = {
  star: ring(5, 9.6, 4.6, -90, 12.6), hollow: ring(5, 9.6, 4.6, -90, 12.6), shiny: ring(4, 10.2, 3.6),
  diamond: [[12, 2.8], [21.2, 12], [12, 21.2], [2.8, 12]],
  crown: [[3, 18.6], [2.4, 7.4], [7.6, 11.4], [12, 4.2], [16.4, 11.4], [21.6, 7.4], [21, 18.6]],
};
const line = (dots: Dot[]) => dots.map((p) => p.map((v) => v.toFixed(2)).join(",")).join(" ");
/** Cut like metal: every side of it catches the light, which comes from the upper left, by itself. */
const sides = (dots: Dot[]) => dots.map((a, i) => {
  const b = dots[(i + 1) % dots.length], x = (a[0] + b[0]) / 2 - 12, y = (a[1] + b[1]) / 2 - 12.4, light = (-x * .5 - y * .86) / (Math.hypot(x, y) || 1);
  return { points: line([a, b, [12, 12.6]]), light };
});
const FACETS = Object.fromEntries(Object.entries(PATHS).map(([name, dots]) => [name, sides(dots)]));
const RGB: [number, number, string][] = [[12, 8, "#e23a36"], [7.8, 15.2, "#2f9e4f"], [16.2, 15.2, "#2b63c9"]];
const PETALS = ["#e8483f", "#f59a2f", "#f7d84a", "#5fb865", "#3f8fd8", "#8a5cc4"];

function One({ shape, metal }: RareMark) {
  const dots = PATHS[shape];
  return (
    <svg viewBox="-1 -1 26 26" className={styles.mark} data-metal={metal} aria-hidden>
      {shape === "circle" ? <><circle cx="12" cy="12" r="8.6" className={styles.edge} /><circle cx="12" cy="12" r="8.6" className={styles.body} /><path d="M5.6 11a6.6 6.6 0 0 1 8.6-5.4 8.4 8.4 0 0 0-8.6 5.4Z" fill="#fff" opacity=".5" /></>
        : shape === "amazing" ? <><circle cx="12" cy="12" r="10.4" className={styles.edge} />{PETALS.map((c, i) => <circle key={c} cx={12 + Math.cos((i * Math.PI) / 3 - 1.57) * 5.8} cy={12 + Math.sin((i * Math.PI) / 3 - 1.57) * 5.8} r="4.6" fill={c} />)}<path d="M7.6 17.2 12 6.4l4.4 10.8M9.4 13.6h5.2" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></>
          : shape === "rgb" ? <>{RGB.map(([x, y, c]) => <circle key={c} cx={x} cy={y} r="6.4" className={styles.edge} />)}{RGB.map(([x, y, c]) => <circle key={c} cx={x} cy={y} r="6.4" fill={c} />)}<polygon points={line(ring(3, 5.4, 2.2, 90, 12.4))} fill="#fff" stroke="#fff" strokeLinejoin="round" /></>
          : shape === "pika" ? <><rect x="1" y="4.5" width="22" height="15" rx="7.5" className={styles.edge} /><rect x="1" y="4.5" width="22" height="15" rx="7.5" className={styles.body} /><path d="M7.2 6.4 10 10.2a5 5 0 0 1 4 0l2.8-3.8c.9 2.3.2 4.2-1 5.4.9 3.2-1.1 5.3-3.8 5.3s-4.7-2.1-3.8-5.3c-1.2-1.2-1.9-3.1-1-5.4Z" fill="#1a1630" /></>
            : <><polygon points={line(dots!)} className={styles.edge} /><polygon points={line(dots!)} className={styles.body} />{FACETS[shape].map((f, i) => <polygon key={i} points={f.points} fill={f.light > 0 ? "#fff" : "#000"} opacity={Math.abs(f.light) * (f.light > 0 ? .55 : .26)} />)}{shape === "hollow" && <polygon points={line(ring(5, 5, 2.5, -90, 12.6))} fill="#1a1630" stroke="#1a1630" strokeLinejoin="round" />}</>}
    </svg>
  );
}
/** The marks of a card in a row. With `after` they come one by one, `gap` milliseconds apart, each with a flash as it lands. */
export default function RareMarks({ marks, title, after, gap = 0, big, silent }: { /** Something else says what they are called when one points at them. */ silent?: boolean; marks: RareMark[]; title?: string; after?: number; gap?: number; big?: boolean }) {
  return <span className={styles.marks} title={silent ? undefined : title} role={title && "img"} aria-label={title} data-lands={after === undefined ? undefined : ""} data-big={big || undefined}>{marks.map((m, i) => <span key={i} data-metal={m.metal as Metal} style={{ "--late": `${(after ?? 0) + i * gap}ms`, "--shine": `${(after ?? 0) + marks.length * gap + 260 + i * 70}ms` } as CSSProperties}><One {...m} /></span>)}</span>;
}
