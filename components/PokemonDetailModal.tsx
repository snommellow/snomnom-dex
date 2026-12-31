"use client";

import { Fragment, useContext, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X, Music, Volume2 } from "lucide-react";
import type { AltForm, PokemonSummary } from "@/lib/pokeapi";
import type { Stats } from "@/lib/standings";
import { detailsFor, detailsIn, loadDetails, loadMoveBook, loadRunners, newestGame, type ChampRunner, type DetailsFile } from "@/lib/pokedexDetails";
import { SIX } from "@/lib/champions";
import { textIn } from "@/lib/moves";
import { GAMES, gameOf } from "@/lib/games";
import { livesIn } from "@/lib/habitats";
import { cardKey, galleryFor, looksOf, relatedCards, type FullArtCard } from "@/lib/fullArtCards";
import { familyTree } from "@/lib/familyTree";
import { kinOf } from "@/lib/kin";
import { canFly } from "@/lib/fliers";
import { baseFormLabel, extractAltFormParts, formatEggGroup, formatName, formatTerm } from "@/lib/pokemonNames";
import { homePicture as HOME_SPRITE, iconOf } from "@/lib/menuIcons";
import { itemIconUrl } from "@/lib/itemIcons";
import { pictureChoice } from "@/lib/pictureChoice";
import { closeUp, photosOf } from "@/lib/sceneArt";
import { formNumber, placeUrl, sceneUrl } from "@/lib/places";
import { regionsOf } from "@/lib/regionMaps";
import { TYPE_COLOR, typeIconUrl } from "@/lib/typeColors";
import type { MoveBook } from "@/lib/gameFacts";
import { readEntry, warmUpVoices } from "@/lib/pokedexVoice";
import { airOf } from "@/lib/signatures";
import { cryUrl, worldOf } from "@/lib/typeWorlds";
import CardImage from "./CardImage";
import { CaughtButton } from "./Caught";
import { FavoriteButton } from "./FavoriteButton";
import { OwnButton } from "./Owned";
import EggPage from "./EggPage";
import EvolutionPage from "./EvolutionPage";
import LocationPage from "./LocationPage";
import GameSwitch from "./GameSwitch";
import PictureSwitch from "./PictureSwitch";
import { FIRST_PICK, GoAttacks, GoCandy, GoCatch, GoCredit, GoLeagues, GoModes, GoPower, GoRaids, type GoPick } from "./GoPage";
import { BattleAttacks, BattleGuard } from "./BattlePage";
import { learned, movePages, taught, type KnownMove, type MovePick } from "./MovesPage";
import { FIRST_CHAMP, champMovePages, champMoves, SpeedPage, trainingPages, type ChampPick } from "./ChampionsPage";
import { FIRST_SLEEP, sleepPages, type SleepPick } from "./SleepPage";
import PokeBall from "./PokeBall";
import RearCover from "./RearCover";
import SpineFace from "./SpineFace";
import SizePage from "./SizePage";
import { adventurePages, FIRST_ADVENTURE, type AdventurePick } from "./AdventurePage";
import NicknamePage, { FIRST_NAME, type NamePick } from "./NicknamePage";
import { CardGallery, pickCard } from "./CardGallery";
import { FIRST_SPRITE, spritePages, type SpritePick } from "./SpritesPage";
import { FIRST_STATS, statPages, type Rival, type StatPick } from "./StatsPage";
import Tilt from "./Tilt";
import WorldAir from "./WorldAir";
import { DexNumbers } from "./DexNumber";
import PokemonCard, { AltFormCard, formSummary } from "./PokemonCard";
import { now } from "./bookMoves";
import { useOpenBook } from "./useOpenBook";
import styles from "./Book.module.css";
import { landEnding } from "@/lib/lands";

const OFFICIAL_ART = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;


// eslint-disable-next-line @next/next/no-img-element
const Item = ({ name }: { name: string }) => <img src={itemIconUrl(name)} alt="" width={30} height={30} className={styles.item} />;

// Position in a row, for entrances that follow one another.
const nth = (i: number) => ({ "--i": i }) as CSSProperties;

// The pages that say something else in every game.
const BY_GAME = new Set<TabKey>(["bio", "sprites", "stats", "abilities", "eggGroups", "moves", "battle", "location", "adventures"]);
// Those a game can do without.
const NEEDS: Partial<Record<TabKey, "eggs" | "abilities">> = { abilities: "abilities", eggGroups: "eggs" };

type TabKey = "bio" | "card" | "sprites" | "stats" | "abilities"  | "size" | "eggGroups" | "moves" | "battle" | "evolution" | "location" | "adventures" | "nicknames" | "goCp" | "goAttacks" | "goBattles" | "goCandy" | "chTraining" | "chSpeed" | "chMoves" | "slStyles" | "slIslands" | "slHelping";

const TABS: { key: TabKey; label: string; item: string }[] = [
  { key: "bio", label: "Bio", item: "journal" },
  { key: "card", label: "Cards", item: "card-key" },
  { key: "sprites", label: "Sprites", item: "vs-recorder" },
  { key: "stats", label: "Stats", item: "potion" },
  { key: "size", label: "Size", item: "heavy-ball" },
  { key: "abilities", label: "Abilities", item: "ability-capsule" },
  { key: "eggGroups", label: "Egg Group", item: "mystery-egg" },
  { key: "moves", label: "Moves", item: "tm-normal" },
  { key: "battle", label: "Battle", item: "x-attack" },
  { key: "evolution", label: "Evolution", item: "fire-stone" },
  { key: "location", label: "Location", item: "town-map" },
  { key: "adventures", label: "Adventures", item: "teachy-tv" },
  { key: "nicknames", label: "Nicknames", item: "friend-ball" },
  // The book of someone in the Pokémon GO Dex has these instead of what only the other games have.
  { key: "goCp", label: "CP", item: "great-ball" },
  { key: "goAttacks", label: "Attacks", item: "tm-normal" },
  { key: "goBattles", label: "Battles", item: "muscle-band" },
  { key: "goCandy", label: "Candy", item: "rare-candy" },
  // And of someone in the Champions Dex, these.
  { key: "chTraining", label: "Training", item: "power-weight" },
  { key: "chSpeed", label: "Speed", item: "quick-claw" },
  { key: "chMoves", label: "Moves", item: "tm-normal" },
  // And in the Pokémon Sleep Dex.
  { key: "slStyles", label: "Sleep styles", item: "blue-flute" },
  { key: "slIslands", label: "Islands", item: "town-map" },
  { key: "slHelping", label: "Helping", item: "oran-berry" },
];

const HEADLINE: Record<Exclude<TabKey, "bio">, string> = {
  slStyles: "Sleep styles", slIslands: "Islands", slHelping: "Helping", chTraining: "Training", chSpeed: "Speed", chMoves: "Moves",
  card: "Cards", sprites: "Sprites", stats: "Stats", size: "Size", abilities: "Abilities", eggGroups: "Egg groups", moves: "Moves", battle: "Battle", evolution: "Evolution", location: "Location", adventures: "Adventures", nicknames: "Nicknames", goCp: "CP", goAttacks: "Attacks", goBattles: "Battles", goCandy: "Candy",
};

// These run on from the left page to the right, under one heading. The others have a picture page on the left.
const RUNS_ON = new Set<TabKey>(["nicknames", "sprites", "adventures", "stats", "abilities", "moves", "battle", "goAttacks", "goBattles", "goCandy", "chTraining", "chSpeed", "chMoves", "slHelping"]);
const GO_TABS = new Set<TabKey>(["goCp", "goAttacks", "goBattles", "goCandy"]);
const GO_ORDER: TabKey[] = ["bio", "card", "goCp", "goAttacks", "goBattles", "goCandy", "size", "evolution", "adventures", "nicknames"];
const CHAMP_TABS = new Set<TabKey>(["chTraining", "chSpeed", "chMoves"]);
const CHAMP_ORDER: TabKey[] = ["bio", "card", "chTraining", "chSpeed", "abilities", "chMoves", "battle", "sprites", "size", "evolution", "adventures", "nicknames"];

const SLEEP_ORDER: TabKey[] = ["bio", "card", "slStyles", "slIslands", "slHelping", "size", "evolution", "adventures", "nicknames"];

export default function PokemonDetailModal({
  opened: cover,
  base,
  relatives,
  openedForm,
  book,
  spine,
  swap,
  openedTab,
  onClose,
  nearby,
  dexGame,
  dexRegion,
  pickedGame,
  onPickGame,
  onGoTo,
}: {
  // The book taken off the shelf, as drawn there.
  opened: PokemonSummary;
  // The Pokémon it belongs to. All its forms share this book.
  base: PokemonSummary;
  // Everyone in its evolution family, itself included.
  relatives: PokemonSummary[];
  openedForm?: string;
  // The book on the shelf, unless this one was opened from another book.
  book?: HTMLElement;
  // The same book seen from the side, when that is what was tapped.
  spine?: HTMLElement;
  // Opened from another book: which way that one leaves, -1 for left.
  swap?: number;
  // Opened by following a nickname: at that page.
  // The page it opens at: the one that was open in the book before it.
  openedTab?: string;
  onClose: () => void;
  // The Pokémon numbered just before and just after this one.
  nearby: (PokemonSummary | undefined)[];
  onGoTo: (id: number, form?: string, swap?: number, tab?: string) => void;
  // The game whose Pokédex is open, and the one picked in the book instead.
  dexGame?: string;
  // The region of the open part of it.
  dexRegion?: string;
  pickedGame: string | null;
  onPickGame: (code: string | null) => void;
}) {
  const [slug, setSlug] = useState(openedForm);
  const form = base.altForms.find((f) => f.slug === slug);
  const formLabel = form ? extractAltFormParts(form.displayName, form.category).formLabel : baseFormLabel(base.name);
  const gridPokemon = form ? formSummary(form, base) : base;
  const [file, setFile] = useState<DetailsFile | "failed" | null>(null);
  const [attempt, setAttempt] = useState(0);
  const loadedFile = file === "failed" ? null : file;
  const [speaking, setSpeaking] = useState(false);
  const [wantedTab, setTab] = useState<TabKey>((openedTab as TabKey | undefined) ?? "bio");
  // Without a game picked: the one whose Pokédex is open, or else the newest it is in that has such a page.
  const newest = loadedFile ? detailsFor(loadedFile, form) : null;
  const itsGames = loadedFile?.games[slug ?? ""] ?? {};
  const chosen = [pickedGame, dexGame].find((code) => code && itsGames[code]) ?? undefined;
  const lately = newest && newestGame(newest, itsGames);
  const inGo = dexGame === "GO", inChamp = dexGame === "Champ", champ = inChamp ? loadedFile?.champ : undefined, fighter = champ?.entries[slug ?? ""];
  const inSleep = dexGame === "Sleep", asleep = inSleep ? loadedFile?.sleep : undefined, sleeper = asleep?.entries[slug ?? ""];
  // An app of its own: none of its pages are any other game's.
  const inApp = inGo || inChamp || inSleep;
  const [sleepPick, setSleepPick] = useState<SleepPick>(FIRST_SLEEP);
  const [champPick, setChampPick] = useState<ChampPick>(FIRST_CHAMP);
  const [runners, setRunners] = useState<ChampRunner[] | null>(null);
  useEffect(() => {
    if (!inChamp) return;
    let closed = false;
    loadRunners().then((r) => { if (!closed) setRunners(r); }, () => {});
    return () => { closed = true; };
  }, [inChamp]);
  const [pick, setPick] = useState<GoPick>(FIRST_PICK);
  const [spritePick, setSpritePick] = useState<SpritePick>(FIRST_SPRITE);
  const [adventurePick, setAdventurePick] = useState<AdventurePick>(FIRST_ADVENTURE);
  const [namePick, setNamePick] = useState<NamePick>(FIRST_NAME);
  const [statPick, setStatPick] = useState<StatPick>(FIRST_STATS);
  const [kinFiles, setKinFiles] = useState<Record<number, DetailsFile>>({});
  const [movePick, setMovePick] = useState<MovePick>({ way: "level", move: null });
  const [moveBook, setMoveBook] = useState<MoveBook | null>(null);
  // Shared by every book, so it is there by the time someone turns to the moves.
  useEffect(() => {
    let closed = false;
    loadMoveBook().then((b) => { if (!closed) setMoveBook(b); }, () => {});
    return () => { closed = true; };
  }, [attempt]);
  const need = NEEDS[wantedTab];
  const game = gameOf(chosen ?? (need && gameOf(lately)?.lacks?.includes(need) ? GAMES.findLast((g) => itsGames[g.code] && !g.lacks?.includes(need))?.code : lately));
  const pokemon: PokemonSummary = { ...gridPokemon, ...(newest && (game && itsGames[game.code] ? detailsIn(newest, itsGames[game.code], game.code) : newest)),
    ...(champ && fighter ? { types: fighter.types, stats: SIX.map((name, i) => ({ name, value: fighter.base[i] })), abilities: fighter.abilities.map((name) => ({ name, isHidden: false, effect: champ.abilities[name].says })) } : {}) };
  // Set once the form has been switched, which gets its own entrance.
  const [changed, setChanged] = useState(false);
  const [pickedCard, setPickedCard] = useState<string | null>(null);
  // The pictures that wouldn't load.
  const [noPhoto, setNoPhoto] = useState<string[]>([]);
  const pictures = useSyncExternalStore(pictureChoice.subscribe, pictureChoice.get, pictureChoice.first);
  const numbers = useContext(DexNumbers);
  const slotName = String(openedForm ?? base.id);
  const coverForm = base.altForms.find((f) => f.slug === openedForm);
  // Where the Size and Egg pages put their left half.
  const [leftHost, setLeftHost] = useState<HTMLElement | null>(null);
  const title = formatName(pokemon.name);
  const cardUrl = form ? (form.regularCardUrl ? null : form.tcgUrl) : base.bgCandidates[0];
  const anyCard = cardUrl ?? gridPokemon.regularCardUrl;
  const cards = galleryFor(loadedFile?.cards ?? [], slug, anyCard ? { name: title, url: anyCard, fullArt: !!cardUrl } : null);
  // Its other cards go at the end. With only a few in all, those of its other forms and its family are there too.
  const onlyPlain = cards.length === 1 && !cardUrl && !cards[0].set;
  const fullArt = onlyPlain ? [] : cards;
  const regular = (loadedFile?.regular?.[slug ?? ""] ?? []).filter((c) => !fullArt.some((f) => cardKey(f.url) === cardKey(c.url)));
  if (onlyPlain && !regular.some((c) => cardKey(c.url) === cardKey(cards[0].url))) regular.unshift(cards[0]);
  const related = !loadedFile || fullArt.length + regular.length > 3 ? [] : relatedCards([...fullArt, ...regular], loadedFile.cards ?? [], slug, base, relatives);
  // Cards that don't say which form they show are with all of the forms it could be.
  const unsure = !slug || looksOf(base).some((f) => f.slug === slug) ? loadedFile?.regular?.["?"] ?? [] : [];
  const everyCard = [...fullArt, ...regular, ...unsure, ...related];
  const shownCard = everyCard.find((c) => cardKey(c.url) === pickedCard) ?? everyCard[0];
  // The book keeps its colours, whatever its type was once.
  const primaryType = gridPokemon.types[0] ?? "normal";
  const typeColor = TYPE_COLOR[primaryType] ?? "#828282";
  const world = worldOf(primaryType), second = worldOf(gridPokemon.types[1] ?? primaryType);
  const air = airOf(pokemon.id, gridPokemon.genus ?? "", gridPokemon.types);

  // Its first home ever, or in the Pokédex of one game, where that game has it.
  const firstHome = loadedFile?.places[formNumber(pokemon.artworkUrl, pokemon.id)] ?? loadedFile?.places[pokemon.id];
  const itsHomes = chosen ? loadedFile?.homes?.[slug ?? ""]?.[chosen] : undefined;
  const place = (itsHomes?.find((h) => h.region === dexRegion) ?? itsHomes?.[0])?.place ?? firstHome;
  const lairs = loadedFile?.habitats[slug ?? ""] ?? loadedFile?.habitats[""] ?? [];
  const regions = regionsOf(livesIn(lairs, chosen), firstHome, gameOf(chosen));
  // Where the page opens: the newest place it lives.
  const latest = chosen ? undefined : GAMES.findLast((g) => livesIn(lairs, g.code).length);
  const land = landEnding(slug), ownAdventure = !land && slug ? loadedFile?.adventures?.[slug] : undefined, told = ownAdventure ?? loadedFile?.adventures?.[land];
  // A Mega Evolution or any other form only has the trainers who use it.
  const adventure = told && form && form.displayCategory !== "regional" ? { ...told, trainers: loadedFile?.formTrainers?.[form.slug] ?? [] } : told;
  // In a game's own Pokédex, only the family there is in it.
  const steps = (loadedFile?.base.evolutionSteps ?? []).filter((s, _, all) => all.length < 2 || !dexGame || relatives.some((p) => p.id === s.id))
    .map((s, _, all) => (s.fromId === null || all.some((o) => o.id === s.fromId) ? s : { ...s, fromId: null, method: null }));
  const evolves = steps.length > 1;
  const availableTabs = (inApp ? (inGo ? GO_ORDER : inSleep ? SLEEP_ORDER : CHAMP_ORDER).map((key) => TABS.find((t) => t.key === key)!) : TABS).filter(({ key }) => {
    if (GO_TABS.has(key)) return inGo && !!loadedFile?.go?.entries[slug ?? ""];
    if (CHAMP_TABS.has(key)) return !!fighter;
    if (key.startsWith("sl")) return !!sleeper;
    if (key === "card") return cards.length > 0;
    if (key === "sprites") return !!loadedFile?.sprites?.[slug ?? ""];
    if (key === "adventures") return !!adventure;
    if (key === "stats") return (pokemon.stats?.length ?? 0) > 0;
    if (key === "size") return !!pokemon.heightM || !!pokemon.weightKg;
    if (key === "abilities") return !!fighter || (newest?.abilities?.length ?? 0) > 0;
    if (key === "eggGroups") return (pokemon.eggGroups?.length ?? 0) > 0;
    if (key === "battle" || key === "nicknames") return !!loadedFile;
    if (key === "moves") return (pokemon.levelUpMoves?.length ?? 0) > 0;
    if (key === "evolution") return evolves || base.altForms.length > 0;
    if (key === "location") return lairs.length > 0 || regions.length > 0;
    return true;
  }).map((t) => t.key === "evolution" && !evolves ? { ...t, label: "Forms", item: "key-stone" } : t);

  const labelOf = (key: TabKey) => availableTabs.find((t) => t.key === key)!.label;

  // A form can lack a page the last one had.
  const tab = availableTabs.some((t) => t.key === wantedTab) ? wantedTab : "bio";

  const {
    ready, shutting, open, burst, setBurst, twoPages, deskRef, popupRef, bookRef, lidRef, jacketRef, looseRef, pageRef, leftRef, leafsRef, until, hush, still,
    close, goToTab, leavePage, leaveTo, popupCentre, lean, onKeyDown, arrows, pageNo, coverUp, resting, tapCover, held,
  } = useOpenBook({ name: slotName, book, spine, swap, tabs: availableTabs.map((t) => t.key), tab, page: `${tab} ${slug}`, onTab: (next) => { setChanged(false); setTab(next); }, onClose });
  useEffect(() => warmUpVoices(), []);

  // The family's own stats, to compare with.
  const kinIds = relatives.filter((p) => p.id !== base.id).map((p) => p.id).join();
  useEffect(() => {
    if (tab !== "stats" || !kinIds) return;
    let closed = false;
    for (const id of kinIds.split(",").map(Number)) loadDetails(id).then((f) => { if (!closed) setKinFiles((all) => ({ ...all, [id]: f })); }, () => {});
    return () => { closed = true; };
  }, [tab, kinIds]);

  useEffect(() => {
    let closed = false;
    loadDetails(gridPokemon.id).then(
      (f) => { if (!closed) setFile(f); },
      () => { if (!closed) setFile("failed"); },
    );
    return () => { closed = true; };
  }, [gridPokemon.id, attempt]);

  // A tap beside the open list of games closes that, not the book.
  const menuShut = useRef(0);
  // These show every game at once until one is picked.
  const everywhere = tab === "location" || tab === "adventures";
  const gameSwitch = (inPage = false) => game && (
    <GameSwitch
      game={everywhere ? chosen : game.code} available={new Set(Object.keys(itsGames))} reset={dexGame ? undefined : everywhere ? "Every game" : "Newest game"}
      inPage={inPage} leaving={shutting} onPick={onPickGame} onClosed={() => { menuShut.current = now(); }}
    />
  );

  function speak() {
    if (!pokemon.flavorText || !window.speechSynthesis) return;
    setSpeaking(true);
    const intro = [title, formLabel, pokemon.genus && `The ${pokemon.genus}`].filter(Boolean).join(". ");
    until(readEntry(`${intro}. ${pokemon.flavorText}`, () => { if (still()) setSpeaking(false); }));
  }

  function swapTo(id: number, version?: string, way?: number) {
    const line = relatives.map((p) => p.id);
    // Later in the family is further along, like a later page.
    const towards = way ?? (line.indexOf(id) < line.indexOf(base.id) ? 1 : -1);
    if (leaveTo(towards)) onGoTo(id, version, towards, wantedTab);
  }

  const versions = [undefined, ...base.altForms.map((f) => f.slug)];
  function goToForm(next: string | undefined) {
    if (next === slug) return;
    hush();
    leavePage(versions.indexOf(next) < versions.indexOf(slug));
    setPickedCard(null);
    setTab(tab);
    setSlug(next);
    setChanged(true);
    setBurst((n) => n + 1);
  }

  // Tapping the Pokémon makes it hop and call out.
  function greet() {
    const cry = new Audio(cryUrl(pokemon.artworkUrl, pokemon.id));
    cry.volume = 0.4;
    cry.play().catch(() => {});
    setBurst((n) => n + 1);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    popupRef.current?.querySelector("img")?.animate([
      { transform: "none" },
      { transform: "scale(1.1, .86)", offset: 0.14 },
      { transform: "translateY(-15%) scale(.95, 1.08) rotate(-4deg)", offset: 0.42 },
      { transform: "scale(1.08, .9)", offset: 0.74 },
      { transform: "none" },
    ], { duration: 620, easing: "ease-out" });
  }

  // Where it was first found.
  const placePicture = (className?: string) => place && (
    // eslint-disable-next-line @next/next/no-img-element
    <img key={`${placeUrl(place)}${className ?? ""}`} src={placeUrl(place)} alt="" className={className} data-left={place.left} referrerPolicy="no-referrer"
      onError={(e) => { if (place.photo) { if (e.currentTarget.src !== sceneUrl(place.scene)) e.currentTarget.src = sceneUrl(place.scene); } }} />
  );
  const backdrop = <span className={styles.place}><i>{placePicture()}</i></span>;
  const slotKey = slug ?? pokemon.id;
  const artwork = pokemon.artworkUrl ?? OFFICIAL_ART(pokemon.id);
  const homePicture = form ? form.homeSpriteUrl ?? artwork : HOME_SPRITE(pokemon.id);
  const photos = photosOf(slotKey, pictures).filter((p) => !noPhoto.includes(p.url)), photo = photos[0] ?? null;
  const pictureSwitch = (inPage = false) => photos.length > 1 && <PictureSwitch now={photo.from} inPage={inPage} leaving={!inPage && (shutting || tab !== "bio")} />;

  const versionList = [
    { slug: undefined as string | undefined, name: formatName(base.name), label: baseFormLabel(base.name) ?? "Standard", image: iconOf(base.id) },
    ...base.altForms.map((f) => ({
      slug: f.slug as string | undefined, name: f.displayName, label: extractAltFormParts(f.displayName, f.category).formLabel,
      image: iconOf(base.id, f),
    })),
  ];
  const kin = kinOf(relatives, base.id);
  const shownForms = versionList.length > 1 ? versionList : [];
  const nameOf = (id: number) => formatName(relatives.find((p) => p.id === id)?.name ?? "");
  const hanging = versionList.length + kin.length;

  const bigCard = (card: FullArtCard, named = true) => (
    <figure className={styles.card}>
      <Tilt><CardImage key={card.url} url={card.url} loading="eager" /></Tilt>
      {named && <figcaption><b>{card.name}</b>{card.set && `Set: ${card.set}`}</figcaption>}
      {named && <OwnButton card={{ url: card.url, name: card.name, set: card.set, id: card.of ?? base.id, ...((card.of ? card.forms?.[0] : slug) ? { form: card.of ? card.forms![0] : slug } : {}) }} />}
    </figure>
  );

  // The whole picture, uncropped, across the top of the first two pages. Without a photo, its home, and the
  // Pokémon stands up out of the fold.
  const scenery = (side: "left" | "right" | "whole") => (
    <div className={styles.scenery} data-side={side} aria-hidden>
      <div>
        {photo ? (
          <>
            {/* Fills the sides where a picture isn't wide enough. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {photo.x !== 12 && <img key={`${photo.url} beyond`} src={photo.url} alt="" className={styles.beyond} referrerPolicy="no-referrer" />}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={photo.url} src={photo.url} alt="" className={styles.photo} data-still={photo.x !== 12 || undefined} referrerPolicy="no-referrer"
              style={closeUp(photo)}
              // Close enough to the shape of the pages to fill them.
              onLoad={(e) => { const { naturalWidth: w, naturalHeight: h } = e.currentTarget; if (w / h > 1.7) e.currentTarget.style.objectFit = "cover"; }}
              onError={() => setNoPhoto((all) => [...all, photo.url])} />
          </>
        ) : (
          <>
            {placePicture(styles.placeSharp)}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={homePicture} src={homePicture} alt="" className={styles.star} data-changed={changed || undefined} />
          </>
        )}
      </div>
    </div>
  );
  // A page that is all scenery, for where there is only enough to say for one.
  const outdoors = <div className={styles.outdoors}>{placePicture(styles.placeSharp)}</div>;

  const nameplate = (
    <div className={styles.nameplate} data-home={!twoPages || undefined} style={{ "--len": Math.max(7, title.length) } as CSSProperties}>
      {!twoPages && backdrop}
      <p>
        <span>{numbers && !numbers.has(pokemon.id) && "National "}No. {String(numbers?.get(pokemon.id) ?? pokemon.id).padStart(3, "0")}</span>
        {formLabel && <b>{formLabel}</b>}
        <span>{pokemon.genus}</span>
      </p>
      <h2 key={slug ?? "standard"} aria-label={title}>
        {title.split(" ").map((word, w, all) => (
          <span key={w} aria-hidden>
            {[...word].map((letter, i) => <i key={i} style={nth(all.slice(0, w).join("").length + i)}>{letter}</i>)}
          </span>
        ))}
      </h2>
      <div className={styles.pills}>
        {pokemon.types.map((type) => (
          <span key={type} className={styles.pill} style={{ "--type": TYPE_COLOR[type], "--type-deep": worldOf(type).deep } as CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={typeIconUrl(type)} alt="" aria-hidden />
            <span>{type}</span>
          </span>
        ))}
      </div>
      <dl>
        <div><dt>Height</dt><dd>{pokemon.heightM != null ? <>{pokemon.heightM.toFixed(1)}<small> m</small></> : "—"}</dd></div>
        <div><dt>Weight</dt><dd>{pokemon.weightKg != null ? <>{pokemon.weightKg.toFixed(1)}<small> kg</small></> : form?.category === "gmax" ? <>???<small> kg</small></> : "—"}</dd></div>
      </dl>
      {twoPages && !inGo && !inSleep && place?.name && <p className={styles.found} style={{ "--n": place.name.length + (place.as?.length ?? 0) + 18 } as CSSProperties}>{place.as ? `First found as ${place.as}: ` : "First found: "}<b>{place.name}</b></p>}
    </div>
  );

  const status = (
    <>
      {file === null && <p className="text-sm" role="status">Loading…</p>}
      {file === "failed" && (
        <div role="alert" className="text-sm text-gray-700">
          <p>These details couldn&apos;t be loaded. Check your connection and try again.</p>
          <button
            onClick={() => { setFile(null); setAttempt((n) => n + 1); }}
            className="mt-2 px-3 py-1.5 rounded-lg bg-gray-800 text-white text-xs font-bold"
          >
            Try again
          </button>
        </div>
      )}
    </>
  );

  const entry = (
    <div className={styles.entry} data-home={twoPages || undefined}>
      {/* Where it lives, for the Pokémon that stands up out of the page. */}
      {twoPages && <span className={styles.home}>{placePicture()}</span>}
      {status}
      {loadedFile && pokemon.flavorText && (
        <div className={styles.said}>
          {/* The whole text box reads itself out, so there is nothing small to aim for. */}
          {twoPages && <button className={styles.speak} onClick={speak} disabled={speaking} aria-label="Read description aloud" title="Read aloud"><Volume2 size={24} /></button>}
          <div className={styles.intro} data-long={pokemon.flavorText.length > 150 || undefined}>
            <p className="sr-only">{pokemon.flavorText}</p>
            {/* Types itself out, like the text box in the games. */}
            <p key={pokemon.flavorText} aria-hidden>
              {[...pokemon.flavorText].map((letter, i) => <i key={i} style={nth(i)}>{letter}</i>)}
            </p>
          </div>
        </div>
      )}
      {/* The picture's strip has room for the entry alone; the rest is with the name. */}
      {!twoPages && (
      <div className={styles.facts}>
        <dl>
          {place?.name && (
            <div>
              <dt>{place.as ? `First found as ${place.as}` : "First found"}</dt>
              <dd>{place.name}</dd>
            </div>
          )}
          {(pokemon.eggGroups?.length ?? 0) > 0 && (
            <div><dt>Egg groups</dt><dd>{pokemon.eggGroups?.map(formatEggGroup).join(", ")}</dd></div>
          )}
        </dl>
        {pokemon.flavorText && (
          <button onClick={speak} disabled={speaking} aria-label="Read description aloud">
            <Volume2 size={18} />{speaking ? "Reading…" : "Read"}
          </button>
        )}
      </div>
      )}
    </div>
  );

  const heading = (
    <>
      <p>
        <span>{title}{formLabel ? `, ${formLabel}` : ""}</span>
        {tab === "card" && fullArt.length > 1 && <span>{fullArt.length} full art</span>}
      </p>
      <h2>{tab === "card" && everyCard.length === 1 ? "Card" : tab === "evolution" && !evolves ? "Forms" : tab !== "bio" && HEADLINE[tab]}</h2>
    </>
  );
  // eslint-disable-next-line @next/next/no-img-element
  const onlooker = <img key={artwork} src={artwork} alt="" />;

  // Each page's contents. Where there is one page, all of it is on the right.
  let [onLeft, onRight]: [ReactNode, ReactNode] = [null, null];
  if (loadedFile) {
    if (tab === "card") {
      onRight = (
        <>
          {!twoPages && <div className={styles.phoneCard}>{bigCard(shownCard)}</div>}
          <CardGallery groups={[["Full art", fullArt], ["Its forms and family", related], ["More cards", regular], [regular.length ? "Could be any of its forms" : "More cards", unsure]]} shown={shownCard} onPick={(card, at) => pickCard(at, typeColor, () => setPickedCard(cardKey(card.url)))} />
        </>
      );
    }
    const sprites = loadedFile.sprites?.[slug ?? ""];
    if (tab === "sprites" && sprites) {
      [onLeft, onRight] = spritePages({ sprites, models: loadedFile.models?.[slug ?? ""], game: inChamp ? "Champ" : game?.code, name: title, ground: placePicture(styles.placeSharp), pick: spritePick, onPick: setSpritePick, twoPages });
    }
    if (tab === "adventures" && adventure) {
      [onLeft, onRight] = adventurePages({ adventure, called: form?.displayName, name: (land || ownAdventure) && form ? form.displayName : formatName(base.name),
        self: form && photo && !land && !ownAdventure ? { name: form.displayName, photo } : undefined, game: chosen, ground: placePicture(styles.placeSharp), pick: adventurePick, onPick: setAdventurePick, twoPages });
    }
    if (tab === "nicknames") {
      const page = (side: "left" | "right" | "both") => (
        <NicknamePage
          side={side} id={base.id} name={formatName(base.name)} picture={artwork} steps={loadedFile.base.evolutionSteps ?? []} famous={loadedFile.nicknames ?? []}
          available={[...Object.keys(loadedFile.games[""] ?? {}), ...(loadedFile.go ? ["GO"] : [])]} game={inGo ? "GO" : chosen ?? lately ?? undefined} ground={placePicture(styles.placeSharp)}
          pick={namePick} onPick={setNamePick} onOpen={(to) => swapTo(to)} twoPages={twoPages}
        />
      );
      [onLeft, onRight] = twoPages ? [page("left"), page("right")] : [null, page("both")];
    }
    if (tab === "stats" && pokemon.stats) {
      // Its other forms and its family, as this game has them. Those that change nothing are no comparison.
      const inGame = (own: DetailsFile, f?: AltForm) => {
        const facts = game && own.games[f?.slug ?? ""]?.[game.code];
        return facts && detailsIn(detailsFor(own, f), facts, game.code).stats;
      };
      const same = (other?: Stats) => !other || other.every((x, i) => x.value === pokemon.stats![i]?.value);
      const region = landEnding(slug);
      const rivals: Rival[] = [
        ...versionList.filter((v) => v.slug !== slug).flatMap((v) => {
          const stats = inGame(loadedFile, base.altForms.find((f) => f.slug === v.slug));
          return same(stats) ? [] : [{ key: v.slug ?? "standard", name: v.name, image: v.image, stats }];
        }),
        ...relatives.filter((p) => p.id !== base.id).flatMap((p) => {
          const f = region ? p.altForms.find((a) => a.slug.includes(region)) : undefined, own = kinFiles[p.id], stats = own && inGame(own, f);
          return own && !stats ? [] : [{ key: String(p.id), name: f?.displayName ?? formatName(p.name), image: f?.homeSpriteUrl ?? HOME_SPRITE(p.id), stats }];
        }),
      ];
      [onLeft, onRight] = statPages({ stats: pokemon.stats, standing: game && itsGames[game.code]?.standing, game, rivals, pick: statPick, onPick: setStatPick, twoPages });
    }
    if (tab === "size") {
      onRight = (
        <SizePage
          pokemon={{ name: form?.displayName ?? title, image: artwork, heightM: pokemon.heightM, weightKg: pokemon.weightKg, flies: canFly({ ...pokemon, name: base.name }) }}
          place={place?.name} game={chosen} ground={placePicture()} leftPage={twoPages ? leftHost : null}
        />
      );
    }
    const lacking = !fighter && game && need && game.lacks?.includes(need) && (
      <p className={styles.lacking}><b>{need === "eggs" ? "No Eggs here" : "No Abilities here"}</b>{game.gen < 3 ? `${need === "eggs" ? "Eggs" : "Abilities"} came to the games with ${need === "eggs" ? "Gold & Silver" : "Ruby & Sapphire"}.` : `${game.name} does without them.`}</p>
    );
    if (tab === "abilities" && lacking) [onLeft, onRight] = twoPages ? [lacking, outdoors] : [null, lacking];
    else if (tab === "abilities" && pokemon.abilities) {
      const cards = pokemon.abilities.map((a, i) => (
        <article key={a.name} style={nth(i)} className={styles.ability}>
          <Item name={a.isHidden ? "ability-patch" : "ability-capsule"} />
          <h3>{formatTerm(a.name)}</h3>
          {a.isHidden && <span>Hidden ability</span>}
          {champ?.abilities[a.name]?.changed && <span>Different in Champions</span>}
          {a.effect && <p>{a.effect}</p>}
        </article>
      ));
      const hidden = pokemon.abilities.findIndex((a) => a.isHidden);
      const at = hidden > 0 ? hidden : 1;
      [onLeft, onRight] = cards.length === 1 && twoPages ? [cards, outdoors] : twoPages ? [cards.slice(0, at), <Fragment key="rest">{cards.slice(at)}</Fragment>] : [null, cards];
    }
    if (tab === "eggGroups") {
      onRight = lacking ? twoPages ? <>{leftHost && createPortal(<div className={styles.eggless}>{placePicture(styles.placeSharp)}{lacking}</div>, leftHost)}{outdoors}</> : lacking : (
        <EggPage
          game={game?.code} id={pokemon.id} name={formatName(base.name)} family={loadedFile?.base.evolutionSteps?.map((s) => s.id) ?? []} onGoTo={swapTo}
          ground={placePicture(styles.placeSharp)} outdoors={outdoors} leftPage={twoPages ? leftHost : null}
        />
      );
    }
    if (tab === "moves") {
      [onLeft, onRight] = movePages({
        level: learned(pokemon.levelUpMoves ?? [], loadedFile, game?.code), facts: game && itsGames[game.code], book: moveBook, game,
        types: pokemon.types, name: title, nameOf, twoPages, pick: movePick, onPick: setMovePick,
      });
    }
    if (tab === "battle") {
      const known = champ && fighter ? champMoves(fighter, champ) : learned(pokemon.levelUpMoves ?? [], loadedFile, game?.code), gen = game?.gen ?? 9;
      const guard = <BattleGuard types={pokemon.types} abilities={pokemon.abilities?.map((a) => a.name) ?? []} gen={gen} game={game?.code} />;
      const ofIts = (m: KnownMove) => fighter?.types.includes(m.info?.[0] ?? "");
      const attacks = fighter ? <BattleAttacks moves={known.filter(ofIts)} machines={known.filter((m) => !ofIts(m))} gen={gen} name={title} rest="its other moves" none={`Nothing of ${title}'s own types`} /> : <BattleAttacks moves={known} machines={taught("tm", game && itsGames[game.code], moveBook, game)} gen={gen} name={title} />;
      [onLeft, onRight] = twoPages ? [guard, attacks] : [null, <div key="battle" className={styles.oneAfter}>{guard}{attacks}</div>];
    }
    if (champ && fighter && CHAMP_TABS.has(tab)) {
      const yours = { entry: fighter, pick: champPick, onPick: setChampPick, twoPages }, name = form?.displayName ?? title;
      [onLeft, onRight] = tab === "chTraining" ? trainingPages(yours)
        : champMovePages({ ...yours, file: champ, name: title, saysOf: (move) => textIn(moveBook?.says[move], GAMES.length - 1)?.text });
      if (tab === "chSpeed") {
        const race = { ...yours, id: base.id, slug: slug ?? "", name, image: iconOf(base.id, form), runners };
        onLeft = twoPages && <SpeedPage part="left" {...race} />;
        onRight = <SpeedPage part={twoPages ? "right" : undefined} {...race} onOpen={(id, form) => (id === base.id ? goToForm(form) : swapTo(id, form))} />;
      }
    }
    const gone = loadedFile.go?.entries[slug ?? ""];
    if (gone && loadedFile.go && GO_TABS.has(tab)) {
      const { moves } = loadedFile.go, yours = { entry: gone, pick, onPick: setPick };
      const parts: Partial<Record<TabKey, [ReactNode, ReactNode]>> = {
        goCp: [<GoCatch key="catch" {...yours} image={homePicture} ground={placePicture(styles.placeSharp)} fills={twoPages} />, <GoPower key="power" {...yours} />],
        goAttacks: [<Fragment key="fast"><GoModes pick={pick} onPick={setPick} /><GoAttacks entry={gone} moves={moves} mode={pick.mode} kind="fast" /></Fragment>, <Fragment key="charged"><GoAttacks entry={gone} moves={moves} mode={pick.mode} kind="charged" /><GoCredit /></Fragment>],
        goBattles: [<GoRaids key="raids" entry={gone} moves={moves} />, <GoLeagues key="leagues" {...yours} moves={moves} />],
        goCandy: gone.evolves
          ? [<GoCandy key="evolves" part="evolves" entry={gone} nameOf={nameOf} />, <GoCandy key="costs" part="costs" entry={gone} nameOf={nameOf} />]
          : [<GoCandy key="costs" part="costs" entry={gone} nameOf={nameOf} />, twoPages ? outdoors : null],
      };
      [onLeft, onRight] = parts[tab]!;
      if (!twoPages) [onLeft, onRight] = [null, <div key={tab} className={styles.oneAfter}>{onLeft}{onRight}</div>];
      else if (tab === "goCp") [onLeft, onRight] = [null, <Fragment key="cp">{leftHost && createPortal(onLeft, leftHost)}{onRight}</Fragment>];
    }
    if (asleep && sleeper && (tab === "slStyles" || tab === "slIslands" || tab === "slHelping")) {
      const { left, right, fills } = sleepPages(tab, { entry: sleeper, file: asleep, pick: sleepPick, onPick: setSleepPick, image: homePicture, name: form?.displayName ?? title, twoPages });
      [onLeft, onRight] = !twoPages ? [null, <div key={tab} className={styles.oneAfter}>{left}{right}</div>]
        : fills ? [null, <Fragment key={tab}>{leftHost && createPortal(left, leftHost)}{right}</Fragment>] : [left, right];
    }
    if (tab === "location") {
      onRight = <LocationPage key={`${slug} ${chosen}`} regions={regions} game={gameOf(chosen)?.name} latest={latest && livesIn(lairs, latest.code)[0].region} pokemon={{ name: form?.displayName ?? title, image: homePicture }} leftPage={twoPages ? leftHost : null} />;
    }
    if (tab === "evolution") {
      onRight = (
        <EvolutionPage
          family={familyTree(steps, evolves ? relatives : [base], inGo ? loadedFile.go?.ways : asleep?.ways)} current={slug ?? String(base.id)} evolves={evolves} title={title}
          onOpen={(id, form) => (id === base.id ? goToForm(form) : swapTo(id, form))}
          ground={placePicture()} leftPage={twoPages ? leftHost : null}
        />
      );
    }
  }

  return (
    <div
      ref={deskRef}
      className={styles.desk}
      data-open={open || undefined}
      data-swapped={swap ? "" : undefined}
      onClick={() => { if (now() - menuShut.current > 400) close(); }}
      onKeyDown={onKeyDown}
      onPointerMove={lean}
      style={{ "--c": typeColor, "--deep": world.deep, "--bright": world.bright, "--bright2": second.bright, "--deep2": second.deep } as CSSProperties}
    >
      <div className={styles.world} aria-hidden><WorldAir shapes={air} colors={[...world.air, ...second.air]} picture={pokemon.artworkUrl} speed={pokemon.stats?.find((s) => s.name === "Speed")?.value} height={pokemon.heightM} page={TABS.findIndex((t) => t.key === tab)} burst={burst} at={popupCentre} /></div>
      <button onClick={close} className={styles.close} aria-label="Close"><X size={20} /></button>
      <FavoriteButton book={slug ?? String(base.id)} name={form?.displayName ?? title} />
      <CaughtButton id={base.id} name={formatName(base.name)} dex={dexGame} />
      {nearby.map((p, i) => p && (
        <button key={i} className={styles.next} data-side={i ? "right" : "left"} onClick={() => swapTo(p.id, undefined, i ? -1 : 1)} aria-label={`${i ? "Next" : "Previous"} Pokémon: ${formatName(p.name)}, number ${numbers?.get(p.id) ?? p.id}`} title={formatName(p.name)}>
          {!i && <ChevronLeft size={18} aria-hidden />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={HOME_SPRITE(p.id)} alt="" />{numbers?.get(p.id) ?? p.id}
          {i > 0 && <ChevronRight size={18} aria-hidden />}
        </button>
      ))}
      <div
        ref={bookRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${title}${formLabel ? `, ${formLabel}` : ""}`}
        tabIndex={-1}
        className={`${styles.open} outline-none`}
        data-ready={ready || undefined}
        data-shutting={shutting || undefined}
        onClick={(e) => e.stopPropagation()}
        {...held}
      >
        {/* Right page */}
        <div className={styles.half}>
          <div className={styles.marks} role="tablist" aria-label="Pages">
            {availableTabs.map(({ key, label, item }, i) => (
              <button key={key} style={nth(i)} role="tab" aria-selected={tab === key} data-passed={i < pageNo || undefined} onClick={() => goToTab(key)}>
                <Item name={item} />{label}
              </button>
            ))}
          </div>
          <div className={styles.board} />
          <RearCover masthead="POKÉDEX" corner={`#${String(numbers?.get(base.id) ?? base.id).padStart(3, "0")}`} name={form?.displayName ?? title} text={pokemon.flavorText} picture={placePicture()} spine={<DexNumbers value={numbers}><SpineFace pokemon={base} form={form} /></DexNumbers>} />
          <div className={styles.stack} style={{ "--n": availableTabs.length - 1 - pageNo } as CSSProperties} />
          <div className={styles.page}>
          <div className={styles.sheet} ref={pageRef}>
          <span className={styles.haze}>{placePicture() ?? <PokeBall className={styles.emblem} />}</span>
          {tab === "bio" ? (
            <>{scenery(twoPages ? "right" : "whole")}{!twoPages && nameplate}{!twoPages && !inApp && pictureSwitch(true)}{entry}</>
          ) : (tab === "evolution" || tab === "location") && twoPages && onRight ? onRight : (
            <>
              {twoPages && RUNS_ON.has(tab)
                ? <div className={styles.running} data-side="right">{backdrop}{onlooker}</div>
                : <div className={styles.running}>{backdrop}{onlooker}{heading}</div>}
              <div className={styles.body} key={`${tab} ${BY_GAME.has(tab) ? game?.code : ""}`}>{!twoPages && !inApp && BY_GAME.has(tab) && gameSwitch(true)}{status}{onRight}</div>
            </>
          )}
          </div>
          </div>
        </div>

        {/* The cover: jacket outside, the left page inside */}
        <div className={`${styles.half} ${styles.lid}`} ref={lidRef} style={{ transform: "rotateY(-180deg)" }}>
          <div className={styles.jacket} ref={jacketRef} aria-hidden />
          <div className={styles.inside}><div className={styles.stack} style={{ "--n": pageNo } as CSSProperties} /><div className={styles.illus} ref={leftRef}>
            {twoPages && (tab === "bio" ? (
              <div className={styles.sheet}>{scenery("left")}{nameplate}</div>
            ) : tab === "card" ? (
              <>{placePicture(styles.placeSharp)}{bigCard(shownCard)}</>
            ) : RUNS_ON.has(tab) && (
              <div className={styles.sheet}>
                <span className={styles.haze}>{placePicture() ?? <PokeBall className={styles.emblem} />}</span>
                <div className={styles.running} data-side="left">{heading}</div>
                <div className={styles.body} key={`${tab} ${game?.code}`}>{onLeft}</div>
              </div>
            ))}
            <div ref={setLeftHost} className={styles.leftHost} />
          </div></div>
        </div>

        {twoPages && (ready || shutting) && !inApp && gameSwitch()}
        {twoPages && (ready || shutting) && !inApp && pictureSwitch()}
        {/* Its forms hang from the bottom of the book, clear of every page, and after them its family. */}
        {hanging > 1 && (
          <div className={styles.versions} role="group" aria-label="Forms and family" data-many={hanging > 6 || undefined}>
            {shownForms.map((v, i) => (
              <button key={v.slug ?? "standard"} style={nth(i)} aria-pressed={v.slug === slug} onClick={() => goToForm(v.slug)} aria-label={v.label} title={v.label}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={v.image} alt="" />
                <span>{v.label}</span>
              </button>
            ))}
            {kin.map(({ pokemon: p, form: f }, i) => {
              const called = f?.displayName ?? formatName(p.name);
              return (
                <button key={f?.slug ?? p.id} className={styles.kin} style={nth(versionList.length + i)} onClick={() => swapTo(p.id, f?.slug)} aria-label={`Open ${called}'s book`} title={called}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={iconOf(p.id, f)} alt="" />
                  <span>{called}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Its cover, when there is no book on the shelf to take it from. */}
        {!book && (
          <div className={styles.loose} ref={looseRef} data-loose aria-hidden inert>
            {coverForm ? <AltFormCard form={coverForm} base={base} /> : <PokemonCard pokemon={cover} />}
          </div>
        )}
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
        {tab === "bio" && ready && (
          <button key={slug ?? "standard"} ref={popupRef} className={styles.popup} data-changed={changed || undefined} onClick={greet} aria-label={`Hear ${title}'s cry`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span className={styles.stand}><img src={artwork} alt="" /></span>
            <span className={styles.cry}><Music size={13} />Cry</span>
          </button>
        )}
      </div>
    </div>
  );
}
