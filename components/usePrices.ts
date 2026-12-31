"use client";
import { useMemo, useSyncExternalStore } from "react";
import { faceAt, priceMode } from "@/lib/priceMode";
import type { SetFace } from "@/lib/tcgSets";

export const usePrices = () => useSyncExternalStore(priceMode.subscribe, priceMode.get, priceMode.first);
/** Every set with the prices that are to be seen. */
export function usePricedSets(sets: SetFace[]): SetFace[] {
  const { shown } = usePrices();
  return useMemo(() => (shown ? sets.map((s) => faceAt(s, shown)) : sets), [sets, shown]);
}
