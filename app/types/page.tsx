import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import TypesClient from "@/components/TypesClient";
import { gameFont } from "@/lib/bookFont";
import { allFighters } from "@/lib/typeFighters";

export const metadata: Metadata = { title: "Types — Snomnom Dex" };

export default function TypesPage() {
  return <div className={gameFont.variable}><TypesClient all={allFighters(JSON.parse(fs.readFileSync(path.join(process.cwd(), "lib", "pokemon-data.json"), "utf-8")))} /></div>;
}
