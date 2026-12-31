import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import WhosThatGame from "@/components/WhosThatGame";
import { bookFont, gameFont } from "@/lib/bookFont";
import type { PokemonSummary } from "@/lib/pokeapi";
import { formatName } from "@/lib/pokemonNames";

export const metadata: Metadata = { title: "Who's That Pokémon? — Snomnom Dex" };

export default function WhoIsThatPage() {
  const all = JSON.parse(fs.readFileSync(path.join(process.cwd(), "lib/pokemon-data.json"), "utf-8")) as PokemonSummary[];
  return (
    <div className={`${bookFont.variable} ${gameFont.variable}`}>
      <WhosThatGame players={all.map(({ id, name, types, genus, familyId }) => ({ id, name: formatName(name), types, genus, familyId }))} />
    </div>
  );
}
