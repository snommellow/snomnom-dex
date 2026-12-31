"use client";

import { useRef, useSyncExternalStore } from "react";
import { Heart } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { favorites } from "@/lib/favorites";
import styles from "./Caught.module.css";

export const useFavorites = () => useSyncExternalStore(favorites.subscribe, favorites.get, favorites.none);

/** Beside the open book: puts it under Favorites, or takes it out. */
export function FavoriteButton({ book, name }: { book: string; name: string }) {
  const on = useFavorites().has(book), ref = useRef<HTMLButtonElement>(null);
  function press() {
    const added = favorites.toggle(book);
    playBook(added ? "land" : "lift");
    if (added && !matchMedia("(prefers-reduced-motion: reduce)").matches) ref.current?.querySelector("svg")?.animate([{ scale: 1 }, { scale: .7, offset: .2 }, { scale: 1.45, offset: .55 }, { scale: 1 }], { duration: 420, easing: "ease-out" });
  }
  return (
    <button ref={ref} className={`${styles.button} ${styles.heart}`} aria-pressed={on} aria-label={`${name} is a favorite`} title={on ? "Take out of Favorites" : "Add to Favorites"} onClick={(e) => { e.stopPropagation(); press(); }}>
      <Heart size={24} strokeWidth={3} fill={on ? "#ee3a3a" : "none"} aria-hidden />
    </button>
  );
}
