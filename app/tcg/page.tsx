import type { Metadata } from "next";
import TcgClient from "@/components/TcgClient";
import { gameFont } from "@/lib/bookFont";
import { tcgShelf } from "@/lib/tcgShelf";

export const metadata: Metadata = { title: "TCG Dex — Snomnom Dex" };

export default function TcgPage() {
  return <div className={gameFont.variable}><TcgClient {...tcgShelf()} /></div>;
}
