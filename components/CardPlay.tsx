"use client";

// What a special card has to show when it turns up: a movie made out of its own picture, or else the show of its rarity.
import type { ShownCard } from "@/lib/tcgSets";
import CardMovie, { readyCard, type Playable } from "./CardMovie";
import CardShow, { kindOf, readyShow, type Show } from "./CardShow";
import { hasMovie, readyMovie } from "./movies";

export type Play = { movie: Playable } | { show: Show };
export const hasPlay = async (card: ShownCard) => (hasMovie(card) ? "film" as const : await kindOf(card));
export async function readyPlay(card: ShownCard, ms: number): Promise<Play | undefined> {
  const end = performance.now() + ms;
  if (hasMovie(card)) { const got = await readyMovie(card, ms), movie = got && await readyCard({ card, movie: got, ms: end - performance.now() }); if (movie) return { movie }; }
  const show = await readyShow(card, end - performance.now());
  return show && { show };
}
interface Props { card: ShownCard; play: Play; /** Its face is up already. */ open?: boolean; /** What stands there meanwhile. */ place?: () => HTMLElement | null | undefined; from: () => DOMRect | undefined; onEnd?: () => void; onDone: () => void }
export default function CardPlay({ play, open, ...rest }: Props) { return "movie" in play ? <CardMovie play={play.movie} open={open} {...rest} /> : <CardShow show={play.show} open={open} {...rest} />; }
