import local from "next/font/local";
import styles from "./fonts.module.css";

// The files are in the project (fonts/), so that making the site never depends on what Google answers that day.
const book = local({ src: [{ path: "../fonts/anybody-100-900-latin.woff2", weight: "100 900" }], variable: "--font-book-latin", preload: true, declarations: [{ prop: "unicode-range", value: "U+??,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+304,U+308,U+329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD" }, { prop: "font-stretch", value: "50% 150%" }] });
const bookMore = local({ src: [{ path: "../fonts/anybody-100-900-ext.woff2", weight: "100 900" }], variable: "--font-book-ext", preload: false, adjustFontFallback: false, declarations: [{ prop: "unicode-range", value: "U+100-2BA,U+2BD-2C5,U+2C7-2CC,U+2CE-2D7,U+2DD-2FF,U+304,U+308,U+329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF" }, { prop: "font-stretch", value: "50% 150%" }] });
const game = local({ src: [{ path: "../fonts/kanit-500-latin.woff2", weight: "500" }, { path: "../fonts/kanit-700-latin.woff2", weight: "700" }, { path: "../fonts/kanit-800-latin.woff2", weight: "800" }], variable: "--font-game-latin", preload: true, declarations: [{ prop: "unicode-range", value: "U+??,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+304,U+308,U+329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD" }] });
const gameMore = local({ src: [{ path: "../fonts/kanit-500-ext.woff2", weight: "500" }, { path: "../fonts/kanit-700-ext.woff2", weight: "700" }, { path: "../fonts/kanit-800-ext.woff2", weight: "800" }], variable: "--font-game-ext", preload: false, adjustFontFallback: false, declarations: [{ prop: "unicode-range", value: "U+100-2BA,U+2BD-2C5,U+2C7-2CC,U+2CE-2D7,U+2DD-2FF,U+304,U+308,U+329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF" }] });
export const bookFont = { variable: `${book.variable} ${bookMore.variable} ${styles.fBook}` };
// Inside the opened book.
export const gameFont = { variable: `${game.variable} ${gameMore.variable} ${styles.fGame}` };
