import type { Metadata } from "next";
import MyPokemonClient from "@/components/MyPokemonClient";
import { gameFont } from "@/lib/bookFont";
import { castAndStages } from "@/lib/cast";

export const metadata: Metadata = { title: "My Pokémon — Snomnom Dex" };

export default function MyPokemonPage() {
  return <div className={gameFont.variable}><MyPokemonClient {...castAndStages()} /></div>;
}
