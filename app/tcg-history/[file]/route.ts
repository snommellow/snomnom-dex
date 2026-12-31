import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Drift } from "@/lib/drift";
import type { SetHistory, TcgHistory } from "@/lib/tcgHistory";

// Written out as static files by `next build`, one for every set with prices: tcg-history/sv03.5.json.
export const dynamic = "force-static";
export const dynamicParams = false;

let all: TcgHistory | undefined, moved: Drift | undefined;
const drift = () => (moved ??= JSON.parse(readFileSync(join(process.cwd(), "lib/tcg-drift.json"), "utf-8")) as Drift);
const read = () => (all ??= JSON.parse(readFileSync(join(process.cwd(), "lib/tcg-history.json"), "utf-8")) as TcgHistory);

export const generateStaticParams = () => [...new Set([...Object.keys(read().sets), ...Object.keys(drift().sets)])].map((id) => ({ file: `${id}.json` }));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { days, sets } = read(), id = (await params).file.slice(0, -5), moves = drift().sets[id];
  return Response.json({ days, cards: sets[id] ?? {}, ...(moves ? { moves: { days: drift().days, cards: moves } } : {}) } satisfies SetHistory);
}
