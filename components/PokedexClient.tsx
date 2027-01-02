"use client";

import { useState, useMemo, useRef, useEffect, useCallback, useDeferredValue, type CSSProperties, type SyntheticEvent, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, Heart, Search, X, SlidersHorizontal } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import type { PokemonSummary, AltForm, DisplayCategory } from "@/lib/pokeapi";
import { searchPokedex, type PokedexEntry } from "@/lib/pokedexSearch";
import { pictureChoice } from "@/lib/pictureChoice";
import { plainCardOf } from "@/lib/plainCards";
import { catchThem, caughtIn, caughtList, releaseThem, type Caught } from "@/lib/caught";
import { DEX_REGIONS, dexRegionOf, type DexRegion } from "@/lib/dexRegions";
import { GAME_DEXES, dexFamily, dexFrom, dexNumbers, dexPokemon, dexSize, type DexPart, type GameDex } from "@/lib/gameDexes";
import { homePicture, iconOf, menuIcon, movingPicture } from "@/lib/menuIcons";
import { newestModel } from "@/lib/moving";
import { spriteName } from "@/lib/sprites";
import { baseFormLabel, extractAltFormParts, formatName } from "@/lib/pokemonNames";
import { canFly } from "@/lib/fliers";
import { loadDetails } from "@/lib/pokedexDetails";
import { goOff, goodbye } from "./leave";
import { Land } from "./Land";
import { TYPE_COLOR, typeIconUrl } from "@/lib/typeColors";
import { airOf } from "@/lib/signatures";
import { cryUrl, worldOf } from "@/lib/typeWorlds";
import CardSlot from "./CardSlot";
import { Ball, CaughtRoad, MarkBar, useCaught } from "./Caught";
import { DexNumbers } from "./DexNumber";
import { useFavorites } from "./FavoriteButton";
import DexSwitch from "./DexSwitch";
import PokemonCard, { AltFormCard, formSummary, type SelectHandler } from "./PokemonCard";
import SpineFace from "./SpineFace";
import PokemonDetailModal from "./PokemonDetailModal";
import { glideTo, holdInView, shelfView } from "./shelfMoves";
import { SETTLED, slideShelf } from "./slideShelf";
import RegionWall from "./RegionWall";
import SmallShelf, { type SmallBook } from "./SmallShelf";
import SoundSwitch from "./SoundSwitch";
import { MusicSwitch } from "./Music";
import ViewSwitch from "./ViewSwitch";
import SpineShelf, { tappedSpine } from "./SpineShelf";
import ItemPic from "./ItemPic";
import styles from "./Shelf.module.css";
import bar from "./CardBar.module.css";

// Filters use displayCategory (UI grouping), not category (card-search strategy) — see
// DisplayCategory in lib/pokeapi.ts for why those two differ. Mega/Primal/Origin Forme are
// grouped under one "Mega" chip per user request. "other" never appears on a real AltForm
// (filtered out upstream), so there's no catch-all chip needed beyond these four.
const ALT_FORM_FILTERS: { category: DisplayCategory; label: string }[] = [
  { category: "regional", label: "Regional" },
  { category: "mega", label: "Mega" },
  { category: "gmax", label: "Gigantamax" },
  { category: "forme", label: "Forme" },
];

// Off until switched on: these mostly repeat the same Pokémon, and its book lists them all.
const HIDDEN_AT_FIRST: ReadonlySet<DisplayCategory> = new Set<DisplayCategory>(["forme"]);

type CardTypeFilter = "fullArt" | "oldEx" | "cropped";
const CARD_TYPE_FILTERS: { key: CardTypeFilter; label: string }[] = [
  { key: "fullArt", label: "Full Art Cards" },
  { key: "oldEx", label: "Old EX Cards" },
  { key: "cropped", label: "Cropped Cards" },
];

// Old-era "Pokémon-ex" cards (EX Ruby & Sapphire through EX Power Keepers — pokemontcg.io set
// ids "ex1".."ex16") — NOT the modern lowercase "ex" cards from the Scarlet & Violet era, which
// this filter leaves untouched.
const OLD_EX_SET_RE = /pokemontcg\.io\/ex\d+\//i;
function isOldExCard(url: string | null | undefined): boolean {
  return !!url && OLD_EX_SET_RE.test(url);
}

// Without full art a cover has the regular card, unless there is none.
// Removes a disallowed card from an alt form; whatever's left just falls through the normal
// candidate chain, landing on the Pokémon's own official artwork if nothing else survives.
function applyCardTypeFilterToAltForm(f: AltForm, hidden: Set<CardTypeFilter>): AltForm {
  if (!hidden.size) return f;
  let tcgUrl = f.tcgUrl;
  let regularCardUrl = f.regularCardUrl;
  let cardRank = f.cardRank;
  if (hidden.has("fullArt")) { tcgUrl = null; cardRank = undefined; regularCardUrl ??= plainCardOf(f.slug); }
  if (hidden.has("oldEx")) {
    if (isOldExCard(tcgUrl)) { tcgUrl = null; cardRank = undefined; }
    if (isOldExCard(regularCardUrl)) regularCardUrl = null;
  }
  if (hidden.has("cropped") && !tcgUrl && regularCardUrl) regularCardUrl = null;
  if (tcgUrl === f.tcgUrl && regularCardUrl === f.regularCardUrl) return f;
  return { ...f, tcgUrl, regularCardUrl, cardRank };
}

function applyCardTypeFilterToPokemon(p: PokemonSummary, hidden: Set<CardTypeFilter>): PokemonSummary {
  if (!hidden.size) return p;
  let bgCandidates = p.bgCandidates;
  let regularCardUrl = p.regularCardUrl;
  let cardRank = p.cardRank;
  if (hidden.has("fullArt") && bgCandidates.length) { bgCandidates = []; cardRank = undefined; regularCardUrl ??= plainCardOf(p.id) ?? undefined; }
  if (hidden.has("oldEx")) {
    const next = bgCandidates.filter((u) => !isOldExCard(u));
    if (next.length !== bgCandidates.length) { bgCandidates = next; cardRank = undefined; }
    if (isOldExCard(regularCardUrl)) regularCardUrl = undefined;
  }
  if (hidden.has("cropped") && bgCandidates.length === 0 && regularCardUrl) regularCardUrl = undefined;
  if (bgCandidates === p.bgCandidates && regularCardUrl === p.regularCardUrl) return p;
  return { ...p, bgCandidates, regularCardUrl, cardRank };
}

// When a category is hidden, its alt-form card/tab disappears from view. If the base entity has
// no full-art card of its own (no bgCandidates — every tier, IR/SIR, Pocket, Trainer IR/VGX,
// hardcode, VGX, and Tera IR/SIR, produces one when it wins), the base entity shows the hidden
// alt form's card instead of losing it entirely. But once the base already has ANY tier's
// full-art card, it's never second-guessed or swapped out — a hidden category never overrides
// an existing real card, no matter how the two would rank against each other.
function applyAltFormFilter(p: PokemonSummary, hidden: Set<DisplayCategory>): PokemonSummary {
  if (!p.altForms.length) return p;
  const visibleForms: AltForm[] = [];
  let bestHidden: AltForm | undefined;
  const baseHasCard = p.bgCandidates.length > 0;
  for (const f of p.altForms) {
    if (hidden.has(f.displayCategory)) {
      if (!baseHasCard && f.cardRank !== undefined && f.tcgUrl && (bestHidden?.cardRank === undefined || f.cardRank < bestHidden.cardRank)) {
        bestHidden = f;
      }
    } else {
      visibleForms.push(f);
    }
  }
  if (!baseHasCard && bestHidden?.tcgUrl) {
    return {
      ...p,
      altForms: visibleForms,
      bgCandidates: [bestHidden.tcgUrl],
      cardRank: bestHidden.cardRank,
    };
  }
  return visibleForms.length === p.altForms.length ? p : { ...p, altForms: visibleForms };
}

const ALL_TYPES = [
  "normal","fire","water","electric","grass","ice","fighting",
  "poison","ground","flying","psychic","bug","rock","ghost",
  "dragon","dark","steel","fairy",
] as const;

// Cards drawn before any scrolling: enough to fill a large screen.
const EAGER_CARDS = 28;

// Each entry's own card (if it matched) followed by its forms.
function cardsOf(entries: PokedexEntry[]): { key: string; pokemon: PokemonSummary; form?: AltForm }[] {
  return entries.flatMap(({ pokemon, showBase }) => [
    ...(showBase ? [{ key: `${pokemon.id}`, pokemon }] : []),
    ...pokemon.altForms.map((form) => ({ key: form.slug, pokemon, form })),
  ]);
}

interface ShelfItem { key: string; pokemon: PokemonSummary; form?: AltForm; eager: boolean }

function Books({ items, onSelect, caught }: { items: ShelfItem[]; onSelect: SelectHandler; caught: ReadonlySet<number> }) {
  return (
    <div className={styles.shelf}>
      {items.map(({ key, pokemon, form, eager }) => (
        <div key={key} className={styles.place} data-shelf={key} data-caught={caught.has(pokemon.id) || undefined}>
          <CardSlot pokemon={pokemon} form={form} eager={eager} onSelect={onSelect} />
        </div>
      ))}
    </div>
  );
}

// Which Pokédex is open, remembered for next time: "" is the National Dex, "SwSh 1" the Isle of Armor.
const DEX_KEY = "snomnom-dex";
let dexNow: string | undefined;
const dexListeners = new Set<() => void>();
const dexChoice = {
  subscribe: (listener: () => void) => { dexListeners.add(listener); return () => { dexListeners.delete(listener); }; },
  get: () => {
    if (dexNow === undefined) try { dexNow = localStorage.getItem(DEX_KEY) ?? ""; } catch { dexNow = ""; }
    return dexNow;
  },
  set: (choice: string) => {
    dexNow = choice;
    try { localStorage.setItem(DEX_KEY, choice); } catch { /* private browsing: just this once */ }
    dexListeners.forEach((l) => l());
  },
};

const smallOf = ({ pokemon, form }: ShelfItem): SmallBook => {
  const parts = form && extractAltFormParts(form.displayName, form.category);
  return { id: pokemon.id, name: parts?.baseName ?? formatName(pokemon.name), tag: parts?.formLabel ?? baseFormLabel(pokemon.name) ?? undefined, note: pokemon.genus ?? undefined, image: iconOf(pokemon.id, form), types: (form ?? pokemon).types };
};
const loadSoon = ({ pokemon }: ShelfItem) => { loadDetails(pokemon.id).catch(() => {}); };
const sideOf = ({ pokemon, form }: ShelfItem) => <SpineFace pokemon={pokemon} form={form} />;
const coverFor = ({ pokemon, form }: ShelfItem, onSelect: SelectHandler) => (form ? <AltFormCard form={form} base={pokemon} onSelect={onSelect} /> : <PokemonCard pokemon={pokemon} onSelect={onSelect} />);

// Only fetched once somebody wants to play.
const PhysicsMode = dynamic(() => import("./play/Play").then((m) => m.PhysicsMode), { ssr: false });
const AliveMode = dynamic(() => import("./play/Play").then((m) => m.AliveMode), { ssr: false });

type Which = "caught" | "missing" | null;

interface Props {
  pokemon: PokemonSummary[];
}

export default function PokedexClient({ pokemon: everyone }: Props) {
  const choice = useSyncExternalStore(dexChoice.subscribe, dexChoice.get, () => "");
  const game = useMemo(() => dexFrom(choice), [choice]);
  // Shelved region by region, under the national numbers.
  const national = !game || !!game.dex.national;
  const numbers = useMemo(() => game && !game.dex.national ? dexNumbers(game.part) : null, [game]);
  const pokemon = useMemo(() => game ? dexPokemon(everyone, game.dex, game.part) : everyone, [game, everyone]);
  // Only the favorites are on the shelf.
  const [liked, setLiked] = useState(false);
  const favorites = useFavorites();
  const changeDex = (next: string) => {
    if (next === choice) return;
    playBook("slide");
    const order = (c: string) => GAME_DEXES.findIndex((d) => d.code === c.split(" ")[0]) + (Number(c.split(" ")[1]) || 0) / 10;
    slideShelf(roomRef.current!, order(next) < order(choice), () => {
      flushSync(() => { setLiked(false); dexChoice.set(next); });
      scrollTo(0, 0);
    });
    playBook("land", SETTLED);
  };
  const [query, setQuery] = useState("");
  const [activeType, setActiveType] = useState<string | null>(null);
  const view = useSyncExternalStore(shelfView.subscribe, shelfView.get, shelfView.first);
  const pictures = useSyncExternalStore(pictureChoice.subscribe, pictureChoice.get, pictureChoice.first);
  const [familyView, setFamilyView] = useState(false);
  const [hiddenAltFormCategories, setHiddenAltFormCategories] = useState<Set<DisplayCategory>>(() => new Set(HIDDEN_AT_FIRST));
  const [selected, setSelected] = useState<Parameters<SelectHandler>[0] | null>(null);
  const [hiddenCardTypes, setHiddenCardTypes] = useState<Set<CardTypeFilter>>(new Set());
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  // Just for fun: everything on the shelves comes loose, or the Pokémon come out and walk about.
  const [loose, setLoose] = useState(false), [alive, setAlive] = useState(false);
  // A book can lead to someone who isn't in this Pokédex.
  const find = useCallback((id: number) => pokemon.find((p) => p.id === id) ?? everyone.find((p) => p.id === id), [pokemon, everyone]);
  const selectedBase = selected && find(selected.pokemon.id);
  // The game picked in a book, kept while leafing from one to the next.
  const [pickedGame, setPickedGame] = useState<string | null>(null);
  // Who is caught here. While a book is open or being marked, nobody leaves the shelf for it.
  const allCaught = useCaught(), dexCode = game?.dex.code ?? "";
  const caught = useMemo(() => caughtIn(allCaught, dexCode), [allCaught, dexCode]);
  const [which, setWhich] = useState<Which>(null);
  const [marking, setMarking] = useState(false);
  const [undo, setUndo] = useState<Caught[]>([]);
  const [sieve, setSieve] = useState({ caught, dexCode, favorites });
  if ((sieve.caught !== caught || sieve.favorites !== favorites) && (sieve.dexCode !== dexCode || (!marking && !selected))) setSieve({ caught, dexCode, favorites });
  const change = (next: Caught) => {
    if (next === allCaught) return;
    setUndo([...undo, allCaught]);
    caughtList.set(next);
  };
  const stopMarking = () => { setMarking(false); setUndo([]); };
  // A tap on a book marks it instead of opening it.
  const mark = (e: SyntheticEvent) => {
    const key = marking && (e.target as HTMLElement).closest<HTMLElement>("[data-shelf]")?.dataset.shelf;
    if (!key) return;
    e.preventDefault();
    e.stopPropagation();
    const id = (pokemon.find((p) => String(p.id) === key) ?? pokemon.find((p) => p.altForms.some((f) => f.slug === key)))?.id;
    if (!id) return;
    change((caught.has(id) ? releaseThem : catchThem)(allCaught, dexCode, [id]));
    playBook(caught.has(id) ? "lift" : "land");
  };
  const lively = (key: string) => {
    const base = pokemon.find((p) => String(p.id) === key) ?? pokemon.find((p) => p.altForms.some((f) => f.slug === key)), form = base?.altForms.find((f) => f.slug === key);
    if (!base) return undefined;
    const cry = cryUrl(form?.artworkUrl ?? base.artworkUrl, base.id);
    const types = (form ?? base).types;
    return {
      id: base.id, name: form?.displayName ?? formatName(base.name), moving: movingPicture(cry), model: newestModel(spriteName(base, form)), dots: form?.slug ?? String(base.id), picture: form?.homeSpriteUrl ?? homePicture(base.id), icon: iconOf(base.id, form), flies: canFly({ name: form?.slug ?? base.name, types }), heightM: form?.size?.[0], weightKg: form?.size?.[1], cry,
      types, shapes: airOf(base.id, base.genus ?? "", types), colors: types.flatMap((t) => [...worldOf(t).air, worldOf(t).bright]),
    };
  };
  /** The same as a tap on its book. */
  const openFromShelf = (key: string) => {
    const place = document.querySelector<HTMLElement>(`main [data-shelf="${CSS.escape(key)}"]`);
    (place?.querySelector<HTMLElement>("article") ?? place)?.click();
  };
  const closeDetails = useCallback(() => { setSelected(null); setPickedGame(null); }, []);
  const goTo = useCallback((id: number, slug?: string, swap?: number, tab?: string) => {
    const next = find(id);
    const form = next?.altForms.find((f) => f.slug === slug);
    if (next) setSelected({ pokemon: form ? formSummary(form, next) : next, form, swap, tab });
  }, [find]);
  // Sent here from a trainer's book: pokedex#59, or a form with its name behind it, and then the page to open at.
  useEffect(() => {
    const soon = setTimeout(() => {
      const [id, slug, tab] = decodeURIComponent(location.hash.slice(1)).split(" ");
      if (!Number(id)) return;
      history.replaceState(null, "", location.pathname + location.search);
      goTo(Number(id), slug, undefined, tab);
    }, 60);
    return () => clearTimeout(soon);
  }, [goTo]);
  const openBook = useCallback(({ pokemon, form }: ShelfItem) => goTo(pokemon.id, form?.slug), [goTo]);
  const deferredQuery = useDeferredValue(query);
  const [here, setHere] = useState<DexRegion>(DEX_REGIONS[0]);
  const roomRef = useRef<HTMLDivElement>(null);
  const filterMenuRef = useRef<HTMLDivElement>(null);
  // Only the kinds of form this Pokédex has.
  const formFilters = useMemo(() => ALT_FORM_FILTERS.filter(({ category }) => pokemon.some((p) => p.altForms.some((f) => f.displayCategory === category))), [pokemon]);
  const activeFilterCount = (familyView ? 1 : 0) + (activeType ? 1 : 0) + (which ? 1 : 0) + formFilters.filter(({ category: c }) => hiddenAltFormCategories.has(c) !== HIDDEN_AT_FIRST.has(c)).length + hiddenCardTypes.size;

  useEffect(() => {
    if (!filterMenuOpen) return;
    function onPointerDown(e: PointerEvent) {
      if (filterMenuRef.current && !filterMenuRef.current.contains(e.target as Node)) {
        setFilterMenuOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [filterMenuOpen]);

  const filtered = useMemo(() => {
    // Asked for by name ("heat rotom"), a forme is shown even while formes are off.
    const named = new Set([...hiddenAltFormCategories].filter((c) => !HIDDEN_AT_FIRST.has(c)));
    return searchPokedex(pokemon, deferredQuery, activeType, numbers)
      .map(({ pokemon: p, showBase }) => {
        // Card-type filtering runs on alt forms first so a disallowed card can never win the
        // category-swap comparison below, then again on the (possibly swapped) base entity.
        const withFilteredForms = !hiddenCardTypes.size ? p : { ...p, altForms: p.altForms.map((f) => applyCardTypeFilterToAltForm(f, hiddenCardTypes)) };
        if (liked) {
          // Chosen one by one, so a kind of form that is off at other times shows here too.
          const chosen = { ...withFilteredForms, altForms: withFilteredForms.altForms.filter((f) => sieve.favorites.has(f.slug)) };
          return { pokemon: applyCardTypeFilterToPokemon(chosen, hiddenCardTypes), showBase: showBase && sieve.favorites.has(String(p.id)) };
        }
        const withCategoryFilter = applyAltFormFilter(withFilteredForms, !showBase && deferredQuery.trim() ? named : hiddenAltFormCategories);
        return { pokemon: applyCardTypeFilterToPokemon(withCategoryFilter, hiddenCardTypes), showBase };
      })
      // A search that only matched forms leaves nothing to show once those forms are hidden.
      .filter((e) => e.showBase || e.pokemon.altForms.length > 0)
      .filter((e) => !which || sieve.caught.has(e.pokemon.id) === (which === "caught"));
  }, [which, sieve, liked, pokemon, numbers, deferredQuery, activeType, hiddenAltFormCategories, hiddenCardTypes]);

  // Results of a search or filter stand together; otherwise every region has its own shelves.
  const browsing = !deferredQuery.trim() && !activeType && !liked;

  // Family view: group by evolution family, families ordered by their lowest dex number, members by
  // evolution stage (baby → basic → stage 1 → stage 2). All base stages come first, then all alt forms.
  const chapters = useMemo(() => {
    let count = 0;
    const draw = (cards: ReturnType<typeof cardsOf>): ShelfItem[] => cards.map((c) => ({ ...c, eager: count++ < EAGER_CARDS }));
    const byRegion = new Map<DexRegion | null, typeof filtered>();
    for (const entry of filtered) {
      const region = browsing && national ? dexRegionOf(familyView ? entry.pokemon.familyId : entry.pokemon.id) : null;
      const group = byRegion.get(region);
      if (group) group.push(entry);
      else byRegion.set(region, [entry]);
    }
    return [...byRegion.entries()].sort(([a], [b]) => (a?.from ?? 0) - (b?.from ?? 0)).map(([region, entries]) => {
      if (!familyView) return { region, shelves: [{ key: 0, items: draw(cardsOf(entries)) }] };
      const families = new Map<number, typeof filtered>();
      for (const entry of entries) families.set(entry.pokemon.familyId, [...(families.get(entry.pokemon.familyId) ?? []), entry]);
      return {
        region,
        // In a game's own Pokédex they already come in its order.
        shelves: [...families.entries()].sort(([a], [b]) => national ? a - b : 0).map(([key, members]) => {
          const cards = cardsOf(members.sort((a, b) => a.pokemon.familyOrder - b.pokemon.familyOrder));
          return { key, items: draw([...cards.filter((c) => !c.form), ...cards.filter((c) => c.form)]) };
        }),
      };
    });
  }, [filtered, familyView, browsing, national]);

  // The wall takes the colour of the region in the middle of the screen.
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setHere(DEX_REGIONS.find((r) => r.name === (e.target as HTMLElement).dataset.region)!);
    }, { rootMargin: "-40% 0px -59% 0px" });
    roomRef.current?.querySelectorAll("[data-region]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [chapters]);

  // Keep its button in view on a narrow screen.
  const railRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const rail = railRef.current, button = rail?.querySelector<HTMLElement>("[aria-current]");
    if (rail && button) rail.scrollTo({ left: button.offsetLeft - (rail.clientWidth - button.offsetWidth) / 2, behavior: "smooth" });
  }, [here, browsing]);

  const jumpTo = useRef<string | null>(null);
  const travel = (region: DexRegion) => {
    jumpTo.current = region.name;
    if (liked) return showLiked(false);
    setQuery("");
    setActiveType(null);
    if (browsing) arrive(true);
  };
  function arrive(glide = false) {
    const name = jumpTo.current;
    if (!name) return;
    jumpTo.current = null;
    const target = roomRef.current?.querySelector(`[data-region="${name}"]`);
    if (target) (glide ? glideTo : holdInView)(target);
  }
  useEffect(() => { if (browsing) arrive(); }, [browsing, chapters]);

  // Favorites stand to the left of everything, so the shelves roll in from there.
  const showLiked = (on: boolean) => {
    if (on === liked) return;
    playBook("slide");
    slideShelf(roomRef.current!, on, () => {
      flushSync(() => { setQuery(""); setActiveType(null); setLiked(on); });
      if (on || !jumpTo.current) scrollTo(0, 0);
    });
    playBook("land", SETTLED);
  };

  const toggled = <T,>(set: Set<T>, key: T) => {
    const next = new Set(set);
    if (!next.delete(key)) next.add(key);
    return next;
  };

  const at = selected ? pokemon.findIndex((p) => p.id === selected.pokemon.id) : -1;

  // Where someone on the banner is missing, a relative stands in.
  const hostIn = (id: number) => (pokemon.some((p) => p.id === id) ? id : pokemon.find((p) => p.familyId === find(id)?.familyId)?.id);
  const have = tallyOf(pokemon, caught).caught;
  // "Mark all" goes for the region in view, or for whatever was searched for.
  const byRegion = browsing && national;
  const inReach = marking ? filtered.map((e) => e.pokemon.id).filter((id) => !byRegion || (id >= here.from && id <= here.to)) : [];
  const allMarked = inReach.every((id) => caught.has(id));
  const isCaught = (b: ShelfItem) => caught.has(b.pokemon.id);
  const onShelves = useMemo(() => ({ chapters, view, familyView }), [chapters, view, familyView]);
  // The region whose wall is behind the shelves.
  const around = browsing || !filtered.length ? here : dexRegionOf(filtered[0].pokemon.id);
  return (
    <DexNumbers value={numbers}>
    <div ref={roomRef} className={styles.room} style={{ "--wall": ((national ? null : game?.dex) ?? around).color } as CSSProperties}>
      <RegionWall region={game && !national ? game.part.map : around.name} />
      <header className={`${styles.bar} ${bar.bar}`}>
        <div data-keys className={styles.row}>
          <Link href="/" className={styles.back} title="Back to menu" aria-label="Back to menu"><ArrowLeft size={22} aria-hidden /></Link>
          <DexSwitch dex={game?.dex ?? null} total={everyone.length} onChange={changeDex} />
          <div className={styles.search}>
            <Search size={20} aria-hidden />
            <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, number, form or type" aria-label="Search Pokémon" />
            {filtered.length < pokemon.length && !(liked && !deferredQuery.trim()) && <small role="status">{filtered.length} found</small>}
            {query && <button onClick={() => setQuery("")} aria-label="Clear search"><X size={20} aria-hidden /></button>}
          </div>
          <ViewSwitch room={roomRef} />
          <button className={styles.tally} aria-pressed={marking} onClick={() => (marking ? stopMarking() : setMarking(true))} title="Mark who you've caught" aria-label={`Caught ${have} of ${pokemon.length}. Mark who you've caught`}>
            <Ball full={have > 0} /><span>{have}<small> of {pokemon.length}</small></span>
          </button>
          <div className={styles.drop} ref={filterMenuRef}>
            <button className={styles.tool} data-on={activeFilterCount > 0 || undefined} onClick={() => setFilterMenuOpen((v) => !v)} aria-expanded={filterMenuOpen} aria-label={`Options${activeFilterCount ? `, ${activeFilterCount} on` : ""}`}>
              <SlidersHorizontal size={20} aria-hidden /><span>Options{activeFilterCount > 0 && ` (${activeFilterCount})`}</span>
            </button>
            {filterMenuOpen && (
              <div ref={goodbye} className={styles.menu}>
                <section>
                  <h3><ItemPic of="play" />Play</h3>
                  <div className={styles.which} data-two>
                    <button onClick={() => { stopMarking(); setFilterMenuOpen(false); setAlive(false); setLoose(true); }}>Physics mode</button>
                    <button aria-pressed={alive} onClick={() => { stopMarking(); setAlive(!alive); setFilterMenuOpen(false); }}>Alive mode</button>
                  </div>
                </section>
                <section>
                  <h3><ItemPic of="number" />Order</h3>
                  <div className={styles.which} data-two>
                    <button aria-pressed={!familyView} onClick={() => setFamilyView(false)}>By number</button>
                    <button aria-pressed={familyView} onClick={() => setFamilyView(true)}>By family</button>
                  </div>
                </section>
                <section>
                  <h3><ItemPic of="type" />Type</h3>
                  <div className={styles.types}>
                    {ALL_TYPES.map((type) => (
                      <button key={type} aria-pressed={activeType === type} data-off={(activeType && activeType !== type) || undefined} onClick={() => setActiveType(activeType === type ? null : type)} style={{ "--t": TYPE_COLOR[type] } as CSSProperties}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={typeIconUrl(type)} alt="" />{type}
                      </button>
                    ))}
                  </div>
                </section>
                <section>
                  <h3><ItemPic of="all" />Caught</h3>
                  <div className={styles.which}>
                    {([[null, "Everyone"], ["caught", "Caught"], ["missing", "Still to catch"]] as const).map(([key, label]) => (
                      <button key={label} aria-pressed={which === key} onClick={() => setWhich(key)}>{label}</button>
                    ))}
                  </div>
                </section>
                {formFilters.length > 0 && <section className={styles.switches}>
                  <h3><ItemPic of="forms" />Show forms</h3>
                  {formFilters.map(({ category, label }) => (
                    <button key={category} role="switch" aria-checked={!hiddenAltFormCategories.has(category)} onClick={() => setHiddenAltFormCategories((prev) => toggled(prev, category))}><i />{label}</button>
                  ))}
                </section>}
                <section className={styles.switches}>
                  <h3><ItemPic of="sets" />Show cards</h3>
                  {CARD_TYPE_FILTERS.map(({ key, label }) => (
                    <button key={key} role="switch" aria-checked={!hiddenCardTypes.has(key)} onClick={() => setHiddenCardTypes((prev) => toggled(prev, key))}><i />{label}</button>
                  ))}
                </section>
                <section className={styles.switches}>
                  <h3><ItemPic of="sound" />Books</h3>
                  <button role="switch" aria-checked={pictures === "game"} onClick={() => pictureChoice.set(pictures === "game" ? "anime" : "game")}><i />Scarlet &amp; Violet photos</button>
                  <SoundSwitch />
                  <MusicSwitch />
                </section>
              </div>
            )}
          </div>
        </div>
        {game && !national && (
          <nav data-swipe className={styles.rail} aria-label={`Parts of the ${game.dex.code} Dex`}>
            <button className={styles.liked} aria-current={liked || undefined} onClick={() => goOff(document.querySelector("main"), () => showLiked(true))} style={{ "--r": LIKED } as CSSProperties}><Heart size={24} strokeWidth={3} fill="currentColor" aria-hidden />Favorites</button>
            {game.dex.parts.map((part, i) => (
              <button key={part.list} aria-current={(!liked && part === game.part) || undefined} onClick={() => (part === game.part ? showLiked(false) : changeDex(i ? `${game.dex.code} ${i}` : game.dex.code))} style={{ "--r": game.dex.color } as CSSProperties}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={menuIcon(part.hosts[0])} alt="" />{part.name}
              </button>
            ))}
          </nav>
        )}
        {national && <nav data-swipe className={styles.rail} ref={railRef} aria-label="Regions">
          <button className={styles.liked} aria-current={liked || undefined} onClick={() => goOff(document.querySelector("main"), () => showLiked(true))} style={{ "--r": LIKED } as CSSProperties}><Heart size={24} strokeWidth={3} fill="currentColor" aria-hidden />Favorites</button>
          {DEX_REGIONS.map((r) => (
            <button key={r.name} aria-current={(browsing && r === here) || undefined} onClick={() => travel(r)} style={{ "--r": r.color } as CSSProperties}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={menuIcon(r.hosts[0])} alt="" />{r.name}
            </button>
          ))}
        </nav>}
      </header>

      <main key={choice} data-marking={marking || undefined} onClickCapture={mark} onKeyDownCapture={(e) => { if (e.key === "Enter" || e.key === " ") mark(e); }}>
        {game && !national && browsing && <GameBanner dex={game.dex} part={game.part} caught={caught} members={pokemon} onOpen={(id) => goTo(id)} nameOf={(id) => formatName(find(id)?.name ?? "")} />}
        {liked && filtered.length > 0 && (
          <div className={styles.banner} style={{ "--r": LIKED } as CSSProperties}>
            <Land className={styles.land} region={dexRegionOf(filtered[0].pokemon.id).name} style={{ objectPosition: `50% ${dexRegionOf(filtered[0].pokemon.id).view}%` }} />
            <div className={styles.slab} data-long>
              <h2>Favorites</h2>
              <p>{chapters.reduce((n, c) => n + c.shelves.reduce((m, s) => m + s.items.length, 0), 0)} of your books{game ? ` in ${game.dex.games}` : ""}</p>
            </div>
            <div className={styles.hosts}>
              {chapters.flatMap((c) => c.shelves.flatMap((s) => s.items)).slice(0, 3).map((b) => (
                <button key={b.key} className={styles.host} onClick={() => openBook(b)} aria-label={`Open ${b.form?.displayName ?? formatName(b.pokemon.name)}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.form?.homeSpriteUrl ?? homePicture(b.pokemon.id)} alt="" />
                </button>
              ))}
            </div>
          </div>
        )}
        {chapters.map(({ region, shelves }) => (
          <section key={region?.name ?? "found"} className={styles.region} data-region={region?.name}>
            {region && (
              <div className={styles.banner} style={{ "--r": region.color } as CSSProperties}>
                { }
                <Land className={styles.land} region={region.name} loading={region.from === 1 ? "eager" : "lazy"} style={{ objectPosition: `50% ${region.view}%` }} />
                <div className={styles.slab}>
                  <h2>{region.name}</h2>
                  <p>{game ? `${pokemon.filter((p) => p.id >= region.from && p.id <= region.to).length} in ${game.dex.games}` : `No. ${region.from} to ${region.to}`}</p>
                  <CaughtRoad {...tallyOf(pokemon.filter((p) => p.id >= region.from && p.id <= region.to), caught)} what={region.name} />
                </div>
                <div className={styles.hosts}>
                  {region.hosts.map(hostIn).map((id) => id && (
                    <button key={id} className={styles.host} onClick={() => goTo(id)} aria-label={`Open ${formatName(pokemon.find((p) => p.id === id)?.name ?? "")}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={homePicture(id)} alt="" loading={region.from === 1 ? "eager" : "lazy"} />
                    </button>
                  ))}
                </div>
              </div>
            )}
            {view === "list" || view === "icons" ? <SmallShelf as={view} shelves={shelves} apart={familyView} face={smallOf} onOpen={openBook} marked={isCaught} onNear={loadSoon} />
              : view === "spines" ? <SpineShelf shelves={shelves.map((s) => s.items)} face={sideOf} cover={(b) => coverFor(b, (book) => setSelected({ ...book, spine: tappedSpine() }))} opened={!!selected} marked={isCaught} /> : familyView
              ? <div className={styles.families}>{shelves.map(({ key, items }) => <Books key={key} items={items} onSelect={setSelected} caught={caught} />)}</div>
              : <Books items={shelves[0].items} onSelect={setSelected} caught={caught} />}
          </section>
        ))}
        {filtered.length === 0 && (
          <div className={styles.none}>
            <p>{liked && !query.trim() && !activeType && !which ? "No favorites here yet. Open a book and tap the heart to keep it here." : which === "caught" && !have ? "Nobody is marked as caught here yet." : which === "missing" && have === pokemon.length ? "You caught everyone here!" : game ? `Nobody in the ${game.dex.code} Dex matches that.` : "No Pokémon match that search."}</p>
            {game && !which && !liked && <button onClick={() => changeDex("")}>Look in the National Dex</button>}
            <button onClick={() => { setQuery(""); setActiveType(null); setWhich(null); if (liked) showLiked(false); }}>Show them all</button>
          </div>
        )}
      </main>

      {loose && <PhysicsMode room={roomRef} shelves={onShelves} find={lively} onOpen={openFromShelf} onEnd={() => setLoose(false)} />}
      {alive && !marking && <AliveMode room={roomRef} find={lively} onOpen={openFromShelf} onEnd={() => setAlive(false)} />}
      {marking && !selected && (
        <MarkBar
          label={<>{have} of {pokemon.length} caught<small>{filtered.length ? "Tap a book to mark it" : "No books here to mark"}</small></>}
          all={inReach.length ? `${allMarked ? "Unmark" : "Mark"} ${byRegion ? `all ${here.name}` : `${inReach.length === pokemon.length ? "all" : "these"} ${inReach.length}`}` : null}
          undo={undo.length > 0}
          onAll={() => { change((allMarked ? releaseThem : catchThem)(allCaught, dexCode, inReach)); playBook("land"); }}
          onUndo={() => { caughtList.set(undo[undo.length - 1]); setUndo(undo.slice(0, -1)); playBook("lift"); }}
          onDone={stopMarking}
        />
      )}

      {selected && (
        <PokemonDetailModal
          opened={selected.pokemon}
          base={selectedBase ?? selected.pokemon}
          // By the Pokémon itself: a form's own card doesn't know its family.
          relatives={(game ? dexFamily(everyone, game.dex) : everyone).filter((p) => p.familyId === selectedBase?.familyId)}
          openedForm={selected.form?.slug}
          book={selected.book}
          spine={selected.spine}
          swap={selected.swap}
          openedTab={selected.tab}
          nearby={[-1, 1].map((step) => at < 0 ? undefined : pokemon[at + step])}
          dexGame={game?.dex.code}
          dexRegion={game?.part.map}
          pickedGame={pickedGame}
          onPickGame={setPickedGame}
          onGoTo={goTo}
          key={selected.form?.slug ?? selected.pokemon.id}
          onClose={closeDetails}
        />
      )}
    </div>
    </DexNumbers>
  );
}

const LIKED = "#c2255c";
const tallyOf = (some: PokemonSummary[], caught: ReadonlySet<number>) => ({ caught: some.filter((p) => caught.has(p.id)).length, of: some.length });

function GameBanner({ dex, part, caught, members, onOpen, nameOf }: { dex: GameDex; part: DexPart; caught: ReadonlySet<number>; members: PokemonSummary[]; onOpen: (id: number) => void; nameOf: (id: number) => string }) {
  return (
    <div className={styles.banner} style={{ "--r": dex.color, "--r2": dex.second } as CSSProperties}>
      { }
      <Land className={styles.land} region={part.map} style={{ objectPosition: `50% ${part.view}%` }} />
      <div className={styles.stripe} />
      <div className={styles.slab} data-long={part.name.length > 8 || undefined}>
        <h2>{part.name}</h2>
        <p>{dex.games}<br />{dexSize(part)} Pokémon</p>
        <CaughtRoad {...tallyOf(members, caught)} what={part.name} />
      </div>
      <div className={styles.hosts}>
        {part.hosts.map((id) => (
          <button key={id} className={styles.host} onClick={() => onOpen(id)} aria-label={`Open ${nameOf(id)}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={homePicture(id)} alt="" />
          </button>
        ))}
      </div>
    </div>
  );
}
