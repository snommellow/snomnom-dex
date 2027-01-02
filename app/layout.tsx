import { Band } from "@/components/Music";
import OwnMenus from "@/components/OwnMenus";
import PressSounds from "@/components/PressSounds";
import SwipeTabs from "@/components/SwipeTabs";
import type { Metadata } from "next";
import "./globals.css";
import KeyFocus from "@/components/KeyFocus";
import { gameFont } from "@/lib/bookFont";
import { siteFont } from "@/lib/siteFont";
import { LOST_PICTURES_SCRIPT } from "@/lib/lostPictures";
import { PHONE_SOUND_SCRIPT } from "@/lib/phoneSound";
import { THEME_SCRIPT } from "@/lib/theme";
import { WAIT_SCRIPT } from "@/lib/priceMode";

export const metadata: Metadata = {
  title: "Snomnom Dex — Pokédex",
  description: "Every Pokémon has a book of its own.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      // The theme is put on it before React arrives.
      suppressHydrationWarning
      className={`${siteFont.variable} ${gameFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script dangerouslySetInnerHTML={{ __html: PHONE_SOUND_SCRIPT + ";" + THEME_SCRIPT + ";" + WAIT_SCRIPT + ";" + LOST_PICTURES_SCRIPT }} />
        {children}<PressSounds /><KeyFocus /><OwnMenus /><SwipeTabs /><Band />
      </body>
    </html>
  );
}
