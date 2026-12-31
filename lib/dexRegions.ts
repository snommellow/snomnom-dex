import series from "./new-series.json";
import type { NewSeries } from "./series";

// The National Dex, chapter by chapter, for the shelf page.
export interface DexRegion {
  name: string;
  from: number;
  to: number;
  // The wall behind its shelves.
  color: string;
  // Who stands on its banner: the first partners, or in Hisui three who are only from there.
  hosts: [number, number, number];
  // Which part of its map the banner shows, in percent from the top.
  view: number;
}

export const KNOWN_REGIONS: DexRegion[] = [
  { name: "Kanto", from: 1, to: 151, color: "#a3262f", hosts: [1, 4, 7], view: 45 },
  { name: "Johto", from: 152, to: 251, color: "#8a6414", hosts: [152, 155, 158], view: 45 },
  { name: "Hoenn", from: 252, to: 386, color: "#13705a", hosts: [252, 255, 258], view: 30 },
  { name: "Sinnoh", from: 387, to: 493, color: "#2f4a9c", hosts: [387, 390, 393], view: 45 },
  { name: "Unova", from: 494, to: 649, color: "#3d4454", hosts: [495, 498, 501], view: 55 },
  { name: "Kalos", from: 650, to: 721, color: "#1f66a8", hosts: [650, 653, 656], view: 42 },
  { name: "Alola", from: 722, to: 809, color: "#c2552a", hosts: [722, 725, 728], view: 30 },
  { name: "Galar", from: 810, to: 898, color: "#6b2c78", hosts: [810, 813, 816], view: 42 },
  { name: "Hisui", from: 899, to: 905, color: "#5b5038", hosts: [899, 900, 901], view: 50 },
  { name: "Paldea", from: 906, to: 1025, color: "#4a3a9a", hosts: [906, 909, 912], view: 52 },
];
const { last, regions } = series as unknown as NewSeries;
// And whatever has come out since.
export const DEX_REGIONS: DexRegion[] = [...KNOWN_REGIONS.slice(0, -1), { ...KNOWN_REGIONS[KNOWN_REGIONS.length - 1], to: last }, ...regions.filter((r) => !KNOWN_REGIONS.some((k) => k.name === r.name))];

export const dexRegionOf = (id: number): DexRegion => DEX_REGIONS.find((r) => id <= r.to) ?? DEX_REGIONS[DEX_REGIONS.length - 1];
