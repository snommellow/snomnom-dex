"use client";

import { useEffect } from "react";
import { fetchCards, lastAsked, playBook } from "@/lib/bookSounds";
import { soundOf } from "@/lib/pressSounds";

/** Gives every button, switch and link its sound, unless what it does already has one. */
export default function PressSounds() {
  useEffect(() => {
    const press = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.("a, button, select, [role=switch], [role=radio], [role=option]");
      if (!el) return;
      const path = el.getAttribute("href"), base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
      const name = soundOf({
        tag: el.tagName.toLowerCase(), role: el.getAttribute("role"), href: base && path?.startsWith(base) ? path.slice(base.length) || "/" : path, checked: el.getAttribute("aria-checked"),
        pressed: el.getAttribute("aria-pressed") ?? el.getAttribute("aria-current"), expanded: el.getAttribute("aria-expanded"), label: el.getAttribute("aria-label"), disabled: (el as HTMLButtonElement).disabled,
      });
      if (!name) return;
      const before = performance.now();
      // Once it has done what it does. A page that turns or a book that opens is enough to hear.
      setTimeout(() => { if (lastAsked < before) playBook(name); }, 30);
    };
    // The recordings of cards, a moment before anything can be clicked.
    const early = () => fetchCards();
    addEventListener("click", press, true);
    addEventListener("pointermove", early, { once: true, passive: true });
    addEventListener("pointerdown", early, { once: true, passive: true });
    return () => { removeEventListener("click", press, true); removeEventListener("pointermove", early); removeEventListener("pointerdown", early); };
  }, []);
  return null;
}
