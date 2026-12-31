// The binders one makes for oneself, next to the one with every card in it. A card in any of them is one of those in lib/binder.ts.
import { saved } from "./account";
import { isBack } from "./binderBack";

export interface MadeBinder { id: string; name: string; color: string; /** The card in the window of its cover. */ cover?: string; /** Behind the cards on its cover: see lib/binderBack.ts. Without it, its colour. */ back?: string; /** Their keys, in the order they were put in. */ cards: string[] }
const NONE: MadeBinder[] = [];
export const COLORS = ["#c9322f", "#e07a1f", "#e3b21b", "#3b8f4a", "#1f8a8a", "#2b62c9", "#6a45b5", "#c2457f", "#3a3a48"];

export function readBinders(saved: string | null): MadeBinder[] {
  try {
    const all: unknown = JSON.parse(saved ?? "[]");
    if (!Array.isArray(all)) return NONE;
    const seen = new Set<string>(), text = (x: unknown): x is string => typeof x === "string" && x.length > 0 && x.length <= 400;
    return all.flatMap((b: Partial<MadeBinder> | null) => {
      if (!b || !text(b.id) || seen.has(b.id) || typeof b.name !== "string" || !/^#[0-9a-f]{6}$/i.test(b.color ?? "") || !Array.isArray(b.cards)) return [];
      seen.add(b.id);
      return [{ id: b.id, name: b.name.slice(0, 40), color: b.color!, ...(text(b.cover) ? { cover: b.cover } : {}), ...(text(b.back) && isBack(b.back) ? { back: b.back } : {}), cards: [...new Set(b.cards.filter(text))] }];
    });
  } catch { return NONE; }
}
/** Puts a card in, or takes it out again. */
export const withCard = (all: MadeBinder[], id: string, key: string): MadeBinder[] => all.map((b) => (b.id !== id ? b : b.cards.includes(key) ? { ...b, cards: b.cards.filter((k) => k !== key), ...(b.cover === key ? { cover: undefined } : {}) } : { ...b, cards: [...b.cards, key] }));

const kept = saved("snomnom-binders", readBinders, NONE);
export const binders = { ...kept, set: (next: MadeBinder[]) => kept.put(next) };
