import type { Metadata } from "next";
import ThemesClient from "@/components/ThemesClient";
import { gameFont } from "@/lib/bookFont";

export const metadata: Metadata = { title: "Themes — Snomnom Dex" };

export default function ThemesPage() {
  return <div className={gameFont.variable}><ThemesClient /></div>;
}
