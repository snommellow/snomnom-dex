import { Band } from "@/components/Music";
import OwnMenus from "@/components/OwnMenus";
import PressSounds from "@/components/PressSounds";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import KeyFocus from "@/components/KeyFocus";
import { gameFont } from "@/lib/bookFont";
import { LOST_PICTURES_SCRIPT } from "@/lib/lostPictures";
import { THEME_SCRIPT } from "@/lib/theme";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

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
      className={`${geistSans.variable} ${geistMono.variable} ${gameFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT + ";" + LOST_PICTURES_SCRIPT }} />
        {children}<PressSounds /><KeyFocus /><OwnMenus /><Band />
      </body>
    </html>
  );
}
