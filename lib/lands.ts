// The regions that have forms of their own, like Alolan Vulpix ("vulpix-alola"): from lib/new-series.json, so the next
// one is known everywhere as soon as it has come out.
import series from "./new-series.json";
import type { Lands } from "./series";

/** By how their slugs end: the word before the name, and what French has after it. */
export const LANDS = series.lands as unknown as Lands;
export const LAND_SLUGS = Object.keys(LANDS);
const one = LAND_SLUGS.join("|"), WORDS = Object.values(LANDS).map(([word]) => word), words = WORDS.join("|");

const IN_SLUG = new RegExp(`-(${one})\\b`);
/** "vulpix-alola" -> "alola" */
export const landOf = (slug: string | null | undefined): string | undefined => slug?.match(IN_SLUG)?.[1];
/** "vulpix-alola" -> "-alola", and "" for everyone else: the end of the keys their facts are kept by. */
export const landEnding = (slug: string | null | undefined): string => slug?.match(IN_SLUG)?.[0] ?? "";
/** "Alolan Vulpix" -> "alola", wherever in the name it says so. */
export const landNamed = (name: string): string | undefined => LAND_SLUGS.find((l) => new RegExp(`\\b${LANDS[l][0]}\\b`).test(name));
export const LAND_WORDS = WORDS;
/** A name that starts with one: "Alolan ". */
export const LAND_FIRST = new RegExp(`^(${words})\\s`, "i");
