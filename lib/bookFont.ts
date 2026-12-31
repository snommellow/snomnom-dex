import { Anybody, Kanit } from "next/font/google";

export const bookFont = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--font-book" });
// Inside the opened book.
export const gameFont = Kanit({ subsets: ["latin"], weight: ["500", "700", "800"], variable: "--font-game" });
