import type { Metadata } from "next";
import BinderClient from "@/components/BinderClient";
import { gameFont } from "@/lib/bookFont";
import { tcgShelf } from "@/lib/tcgShelf";

export const metadata: Metadata = { title: "Binder — Snomnom Dex" };

export default function BinderPage() {
  return <div className={gameFont.variable}><BinderClient {...tcgShelf()} /></div>;
}
