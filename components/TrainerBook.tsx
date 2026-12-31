"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cardKey, type FullArtCard } from "@/lib/fullArtCards";
import { itemIconUrl } from "@/lib/itemIcons";
import { Land } from "./Land";
import { pictureUrl } from "@/lib/trainerBooks";
import { colorsFor, loadTrainer, shelfOf, type ShelfTrainer, type TrainerFile } from "@/lib/trainerShelf";
import { now } from "./bookMoves";
import { pickCard } from "./CardGallery";
import CardImage from "./CardImage";
import { OwnButton, OwnedMark } from "./Owned";
import GameSwitch from "./GameSwitch";
import PokeBall from "./PokeBall";
import RearCover from "./RearCover";
import Tilt from "./Tilt";
import { faceOf, TrainerCover, TrainerSide } from "./TrainerCover";
import { animePages, bioPage, gamePages, lastTeamGame, spritePages, teamPages, type TeamPick } from "./TrainerPages";
import { useOpenBook } from "./useOpenBook";
import WorldAir from "./WorldAir";
import styles from "./Book.module.css";
import own from "./TrainerPages.module.css";

type Tab = "bio" | "team" | "games" | "sprites" | "cards" | "anime";
const TABS: { key: Tab; label: string; item: string }[] = [
  { key: "bio", label: "Bio", item: "journal" }, { key: "team", label: "Team", item: "poke-ball" }, { key: "games", label: "Journey", item: "town-map" },
  { key: "sprites", label: "Sprites", item: "vs-recorder" }, { key: "cards", label: "Cards", item: "card-key" }, { key: "anime", label: "Adventures", item: "teachy-tv" },
];
const nth = (i: number) => ({ "--i": i }) as CSSProperties;
// eslint-disable-next-line @next/next/no-img-element
const Item = ({ name }: { name: string }) => <img src={itemIconUrl(name)} alt="" width={30} height={30} className={styles.item} />;

export default function TrainerBook({ trainer, book, spine, swap, nearby, find, pickedGame, onPickGame, onGoTo, openedTab, onClose }: {
  trainer: ShelfTrainer;
  // The book on the shelf, unless this one was opened from another book; and its side, when that is what was tapped.
  book?: HTMLElement;
  spine?: HTMLElement;
  // Opened from another book: which way that one leaves, -1 for left.
  swap?: number;
  nearby: (ShelfTrainer | undefined)[];
  find: (name: string) => ShelfTrainer | undefined;
  pickedGame: string | null;
  onPickGame: (code: string | null) => void;
  onGoTo: (name: string, swap: number, tab: string) => void;
  // The page it opens at: the one that was open in the book before it.
  openedTab?: string;
  onClose: () => void;
}) {
  const [file, setFile] = useState<TrainerFile | "failed" | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [wanted, setTab] = useState<Tab>((openedTab as Tab | undefined) ?? "bio");
  const [teamPick, setTeamPick] = useState<TeamPick>({});
  const [sprite, setSprite] = useState<string | null>(null);
  const [scene, setScene] = useState<number | null>(null);
  const [pickedCard, setPickedCard] = useState<string | null>(null);
  // The site lacks the larger copy of a few pictures.
  const [noBig, setNoBig] = useState(false);
  const data = file === "failed" ? null : file;
  useEffect(() => {
    let closed = false;
    loadTrainer(trainer.slug).then((f) => { if (!closed) setFile(f); }, () => { if (!closed) setFile("failed"); });
    return () => { closed = true; };
  }, [trainer.slug, attempt]);

  const tabs = TABS.filter(({ key }) => key === "bio" || (!!data && {
    team: data.battles.length > 0, games: data.games.length > 0 && data.jobs.length > 0, sprites: data.sprites.length > 0, cards: !!data.cards?.length, anime: data.anime.length > 0,
  }[key]));
  const tab = tabs.some((t) => t.key === wanted) ? wanted : "bio";
  const labelOf = (key: Tab) => TABS.find((t) => t.key === key)!.label;
  // One of theirs, or else every game together; a team is always of one game.
  const picked = pickedGame && trainer.games.includes(pickedGame) ? pickedGame : undefined;
  const teamGame = data ? lastTeamGame(data, picked) : undefined;
  const game = tab === "team" ? teamGame : picked;

  const {
    ready, shutting, open, burst, twoPages, deskRef, bookRef, lidRef, jacketRef, looseRef, pageRef, leftRef, leafsRef,
    close, goToTab, leaveTo, popupCentre, lean, onKeyDown, arrows, pageNo, coverUp, resting, tapCover, held,
  } = useOpenBook<Tab>({ name: trainer.slug, book, spine, swap, tabs: tabs.map((t) => t.key), tab, page: tab, onTab: setTab, onClose });

  const menuShut = useRef(0);
  const available = new Set(tab === "team" ? data?.battles.map((b) => b.game) : trainer.games);
  const gameSwitch = (inPage = false) => available.size > 0 && (
    <GameSwitch game={game} available={available} reset={tab === "team" ? "Newest game" : "Every game"} inPage={inPage} leaving={shutting} onPick={onPickGame} onClosed={() => { menuShut.current = now(); }} />
  );
  const swapTo = (name: string, towards: number) => { if (leaveTo(towards)) onGoTo(name, towards, wanted); };

  const colors = colorsFor(trainer), shelf = shelfOf(trainer.region), title = trainer.name;
   
  const land = (className?: string) => <Land region={shelf.map} className={className} />;
  const backdrop = <span className={styles.place}><i>{land()}</i></span>;
  const haze = <span className={styles.haze}>{land()}</span>;
  const face = faceOf(trainer);
  // eslint-disable-next-line @next/next/no-img-element
  const onlooker = face && <img src={face} alt="" referrerPolicy="no-referrer" className={trainer.art ? own.onlooker : own.onlookerSprite} />;

  const cards = data?.cards ?? [], shownCard = cards.find((c) => cardKey(c.url) === pickedCard) ?? cards[0];
  const bigCard = (card: FullArtCard) => (
    <figure className={styles.card}>
      <Tilt><CardImage key={card.url} url={card.url} loading="eager" /></Tilt>
      <figcaption><b>{card.name}</b>{card.set && `Set: ${card.set}`}</figcaption>
      <OwnButton card={{ url: card.url, name: card.name, set: card.set, who: trainer.name }} />
    </figure>
  );
  const portrait = (
    <div className={own.portrait}>
      {land(styles.placeBlur)}
      {trainer.art
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={pictureUrl(trainer.art, noBig ? "whole" : 600)} alt={title} referrerPolicy="no-referrer" className={own.person} onError={() => setNoBig(true)} />
        : trainer.look === "sprite"
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={trainer.image!} alt={title} referrerPolicy="no-referrer" className={own.pixels} />
          : trainer.image ? <div className={own.held}><Tilt><CardImage url={trainer.image} loading="eager" /></Tilt></div> : <PokeBall className={own.unknown} />}
    </div>
  );

  let [onLeft, onRight]: [ReactNode, ReactNode] = [null, null];
  if (data) {
    const shared = { file: data, trainer, twoPages };
    if (tab === "team" && teamGame) [onLeft, onRight] = teamPages({ ...shared, game: teamGame, pick: teamPick, onPick: setTeamPick, ground: land() });
    if (tab === "games") [onLeft, onRight] = gamePages({ ...shared, game, onOpen: data.battles.length ? (code) => { onPickGame(code); setTeamPick({}); goToTab("team"); } : undefined });
    if (tab === "sprites") [onLeft, onRight] = spritePages({ ...shared, game, pick: sprite, onPick: setSprite, ground: land() });
    if (tab === "anime") [onLeft, onRight] = animePages({ ...shared, pick: scene, onPick: setScene });
    if (tab === "cards") onRight = cards.length === 1 && twoPages ? (
      <div className={styles.outdoors}>{land(styles.placeSharp)}<div className={styles.about}><h3>{shownCard.name}</h3>{shownCard.set && <p>{shownCard.set}</p>}</div></div>
    ) : (
      <>
        {!twoPages && <div className={styles.phoneCard}>{bigCard(shownCard)}</div>}
        {cards.length > 1 && <ul className={styles.gallery}>
          {cards.map((c, i) => (
            <li key={cardKey(c.url)} style={nth(Math.min(i, 9))}>
              <button aria-pressed={c === shownCard} aria-label={[c.name, c.set].filter(Boolean).join(", ")} onClick={(e) => pickCard(e.currentTarget, "#ffd21f", () => setPickedCard(cardKey(c.url)))}><CardImage url={c.thumb} /><OwnedMark url={c.url} /></button>
            </li>
          ))}
        </ul>}
      </>
    );
  }
  const status = file === null ? <p role="status">Loading…</p> : file === "failed" && (
    <div role="alert" className={own.failed}>
      <p>These pages couldn&apos;t be loaded. Check your connection and try again.</p>
      <button onClick={() => { setFile(null); setAttempt((n) => n + 1); }}>Try again</button>
    </div>
  );
  const heading = <><p><span>{title}</span>{tab === "cards" && cards.length > 1 && <span>{cards.length} full art</span>}</p><h2>{tab === "cards" && cards.length === 1 ? "Card" : labelOf(tab)}</h2></>;
  const kin = (data?.family ?? []).flatMap(([name, as]) => { const t = find(name); return t ? [{ t, as }] : []; });

  return (
    <div
      ref={deskRef} className={styles.desk} data-open={open || undefined} data-swapped={swap ? "" : undefined}
      onClick={() => { if (now() - menuShut.current > 400) close(); }} onKeyDown={onKeyDown} onPointerMove={lean}
      style={{ "--c": colors.color, "--deep": colors.deep, "--bright": colors.bright, "--bright2": colors.bright, "--deep2": colors.deep } as CSSProperties}
    >
      <div className={styles.world} aria-hidden><WorldAir shapes={[colors.shape]} colors={colors.air} picture={null} page={TABS.findIndex((t) => t.key === tab)} burst={burst} at={popupCentre} /></div>
      <button onClick={close} className={styles.close} aria-label="Close"><X size={20} /></button>
      {nearby.map((t, i) => t && (
        <button key={i} className={`${styles.next} ${own.next}`} data-side={i ? "right" : "left"} onClick={() => swapTo(t.name, i ? -1 : 1)} aria-label={`${i ? "Next" : "Previous"} trainer: ${t.name}`} title={t.name}>
          {!i && <ChevronLeft size={18} aria-hidden />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {faceOf(t) && <img src={faceOf(t)} alt="" referrerPolicy="no-referrer" data-tall={!!t.art || undefined} />}<span>{t.name}</span>
          {i > 0 && <ChevronRight size={18} aria-hidden />}
        </button>
      ))}
      <div
        ref={bookRef} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} className={`${styles.open} outline-none`}
        data-ready={ready || undefined} data-shutting={shutting || undefined} onClick={(e) => e.stopPropagation()} {...held}
      >
        <div className={styles.half}>
          <div className={styles.marks} role="tablist" aria-label="Pages">
            {tabs.map(({ key, label, item }, i) => (
              <button key={key} style={nth(i)} role="tab" aria-selected={tab === key} data-passed={i < pageNo || undefined} onClick={() => goToTab(key)}><Item name={item} />{label}</button>
            ))}
          </div>
          <div className={styles.board} />
          <RearCover masthead="TRAINERS" corner={trainer.region} name={title} text={data?.jobs.slice(0, 4).map((j) => j.title).join(", ")} picture={land()} spine={<TrainerSide trainer={trainer} />}>{kin.length > 0 && kin.slice(0, 3).map(({ t, as }) => <span key={t.slug}>{t.name}, {as}</span>)}</RearCover>
          <div className={styles.stack} style={{ "--n": tabs.length - 1 - pageNo } as CSSProperties} />
          <div className={styles.page}>
            <div className={styles.sheet} ref={pageRef}>
              {haze}
              {tab === "bio" ? bioPage({ trainer, file: data, game: picked, portrait: twoPages ? null : portrait, status, onTeams: () => goToTab("team") }) : (
                <>
                  {twoPages && tab !== "cards" ? <div className={styles.running} data-side="right">{backdrop}{onlooker}</div> : <div className={styles.running}>{backdrop}{onlooker}{heading}</div>}
                  <div className={styles.body} key={`${tab} ${game}`}>{!twoPages && tab !== "cards" && tab !== "anime" && gameSwitch(true)}{status}{onRight}</div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className={`${styles.half} ${styles.lid}`} ref={lidRef} style={{ transform: "rotateY(-180deg)" }}>
          <div className={styles.jacket} ref={jacketRef} aria-hidden />
          <div className={styles.inside}><div className={styles.stack} style={{ "--n": pageNo } as CSSProperties} /><div className={styles.illus} ref={leftRef}>
            {twoPages && (tab === "bio" ? portrait : tab === "cards" ? shownCard && <>{land(styles.placeSharp)}{bigCard(shownCard)}</> : (
              <div className={styles.sheet}>
                {haze}
                <div className={styles.running} data-side="left">{heading}</div>
                <div className={styles.body} key={`${tab} ${game}`}>{onLeft}</div>
              </div>
            ))}
          </div></div>
        </div>

        {twoPages && (ready || shutting) && gameSwitch()}
        {kin.length > 0 && (
          <div className={styles.versions} role="group" aria-label="Family and friends" data-many={kin.length > 5 || undefined}>
            {kin.map(({ t, as }, i) => (
              <button key={t.slug} className={`${styles.kin} ${own.kin}`} style={nth(i)} onClick={() => swapTo(t.name, 1)} aria-label={`Open the book of ${t.name}, ${as}`} title={`${t.name}, ${as}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {faceOf(t) && <img src={faceOf(t)} alt="" referrerPolicy="no-referrer" data-tall={!!t.art || undefined} />}
                <span>{t.name}<small>{as}</small></span>
              </button>
            ))}
          </div>
        )}
        {!book && <div className={styles.loose} ref={looseRef} data-loose aria-hidden inert><TrainerCover trainer={trainer} /></div>}
        {([["left", ChevronLeft, "Previous"], ["right", ChevronRight, "Next"]] as const).map(([side, Arrow, word]) => {
          const step = arrows[side], label = step && (step.to ? `${word} page: ${labelOf(step.to)}` : step.label!);
          return (
            <button key={side} className={styles.turn} data-side={side} disabled={!step} onClick={step?.go} aria-label={label ?? `${word} page`} title={step ? step.to ? labelOf(step.to) : step.label! : undefined}>
              <Arrow size={28} strokeWidth={3} aria-hidden />
            </button>
          );
        })}
        {coverUp && resting && <button className={styles.flip} data-side={coverUp} onClick={tapCover} aria-label="Put the book back" />}
        <div className={styles.leafs} ref={leafsRef} aria-hidden inert />
      </div>
    </div>
  );
}
