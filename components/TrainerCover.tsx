"use client";

import { memo, useState, type CSSProperties } from "react";
import { gameOf } from "@/lib/games";
import { pictureUrl } from "@/lib/trainerBooks";
import { colorsFor, loadTrainer, shelfOf, type ShelfTrainer } from "@/lib/trainerShelf";
import { TYPE_COLOR, typeIconUrl } from "@/lib/typeColors";
import BookCover from "./BookCover";
import CardImage from "./CardImage";
import { useNear } from "./CardSlot";
import PokeBall from "./PokeBall";
import { Side } from "./SpineFace";
import book from "./Book.module.css";
import styles from "./TrainerCover.module.css";

export type OpenTrainer = (opened: { trainer: ShelfTrainer; book?: HTMLElement; spine?: HTMLElement }) => void;

/** A small picture of them, for the side of the book and the lists. */
export const faceOf = (t: ShelfTrainer) => (t.art ? pictureUrl(t.art, 300) : t.look === "sprite" ? t.image! : undefined);

export function TrainerSide({ trainer, className }: { trainer: ShelfTrainer; className?: string }) {
  const { deep, bright } = colorsFor(trainer), gen = gameOf(trainer.games[0])?.gen;
  return <Side name={trainer.name} image={faceOf(trainer)} tall={!!trainer.art} foot={gen && `G${gen}`} deep={deep} band={bright} className={className} />;
}

export const TrainerCover = memo(function TrainerCover({ trainer, onOpen }: { trainer: ShelfTrainer; onOpen?: OpenTrainer }) {
  const [failed, setFailed] = useState(false);
  const { color } = colorsFor(trainer), { name, look, image, type, region, title, games, art } = trainer;
  const shelf = shelfOf(region), gen = gameOf(games[0])?.gen, card = look === "full" || look === "bordered";
  const pill = (text: string, background: string, icon?: string) => (
    <span className="flex items-center rounded-full text-white uppercase font-extrabold" style={{ backgroundColor: background, fontSize: 7, letterSpacing: "0.03em", padding: "3px 6px 3px 4px", minWidth: 58, textShadow: "0 1px 2px rgba(0,0,0,.45)" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {icon && <img src={icon} alt="" aria-hidden className="w-3 h-3 flex-shrink-0 object-contain" />}
      <span style={{ flex: 1, textAlign: "center" }}>{text}</span>
    </span>
  );
  return (
    <BookCover
      id={trainer.slug}
      color={color}
      spine={(className) => <TrainerSide trainer={trainer} className={className} />}
      onOpen={onOpen && ((book) => onOpen({ trainer, book }))}
      onHover={() => { loadTrainer(trainer.slug).catch(() => {}); }}
      masthead="TRAINERS"
      corner={gen && <span className="text-white font-black tabular-nums leading-none" style={{ fontSize: 9, letterSpacing: ".06em" }}>GEN {gen}</span>}
      name={<span style={name.length > 15 ? { fontSize: Math.max(9.5, 210 / name.length) } : undefined}>
        {/* The signs come from another typeface, too thin for the white edge. */}
        {name.split(/([♂♀])/).map((part, i) => (i % 2 ? <span key={i} style={{ WebkitTextStroke: 0 }}>{part}</span> : part))}
      </span>}
      tagline={title === "Trainer Class" ? undefined : `${title}.`}
      art={!image || failed ? (
        <div className={styles.nobody} style={{ color }}><PokeBall /></div>
      ) : card ? ["", styles.words].map((focus) => (
        // The card, and over its printed words the same card out of focus.
        <div key={focus} className={`absolute inset-0 z-[1] overflow-hidden pointer-events-none ${focus && `${book.soft} ${focus}`}`} data-look={look} style={{ clipPath: "inset(20px 1px 1px round 3px)" }}>
          <CardImage url={image} className={styles[look]} onError={focus ? undefined : () => setFailed(true)} />
        </div>
      )) : (
        <div className={styles.ground} style={{ "--c1": color } as CSSProperties}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={art && look === "art" ? pictureUrl(art, 400) : image} alt="" loading="lazy" referrerPolicy="no-referrer" className={styles[look]} onError={() => setFailed(true)} />
        </div>
      )}
      pills={<>{type && pill(type, TYPE_COLOR[type], typeIconUrl(type))}{pill(region === "Universal" ? "Class" : region, shelf.color)}</>}
    />
  );
});

/** Holds its place until it is near the screen. */
export const TrainerSlot = memo(function TrainerSlot({ trainer, eager, onOpen }: { trainer: ShelfTrainer; eager: boolean; onOpen: OpenTrainer }) {
  const [shown, ref] = useNear(eager), { color } = colorsFor(trainer);
  return shown ? <TrainerCover trainer={trainer} onOpen={onOpen} /> : <div ref={ref} className="pokedex-slot" style={{ borderColor: color, color }}>{trainer.name}</div>;
});
