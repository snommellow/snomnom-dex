"use client";

import { createContext, useContext } from "react";

// The numbers of the Pokédex being looked at. None for the National Dex, where a Pokémon's number is its id.
export const DexNumbers = createContext<Map<number, number> | null>(null);

/** Its number in that Pokédex. Someone who isn't in it keeps their national number. */
export function useDexNumber(): (id: number) => number {
  const numbers = useContext(DexNumbers);
  return (id) => numbers?.get(id) ?? id;
}
