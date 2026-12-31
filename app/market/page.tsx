import type { Metadata } from "next";
import MarketClient from "@/components/MarketClient";
import { gameFont } from "@/lib/bookFont";
import { tcgShelf } from "@/lib/tcgShelf";

export const metadata: Metadata = { title: "Market — Snomnom Dex" };

export default function MarketPage() {
  const { sets, day, forms } = tcgShelf();
  return <div className={gameFont.variable}><MarketClient sets={sets} day={day} forms={forms} /></div>;
}
