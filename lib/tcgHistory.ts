// What the cards went for before: the 1st of every month, and in the last year the 15th too.
export interface TcgHistory { days: string[]; /** By set and card: a price in cents for each of the days, 0 for none. The empty days at the start are left out. */ sets: Record<string, Record<string, number[]>> }
/** What one set's file has. */
export interface SetHistory { days: string[]; cards: Record<string, number[]>; /** By how much each was dearer or cheaper than usual of late, day by day (lib/drift.ts). */ moves?: { days: string[]; cards: Record<string, number[]> } }
export interface PricePoint { day: string; price: number }

export const FIRST = "2024-02-08";
/** The days to have prices of, up to today. */
export function historyDays(today: string): string[] {
  const days = [FIRST], year = `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`;
  for (let y = 2024, m = 3; ; m === 12 ? (y++, m = 1) : m++) {
    for (const d of ["01", "15"]) {
      const day = `${y}-${String(m).padStart(2, "0")}-${d}`;
      if (day >= today) return days;
      if (d === "01" || day >= year) days.push(day);
    }
  }
}
/** A card's prices, with the one of now at the end. */
export function pointsOf({ days, cards }: SetHistory, number: string, price?: number, today?: string): PricePoint[] {
  const own = cards[number] ?? [], from = days.length - own.length;
  const points = own.flatMap((cents, i) => (cents ? [{ day: days[from + i], price: cents / 100 }] : []));
  if (price && today && today > (points.at(-1)?.day ?? "")) points.push({ day: today, price });
  return points;
}
/** Round numbers for the side of a chart, from under the lowest price to over the highest. */
export function ticksOf(low: number, high: number, count = 3): number[] {
  const span = Math.max(high - low, high * 0.08, 0.04), rough = span / count, ten = 10 ** Math.floor(Math.log10(rough)), step = [1, 2, 2.5, 5, 10].map((n) => n * ten).find((n) => n >= rough)!;
  const first = Math.max(0, Math.floor(low / step)), last = Math.max(first + 1, Math.ceil(high / step));
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toFixed(4)));
}
