// Which picture opens a book when there are two: the photo from Scarlet & Violet's Pokédex, or the anime. Remembered for
// the next visit.
export type PictureChoice = "game" | "anime";
const KEY = "snomnom-pictures";
let now: PictureChoice | undefined;
const listeners = new Set<() => void>();
export const pictureChoice = {
  subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
  get: (): PictureChoice => {
    if (now === undefined) try { now = localStorage.getItem(KEY) === "anime" ? "anime" : "game"; } catch { /* private browsing */ }
    return now ??= "game";
  },
  first: (): PictureChoice => "game",
  set: (choice: PictureChoice) => {
    now = choice;
    try { localStorage.setItem(KEY, choice); } catch { /* private browsing: just this once */ }
    listeners.forEach((l) => l());
  },
};
