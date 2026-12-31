import type { Metadata } from "next";
import SettingsClient from "@/components/SettingsClient";
import { gameFont } from "@/lib/bookFont";

export const metadata: Metadata = { title: "Settings — Snomnom Dex" };

export default function SettingsPage() {
  return <div className={gameFont.variable}><SettingsClient /></div>;
}
