"use client";

import Image from "next/image";
import { memo, useState } from "react";
import BookCover from "@/components/BookCover";
import CardImage from "@/components/CardImage";
import HomeArt from "@/components/HomeArt";
import { useDexNumber } from "./DexNumber";
import SpineFace from "./SpineFace";
import styles from "@/components/Book.module.css";
import type { PokemonSummary, AltForm } from "@/lib/pokeapi";
import { loadDetails } from "@/lib/pokedexDetails";
import { baseFormLabel, extractAltFormParts, formatName } from "@/lib/pokemonNames";
import { homePicture as HOME_SPRITE } from "@/lib/menuIcons";
import { TYPE_COLOR, typeIconUrl } from "@/lib/typeColors";

const OFFICIAL_ART = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;


const SPRITES = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items";
// No Dynamax/Gigantamax item sprite exists in this asset repo (checked many name variants —
// dynamax-band, dynamax-crystal, dynite-ore, etc. all 404), so "gmax" is intentionally omitted
// here rather than pointing at a broken URL (which was rendering as a tiny broken-image glyph).
const FORM_ICON_URL: Record<string, string> = {
  mega:     `${SPRITES}/key-stone.png`,
  regional: `${SPRITES}/oval-charm.png`,
};

export type SelectHandler = (selection: { pokemon: PokemonSummary; form?: AltForm; formLabel?: string; book?: HTMLElement; spine?: HTMLElement; swap?: number; tab?: string }) => void;

interface Props {
  pokemon: PokemonSummary;
  // Set when this card is an alternate form; `pokemon` then describes that form.
  form?: AltForm;
  formLabel?: string;
  onSelect?: SelectHandler;
}

const PokemonCard = memo(function PokemonCard({ pokemon, form, formLabel: formLabelProp, onSelect }: Props) {
  const formCategory = form?.category;
  // Base entries with same-named alt forms get their own subtitle so the grid can tell them apart.
  const formLabel = formLabelProp || baseFormLabel(pokemon.name);
  const primaryType = pokemon.types[0] ?? "normal";
  const typeColor = TYPE_COLOR[primaryType] ?? "#828282";

  const hasSpecialCard = (pokemon.bgCandidates?.length ?? 0) > 0;
  const candidates = [...(pokemon.bgCandidates ?? []), OFFICIAL_ART(pokemon.id)];
  const [bgIndex, setBgIndex] = useState(0);
  const bgUrl = candidates[bgIndex] ?? OFFICIAL_ART(pokemon.id);

  const numberOf = useDexNumber();

  const bordered = !hasSpecialCard && !!pokemon.regularCardUrl;
  const isArtwork = !bordered && (bgUrl === pokemon.artworkUrl || bgIndex === candidates.length - 1);
  // Evolved cards also print a badge of what they evolve from.
  const evolved = pokemon.familyOrder > 0 || formCategory === "mega" || formCategory === "gmax";

  return (
    <BookCover
      id={form?.slug ?? pokemon.id}
      color={typeColor}
      spine={(className) => <SpineFace pokemon={pokemon} form={form} className={className} />}
      onOpen={onSelect && ((book) => onSelect({ pokemon, form, formLabel, book }))}
      // Get a head start on the detail view; a failure here is retried when it opens.
      onHover={() => { loadDetails(pokemon.id).catch(() => {}); }}
      masthead="POKÉDEX"
      corner={<>
              {formCategory && FORM_ICON_URL[formCategory] && (formCategory !== "regional" || form?.displayCategory === "regional") && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={FORM_ICON_URL[formCategory]}
                  alt={formCategory}
                  style={{ width: 13, height: 13, objectFit: "contain", imageRendering: "pixelated" }}
                />
              )}
        <span className="text-white font-black tabular-nums leading-none" style={{ fontSize: 9, letterSpacing: ".06em" }}>
          #{String(numberOf(pokemon.id)).padStart(3, "0")}
        </span>
      </>}
      name={formatName(pokemon.name)}
      tagline={pokemon.genus
        ? `The ${pokemon.genus.replace(/\s*Pokémon\s*/i, "").trim()}.${formLabel ? ` The ${formLabel}.` : ""}`
        : formLabel ? `The ${formLabel}.` : undefined}
      art={<>
          {/* Card art: sharp, then blurred copies in exactly the same place that show only over the card's own
              printed text. Clears when the book is picked up. */}
          {isArtwork ? <HomeArt home={pokemon.home} art={bgUrl} onError={() => setBgIndex((i) => Math.min(i + 1, candidates.length - 1))} /> : (bordered ? ["", styles.soft, styles.softer] : ["", styles.text]).map((focus) => (
            <div
              key={focus}
              className={`absolute inset-0 z-[1] overflow-hidden pointer-events-none ${focus}`}
              data-evolved={evolved || undefined}
              data-mega={formCategory === "mega" || undefined}
              style={{ clipPath: "inset(20px 1px 1px round 3px)" }}
            >
              {bordered ? (
                /* Regular card: scale up from top so only name + artwork fits in container */
                <CardImage
                  url={pokemon.regularCardUrl!}
                  style={{
                    position: "absolute", top: 0, left: "50%",
                    width: "100%", height: "auto",
                    transform: "translateX(-50%) translateY(6%) scale(1.75)",
                    transformOrigin: "top center",
                  }}
                />
              ) : (
                <CardImage
                  url={bgUrl}
                  className="absolute inset-0 w-full h-full object-cover object-top"
                  style={{ transform: "scale(1.05) translateY(5%)", transformOrigin: "top center" }}
                  onError={focus ? undefined : () => setBgIndex((i) => Math.min(i + 1, candidates.length - 1))}
                />
              )}
            </div>
          ))}

      </>}
      figure={isArtwork ? undefined : <>
            {!formCategory ? (
              <div data-figure className={`absolute bottom-1 right-1 w-10 h-10 ${styles.over}`}>
                <Image
                  src={HOME_SPRITE(pokemon.id)}
                  alt={pokemon.name}
                  fill
                  sizes="64px"
                  unoptimized
                  className="object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.5)]"
                  loading="lazy"
                />
              </div>
            ) : (
              <div data-figure className={`absolute bottom-1 right-1 w-10 h-10 ${styles.over}`}>
                <Image
                  src={pokemon.spriteUrl ?? pokemon.artworkUrl ?? HOME_SPRITE(pokemon.id)}
                  alt={pokemon.name}
                  fill
                  sizes="64px"
                  unoptimized
                  className="object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.5)]"
                  loading="lazy"
                />
              </div>
            )}
      </>}
      pills={<>
            {pokemon.types.map((type) => {
              const bg = TYPE_COLOR[type] ?? "#828282";
              return (
                <span
                  key={type}
                  className="flex items-center rounded-full text-white uppercase font-extrabold"
                  style={{ backgroundColor: bg, fontSize: 7, letterSpacing: "0.03em", padding: "3px 4px 3px 4px", width: 58, textShadow: "0 1px 2px rgba(0,0,0,.45)" }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={typeIconUrl(type)} alt="" aria-hidden className="w-3 h-3 flex-shrink-0 object-contain" />
                  <span style={{ flex: 1, textAlign: "center" }}>{type}</span>
                </span>
              );
            })}
      </>}
    />
  );
});

export default PokemonCard;

// A form's data in the shape of a Pokémon, for its cover and its pages.
export function formSummary(form: AltForm, base: PokemonSummary): PokemonSummary {
  return {
    id: base.id,
    name: extractAltFormParts(form.displayName, form.category).baseName,
    types: form.types,
    spriteUrl: form.homeSpriteUrl,
    artworkUrl: form.artworkUrl,
    genus: base.genus,
    bgCandidates: form.regularCardUrl
      ? []
      : [form.tcgUrl, form.artworkUrl].filter((u): u is string => !!u),
    regularCardUrl: form.regularCardUrl ?? undefined,
    altForms: [],
    home: form.home ?? base.home,
    familyId: base.id,
    familyOrder: base.familyOrder,
  };
}

// Alt form card: renders the exact same PokemonCard
export const AltFormCard = memo(function AltFormCard({ form, base, onSelect }: { form: AltForm; base: PokemonSummary; onSelect?: SelectHandler }) {
  const { formLabel } = extractAltFormParts(form.displayName, form.category);
  return <PokemonCard pokemon={formSummary(form, base)} form={form} formLabel={formLabel} onSelect={onSelect} />;
});
