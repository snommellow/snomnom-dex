// The letters of the games, or what comes closest to them, only fetched when a shop of their time is opened: the Game Boy, the Advance and the DS,
// the narrow ones of the 3DS, the round ones of Sword & Shield and the app, and those since Scarlet & Violet.
import { Archivo_Narrow, Cabin, Fira_Sans_Condensed, Press_Start_2P, VT323 } from "next/font/google";
const small = Press_Start_2P({ weight: "400", subsets: ["latin"], variable: "--font-gb", preload: false });
const soft = VT323({ weight: "400", subsets: ["latin"], variable: "--font-ds", preload: false });
const narrow = Archivo_Narrow({ weight: ["600", "700"], subsets: ["latin"], variable: "--font-3ds", preload: false });
const round = Cabin({ weight: ["600", "700"], subsets: ["latin"], variable: "--font-hd", preload: false });
const slim = Fira_Sans_Condensed({ weight: ["500", "600", "700"], subsets: ["latin"], variable: "--font-sv", preload: false });
export const dots = { variable: `${small.variable} ${soft.variable} ${narrow.variable} ${round.variable} ${slim.variable}` };
