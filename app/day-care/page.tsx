import type { Metadata } from "next";
import DayCareClient from "@/components/DayCareClient";
import { gameFont } from "@/lib/bookFont";
import { castAndStages } from "@/lib/cast";

export const metadata: Metadata = { title: "Day Care — Snomnom Dex" };

export default function DayCarePage() {
  return <div className={gameFont.variable}><DayCareClient {...castAndStages()} /></div>;
}
