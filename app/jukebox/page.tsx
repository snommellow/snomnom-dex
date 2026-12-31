import type { Metadata } from "next";
import JukeboxClient from "@/components/JukeboxClient";
import { gameFont } from "@/lib/bookFont";
import { shows } from "@/lib/bands";

export const metadata: Metadata = { title: "Jukebox — Snomnom Dex" };

export default function JukeboxPage() {
  return <div className={gameFont.variable}><JukeboxClient shows={shows()} /></div>;
}
