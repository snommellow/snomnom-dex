import type { CSSProperties, ReactNode } from "react";
import { iconOf } from "@/lib/menuIcons";
import type { AltForm, PokemonSummary } from "@/lib/pokeapi";
import { formatName } from "@/lib/pokemonNames";
import { worldOf } from "@/lib/typeWorlds";
import { useDexNumber } from "./DexNumber";
import styles from "./SpineFace.module.css";

/** The side of a book: the same one on the spine shelf and on a cover you pick up. */
export function Side({ name, image, foot, deep, band, tall, grain, className = "" }: { grain?: Record<string, string>; name: string; image?: string; foot?: ReactNode; deep: string; band: string; tall?: boolean; className?: string }) {
  return (
    <span className={`${styles.face} ${className}`} data-long={name.length > 13 || undefined} data-grain={grain ? "" : undefined} style={{ ...grain, "--deep": deep, "--band": band } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {image && <img src={image} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" data-tall={tall || undefined} />}
      <b>{name}</b>
      <small>{foot}</small>
    </span>
  );
}

export default function SpineFace({ pokemon, form, className }: { pokemon: PokemonSummary; form?: AltForm; className?: string }) {
  const [type, second = type] = (form ?? pokemon).types;
  const numberOf = useDexNumber();
  return (
    <Side
      name={form?.displayName ?? formatName(pokemon.name)} image={iconOf(pokemon.id, form)}
      foot={numberOf(pokemon.id)} deep={worldOf(type).deep} band={worldOf(second).bright} className={className}
    />
  );
}
