import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import NaturesClient from "@/components/NaturesClient";
import { fightersOf } from "@/lib/abilityDex";
import { gameFont } from "@/lib/bookFont";
import { statBook } from "@/lib/natureDex";

export const metadata: Metadata = { title: "Natures — Snomnom Dex" };

export default function NaturesPage() {
  const pokemon = JSON.parse(fs.readFileSync(path.join(process.cwd(), "lib", "pokemon-data.json"), "utf-8"));
  return <div className={gameFont.variable}><NaturesClient who={fightersOf(pokemon)} stats={statBook(pokemon)} /></div>;
}
