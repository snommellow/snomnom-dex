import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import AbilitiesClient from "@/components/AbilitiesClient";
import { abilityRows, fightersOf, holdersOf, type AbilityBook } from "@/lib/abilityDex";
import { gameFont } from "@/lib/bookFont";

export const metadata: Metadata = { title: "Abilities — Snomnom Dex" };
const read = (file: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "lib", file), "utf-8"));

export default function AbilitiesPage() {
  const pokemon = read("pokemon-data.json"), who = fightersOf(pokemon);
  return <div className={gameFont.variable}><AbilitiesClient rows={abilityRows(read("abilities.json") as AbilityBook, holdersOf(pokemon, read("game-facts.json")), who)} who={who} /></div>;
}
