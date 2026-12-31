"use client";

import { memo, useEffect, useRef, useState } from "react";
import type { AltForm, PokemonSummary } from "@/lib/pokeapi";
import { formatName } from "@/lib/pokemonNames";
import { TYPE_COLOR } from "@/lib/typeColors";
import PokemonCard, { AltFormCard, type SelectHandler } from "./PokemonCard";

// One observer for every slot; each slot is told once, when it first gets close to the screen.
const waiting = new WeakMap<Element, () => void>();
let observer: IntersectionObserver | undefined;
function whenNearScreen(el: Element, show: () => void): () => void {
  observer ??= new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      waiting.get(target)?.();
      observer?.unobserve(target);
    }
  }, { rootMargin: "800px 0px" });
  waiting.set(el, show);
  observer.observe(el);
  return () => observer?.unobserve(el);
}

/** Whether to draw it yet: once it has come near the screen, or right away. */
export function useNear(eager: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(eager);
  useEffect(() => {
    if (shown || !ref.current) return;
    return whenNearScreen(ref.current, () => setShown(true));
  }, [shown]);
  return [shown, ref] as const;
}

interface Props {
  pokemon: PokemonSummary;
  form?: AltForm;
  // Drawn right away, without waiting to be scrolled to.
  eager: boolean;
  onSelect: SelectHandler;
}

// Holds a card's place in the grid and draws the real card (a few dozen elements and a large
// image) once it's near the screen. The name keeps the browser's find-in-page working.
export default memo(function CardSlot({ pokemon, form, eager, onSelect }: Props) {
  const [shown, ref] = useNear(eager);

  if (shown) {
    return form
      ? <AltFormCard form={form} base={pokemon} onSelect={onSelect} />
      : <PokemonCard pokemon={pokemon} onSelect={onSelect} />;
  }
  const color = TYPE_COLOR[(form ?? pokemon).types[0]] ?? "#828282";
  return (
    <div ref={ref} className="pokedex-slot" style={{ borderColor: color, color }}>
      {form?.displayName ?? formatName(pokemon.name)}
    </div>
  );
}, (a, b) => a.pokemon === b.pokemon && a.form === b.form && a.onSelect === b.onSelect);
