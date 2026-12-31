"use client";

import { useState, type CSSProperties, type PointerEvent } from "react";
import { ticksOf, type PricePoint } from "@/lib/tcgHistory";
import { usd } from "@/lib/tcgSets";
import styles from "./PriceChart.module.css";

const TOP = 12, FOOT = 24, SIDE = 58;
const when = (day: string, how: Intl.DateTimeFormatOptions) => new Date(`${day}T12:00:00`).toLocaleDateString("en-US", how);
const at = (day: string) => Date.parse(`${day}T12:00:00Z`);

/** What a card went for over time. Pointing at it tells the price of that day. */
export default function PriceChart({ points, name, tall: H = 150 }: { points: PricePoint[]; name: string; tall?: number }) {
  const [wide, setWide] = useState(420), [near, setNear] = useState<number | null>(null);
  const first = at(points[0].day), last = at(points.at(-1)!.day), prices = points.map((p) => p.price), ticks = ticksOf(Math.min(...prices), Math.max(...prices)), low = ticks[0], high = ticks.at(-1)!;
  const x = (day: string) => SIDE + ((at(day) - first) / Math.max(1, last - first)) * (wide - SIDE - 8), y = (price: number) => TOP + (1 - (price - low) / (high - low)) * (H - TOP - FOOT);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(p.day).toFixed(1)} ${y(p.price).toFixed(1)}`).join(""), floor = H - FOOT, end = points.at(-1)!, shown = near === null ? undefined : points[near];
  const point = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    setNear(points.reduce((best, p, i) => (Math.abs(x(p.day) - px) < Math.abs(x(points[best].day) - px) ? i : best), 0));
  };
  const cents = high < 5 ? 2 : 0;
  return (
    <div className={styles.chart} data-holds ref={(el) => { if (el && el.offsetWidth && el.offsetWidth !== wide) setWide(el.offsetWidth); }}>
      <svg
        width={wide} height={H} role="img" aria-label={`Prices of ${name}: ${usd(points[0].price)} in ${when(points[0].day, { month: "long", year: "numeric" })}, ${usd(end.price)} now`} tabIndex={0}
        onPointerMove={point} onPointerDown={point} onPointerLeave={() => setNear(null)} onBlur={() => setNear(null)}
        onKeyDown={(e) => { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return; e.stopPropagation(); e.preventDefault(); setNear(Math.max(0, Math.min(points.length - 1, (near ?? points.length - 1) + (e.key === "ArrowLeft" ? -1 : 1)))); }}
      >
        {ticks.map((t) => <g key={t}><line x1={SIDE} x2={wide - 8} y1={y(t)} y2={y(t)} className={styles.grid} /><text x={SIDE - 8} y={y(t) + 4.5} textAnchor="end">{t.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: cents, maximumFractionDigits: cents })}</text></g>)}
        <path d={`${line}L${x(end.day)} ${floor}L${SIDE} ${floor}Z`} className={styles.under} />
        <path d={line} className={styles.line} pathLength={1} />
        <text x={SIDE} y={H - 5}>{when(points[0].day, { month: "short", year: "numeric" })}</text>
        <text x={wide - 8} y={H - 5} textAnchor="end">{when(end.day, { month: "short", year: "numeric" })}</text>
        {shown && <line x1={x(shown.day)} x2={x(shown.day)} y1={TOP} y2={floor} className={styles.here} />}
        <circle cx={x((shown ?? end).day)} cy={y((shown ?? end).price)} r={5} className={styles.dot} />
      </svg>
      {shown && <p className={styles.tip} style={{ "--x": `${Math.max(62, Math.min(wide - 62, x(shown.day)))}px` } as CSSProperties}><b>{usd(shown.price)}</b>{when(shown.day, { month: "short", day: "numeric", year: "numeric" })}</p>}
      <div className={styles.told}><table><caption>Prices of {name}</caption><tbody>{points.map((p) => <tr key={p.day}><th scope="row">{p.day}</th><td>{usd(p.price)}</td></tr>)}</tbody></table></div>
    </div>
  );
}
