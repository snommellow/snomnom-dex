import type { Metadata } from "next";
import SimulationClient from "@/components/SimulationClient";
import { gameFont } from "@/lib/bookFont";
import { castAndStages } from "@/lib/cast";

export const metadata: Metadata = { title: "Simulation — Snomnom Dex" };

export default function SimulationPage() {
  return <div className={gameFont.variable}><SimulationClient {...castAndStages()} /></div>;
}
