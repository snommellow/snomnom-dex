// What can't be shared. The words are the ones the Generation V games refuse, in all their languages.
import words from "./words.json";

const LOOKS: Record<string, string> = { "0": "o", "1": "i", "!": "i", "3": "e", "4": "a", "@": "a", "5": "s", "$": "s", "7": "t", "8": "b" };
const plain = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
const disguised = (s: string) => plain(s).replace(/[0134578!@$]/g, (c) => LOOKS[c] ?? c);
const letters = (s: string) => s.replace(/[^\p{L}\p{N}]/gu, "");
const once = (s: string) => s.replace(/(.)\1+/gu, "$1");

const WORDS = [...new Set(words.map((w) => letters(plain(w))))].filter((w) => w.length > 1);
// Short ones are part of too many good names to look for inside one.
const SHORT = new Set(WORDS.filter((w) => w.length < 4)), LONG = WORDS.filter((w) => w.length >= 4);

export const LONGEST = 12;
export type Refusal = "empty" | "long" | "letters" | "word" | "contact";

/** Two ways to write the same name. */
export const sameName = (name: string) => plain(name).replace(/\s+/g, " ").trim();
export const tidy = (name: string) => name.normalize("NFC").replace(/\s+/g, " ").trim();

/** Why a name can't be shared, or null when it can be looked at. */
export function refusal(raw: string): Refusal | null {
  const name = tidy(raw);
  if (!letters(name)) return "empty";
  if ([...name].length > LONGEST) return "long";
  if (!/^[\p{L}\p{M}\p{N} .,'’!?&+\-♂♀★☆♥♪]+$/u.test(name)) return "letters";
  if ((name.match(/\p{N}/gu)?.length ?? 0) > 4 || /\.\p{L}{2,}|www/iu.test(name)) return "contact";
  for (const seen of [plain(name), disguised(name)]) {
    const whole = letters(seen);
    if (SHORT.has(whole) || seen.split(/[^\p{L}\p{N}]+/u).some((part) => SHORT.has(part))) return "word";
    if (LONG.some((w) => whole.includes(w) || (w === once(w) && once(whole).includes(w)))) return "word";
  }
  return null;
}
