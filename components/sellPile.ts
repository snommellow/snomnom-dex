// Sells a pile of cards at once, and takes those of which none is left out of the binder as well.
import { binder } from "@/lib/binder";
import { binders, withCard } from "@/lib/binders";
import { pulls } from "@/lib/pulls";
import { copiesOf, soldAll, wallet, type Ware } from "@/lib/wallet";

export interface Sale { many: number; sum: number; /** Nothing was bought, sold or opened since. */ open: () => boolean; undo: () => void }
export function sellPile(pile: { it: Ware; many: number }[], day: number): Sale {
  const was = wallet.get(), { wallet: after, many, sum } = soldAll(was, pile, day), had = binder.get(), books = binders.get(), left = copiesOf(pulls.get().seen, after);
  const gone = new Set(pile.map((p) => p.it.key).filter((k) => had[k] && !left[k]));
  wallet.set(after);
  if (gone.size) {
    binders.set(books.map((b) => b.cards.reduce((all, k) => (gone.has(k) ? withCard([all], b.id, k)[0] : all), b)));
    binder.set(Object.fromEntries(Object.entries(had).filter(([k]) => !gone.has(k))));
  }
  const without = binder.get(), booksAfter = binders.get(), open = () => wallet.get() === after;
  return { many, sum, open, undo: () => {
    if (!open()) return;
    wallet.set(was);
    // What was sorted in the meantime stays as it is.
    if (binders.get() === booksAfter) binders.set(books);
    if (gone.size) binder.set(binder.get() === without ? had : { ...Object.fromEntries([...gone].map((k) => [k, had[k]])), ...binder.get() });
  } };
}
