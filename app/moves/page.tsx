import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import MovesClient from "@/components/MovesClient";
import { gameFont } from "@/lib/bookFont";
import { learnersOf, moveRows } from "@/lib/moveDex";

export const metadata: Metadata = { title: "Moves — Snomnom Dex" };
const read = (file: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "lib", file), "utf-8"));

export default function MovesPage() {
  return <div className={gameFont.variable}><MovesClient rows={moveRows(read("game-facts.json"))} who={learnersOf(read("pokemon-data.json"))} /></div>;
}
