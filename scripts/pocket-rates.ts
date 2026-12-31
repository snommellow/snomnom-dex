// The app's "Offering rates", set by set, as a database of the app copied them. scripts/generate-tcg-prices.ts keeps them.
import type { AppRates } from "../lib/openPack";

interface Source { appearance_rate: number; slots: Record<string, Record<string, number>> }
/** Foil copies of ordinary cards count as those cards. */
const plain = (code: string) => (/^[CUR]F$/.test(code) ? code[0] : code);
export function ratesOf(source: Record<string, Record<string, Source>>): Record<string, AppRates> {
  return Object.fromEntries(Object.entries(source).map(([set, packs]) => [set, Object.values(packs).map(({ appearance_rate, slots }) => [appearance_rate, Object.keys(slots).sort((a, b) => Number(a) - Number(b)).map((k) => {
    const all: Record<string, number> = {};
    for (const [code, share] of Object.entries(slots[k])) all[plain(code)] = Math.round(((all[plain(code)] ?? 0) + share) * 1000) / 1000;
    return all;
  })])]));
}
