import { playMade } from "@/lib/bookSounds";
import { lookOf } from "@/lib/shopGame";
import { makePress, moodOfSet, PRESSES, type Press } from "@/lib/shopSounds";
import type { SetFace } from "@/lib/tcgSets";

/** Lets a button of a shop be heard: those that say which press they are, and the large ones, by their class. */
export function shopPress(target: EventTarget, set: Pick<SetFace, "id" | "name" | "day" | "grain" | "series">, classes: Partial<Record<Press, string>>) {
  const el = (target as HTMLElement).closest("button");
  if (!el || el.disabled) return;
  const press = (el.dataset.press as Press | undefined) ?? PRESSES.find((p) => classes[p] && el.classList.contains(classes[p]));
  if (!press) return;
  const { look, era } = lookOf(set.day, set.series), mood = moodOfSet(set.name, set.grain);
  playMade(`${press} ${set.id}`, (rate) => makePress(press, { look, era, mood, id: set.id }, rate));
}
