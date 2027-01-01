"use client";

import { useCallback, useDeferredValue, useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft, BookImage, Library, Package, Search, X } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { iconOf } from "@/lib/menuIcons";
import { inSetOrder, sheetsOf } from "@/lib/setBinder";
import { costs, showCard, type SetFace, type SetRow, type ShownCard, type TcgSeries } from "@/lib/tcgSets";
import { counted, shelvesOf, type SeriesShelf } from "@/lib/setShelf";
import type { World } from "@/lib/shopPlace";
import type { Binder } from "@/lib/binder";
import { flyCard } from "./flyCard";
import { useEveryCard } from "./BinderCard";
import { useBinder } from "./Owned";
import { useCopies } from "./useWallet";
import RegionWall from "./RegionWall";
import LeafBook from "./LeafBook";
import shelf from "./Shelf.module.css";
import bar from "./CardBar.module.css";
import binderStyles from "./BinderClient.module.css";
import { glideTo, tcgView } from "./shelfMoves";
import SpineShelf, { tappedSpine } from "./SpineShelf";
import TcgBook, { type Part } from "./TcgBook";
import HeldCard, { type HeldRef } from "./HeldCard";
import TcgSheet, { usePockets } from "./TcgSheet";
import { TcgCover, TcgSide, TcgSlot, type OpenSet, type SetBook } from "./TcgCover";
import { AllSets, load, Logo, Pack, Small, Worth, type PickCard } from "./TcgParts";
import TcgFilter from "./TcgFilter";
import ModeStart from "./ModeStart";
import AppBar from "./AppBar";
import DailyGift from "./DailyGift";
import WalletButton from "./WalletButton";
import PriceSettings from "./PriceSettings";
import { usePricedSets, usePrices } from "./usePrices";
import { rowsAt } from "@/lib/priceMode";
import { goOff } from "./leave";
import { EVERYTHING, lastSieve, sifted, type Sieve } from "@/lib/setSieve";
import TcgPulls from "./TcgPulls";
import BoxShelf from "./BoxShelf";
import SeriesBanner from "./SeriesBanner";
import ViewSwitch from "./ViewSwitch";
import { MusicButton } from "./Music";
import styles from "./TcgClient.module.css";

const fullDate = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
const wordsOf = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const LOOKS = { list: ["Packs", Package], covers: ["Books", BookImage], spines: ["Spines", Library] } as const;
const sideOf = (item: SetBook) => <TcgSide item={item} />;
interface Opened { item: SetBook; book?: HTMLElement; spine?: HTMLElement; swap?: number; part?: Part; shop?: true | number; gift?: { pack: number; onTorn: () => void } }

/** What is left on the shelves, the books of it, and their sets. */
function useSifted(shelves: SeriesShelf[], sieve: Sieve, mine: Binder) {
  return useMemo(() => {
    const started = new Set(Object.values(mine).map((c) => c.set)), has = new Set(shelves.flatMap((x) => x.own.flatMap((b) => (b.have ? [b.key] : [])))), shown = sifted(shelves, sieve, (set) => started.has(set.name) || has.has(set.id)), left = shown.flatMap((x) => x.own);
    return { shown, left, some: left.map((b) => b.set) };
  }, [shelves, sieve, mine]);
}
/** Every set of the printed cards and of the app, and the cards of each. */
export default function TcgClient({ world, series, sets: today, forms, day }: { world: World; series: TcgSeries[]; sets: SetFace[]; /** The numbers of those that look different, by name. */ forms: Record<string, number>; /** When the prices are from. */ day: string }) {
  const sets = usePricedSets(today);
  const [open, setOpen] = useState<Opened | null>(null), view = useSyncExternalStore(tcgView.subscribe, tcgView.get, tcgView.first);
  const [query, setQuery] = useState(""), [all, setAll] = useState<Record<string, SetRow[]> | "wait" | "failed" | null>(null);
  const held = useRef<HeldRef>(null);
  const asked = useDeferredValue(query), words = useMemo(() => wordsOf(asked).split(/\s+/).filter(Boolean), [asked]);
  const { coins } = usePrices().mode, [showPulls, setShowPulls] = useState(false), [gifts, setGifts] = useState(false);
  const mine = useBinder(), room = useRef<HTMLDivElement>(null);
  // As they stand on the shelves, each with its series.
  const plain = useMemo(() => shelvesOf(series, sets), [series, sets]);
  // In the binder, or loose in the pull box: either way one has it.
  const copies = useCopies(), owned = useMemo(() => [...new Set([...Object.keys(mine), ...Object.keys(copies)])], [mine, copies]), index = useEveryCard(sets, owned.length > 0);
  const shelves = useMemo(() => (index && index !== "failed" ? counted(plain, owned, (key) => index.get(key)) : plain), [plain, owned, index]);
  const books = useMemo(() => shelves.flatMap((x) => x.own), [shelves]);
  const sieve = useSyncExternalStore(lastSieve.subscribe, lastSieve.get, lastSieve.first), { shown, left, some } = useSifted(shelves, sieve, mine);
  // The books next to the open one are those on the shelves, if it stands there.
  const row = open && left.some((b) => b.key === open.item.key) ? left : books, at = open ? row.findIndex((b) => b.key === open.item.key) : -1;
  const sift = (next: Sieve) => {
    playBook("tick");
    goOff(room.current?.querySelector("main"), () => {
      lastSieve.set(next);
      scrollTo({ top: 0, behavior: "instant" });
      requestAnimationFrame(() => { if (!matchMedia("(prefers-reduced-motion: reduce)").matches) room.current?.querySelector("main")?.animate([{ opacity: 0, transform: "translateY(3vh)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.2, .8, .3, 1)" }); });
    });
  };
  const openSet: OpenSet = useCallback((next) => setOpen(next), []), close = useCallback(() => setOpen(null), []);
  const openRow = useCallback((id: string) => { const item = books.find((b) => b.key === id); if (item) setOpen({ item }); }, [books]);

  const openShop = useCallback((id: string, shop: true | number, swap?: number) => { const item = books.find((b) => b.key === id); if (item) setOpen({ item, shop, swap }); }, [books]);

  // Sent here to one of the sets: tcg#sv01. Or to what the toolbar opens.
  useEffect(() => {
    const soon = setTimeout(() => { const id = decodeURIComponent(location.hash.slice(1)); if (id === "gift" || id === "pulls") { history.replaceState(null, "", location.pathname + location.search); if (id === "gift") setGifts(true); else setShowPulls(true); } else if (books.some((b) => b.key === id)) { history.replaceState(null, "", location.pathname + location.search); openRow(id); } }, 60);
    return () => clearTimeout(soon);
  }, [books, openRow]);

  // The cards with a movie are picked out of all there are, by the list the movies themselves go by.
  const [moves, setMoves] = useState<{ has: (card: ShownCard) => boolean } | null>(null), [many, setMany] = useState<number>();
  const fetchAll = useEffectEvent(() => { if (!all || all === "failed") { setAll("wait"); load<Record<string, SetRow[]>>("all").then(setAll, () => setAll("failed")); } });
  useEffect(() => {
    if (!sieve.movies) return;
    let off = false;
    void import("./movies").then((m) => { if (!off) setMoves({ has: m.hasMovie }); }, () => {});
    const soon = setTimeout(fetchAll);
    return () => { off = true; clearTimeout(soon); };
  }, [sieve.movies]);
  const picking = words.length > 0 || sieve.movies;
  // The series in sight: its region is what hangs behind the shelves.
  const [now, setNow] = useState(series[0]?.id), inSight = shown.some((x) => x.s.id === now) ? now : shown[0]?.s.id, around = shelves.find((x) => x.s.id === inSight);
  const search = (text: string) => {
    setQuery(text);
    if (text && (!all || all === "failed")) { setAll("wait"); load<Record<string, SetRow[]>>("all").then(setAll, () => setAll("failed")); }
  };
  const take = (cards: ShownCard[], at: number, from: HTMLElement) => {
    const dialog = () => document.querySelector<HTMLElement>("dialog[open] [data-big]")?.closest("dialog");
    flyCard({ from, host: () => dialog() ?? document.body, big: () => dialog()?.querySelector<HTMLElement>("[data-big] > div > div"), change: () => held.current?.show(cards, at) });
  };
  return (
    <AllSets value={sets}>
    <div ref={room} className={`${shelf.room} ${styles.room}`} style={{ "--wall": around?.color ?? "#2b3f7a" } as CSSProperties}>
      <RegionWall region={around?.s.land ?? "Kanto"} />
      <header className={`${shelf.bar} ${bar.bar}`}>
        <div data-lines className={`${shelf.row} ${styles.row}`}><div>
          <Link href="/" className={shelf.back} title="Back to menu" aria-label="Back to menu"><ArrowLeft size={22} aria-hidden /></Link>
          <h1>TCG Dex</h1>
          <AppBar at="cards" onGift={() => setGifts(true)} onPulls={() => setShowPulls(true)} />
          <WalletButton />
          <PriceSettings room={room} />
          <MusicButton />
        </div><div>
          <div className={shelf.search}>
            <Search size={20} aria-hidden />
            <input type="text" value={query} onChange={(e) => search(e.target.value)} placeholder="Card, number or set" aria-label="Search every card and set" />
            {query && <button onClick={() => setQuery("")} aria-label="Clear search"><X size={20} aria-hidden /></button>}
          </div>
          <ViewSwitch room={room} store={tcgView} looks={LOOKS} />
          <TcgFilter sieve={sieve} found={some.length} cards={many} onSieve={sift} />
        </div></div>
        {!picking && shown.length > 0 && <Rail shelves={shown} now={inSight ?? ""} onNow={setNow} />}
      </header>
      {picking ? <Found onAll={some.length < sets.length || sieve.movies ? () => sift(EVERYTHING) : undefined} words={words} sets={some} all={sieve.movies && !moves && all !== "failed" ? "wait" : all} only={sieve.movies ? moves?.has : undefined} onCount={setMany} still={!!open} onPick={take} onRetry={() => search(query)} onOpen={openRow} />
        : (
            <main className={styles.shelves} data-all data-view={view}>
              {!shown.length && <p className={styles.note}>No set is like that. <button onClick={() => sift(EVERYTHING)}>Reset the filter</button></p>}
              {shown.map(({ s, color, own }, i) => (
                <section key={s.id} data-series={s.id} aria-label={s.name} style={{ "--c": color } as CSSProperties}>
                  <SeriesBanner name={s.name} color={color} land={s.land ?? "Kanto"} books={own} first={!i} onPick={take} onOpen={openRow} />
                  {s.id === "tk" && <BoxShelf sets={left.length === books.length ? sets : some} onOpen={openShop} />}
                  {view === "spines" ? <SpineShelf shelves={[own]} face={sideOf} cover={(item) => <TcgCover item={item} onOpen={(next) => openSet({ ...next, spine: tappedSpine() })} />} opened={!!open} />
                    : view === "covers" ? <div className={shelf.shelf}>{own.map((item, n) => <div key={item.key} className={shelf.place} data-shelf={item.key}><TcgSlot item={item} eager={!i && n < 28} onOpen={openSet} /></div>)}</div>
                      : <ul className={styles.sets}>{own.map(({ set }) => <li key={set.id}><SetLine set={set} onPick={take} onOpen={openRow} /></li>)}</ul>}
                </section>
              ))}
              <p className={styles.thanks}>Market prices are TCGplayer’s of {fullDate(day)}, for a plain copy in English, by way of <a href="https://tcgcsv.com">TCGCSV</a>. Prices from back then are out of <a href="https://www.pojo.com">Pojo’s</a> and TCGplayer’s old price guides, kept by the <a href="https://web.archive.org">Internet Archive</a>. A * is an estimate: nobody sells cards or packs of the Pocket app. The sounds of the cards are recordings by <a href="https://kenney.nl/assets/casino-audio">Kenney</a>. Sets and cards from <a href="https://tcgdex.dev">TCGdex</a>, <a href="https://pokemontcg.io">pokemontcg.io</a>, <a href="https://github.com/flibustier/pokemon-tcg-pocket-database">Pokémon TCG Pocket database</a>, <a href="https://github.com/Vociferix/ptcgp-images">ptcgp-images</a> (shown through <a href="https://wsrv.nl">wsrv.nl</a>) and <a href="https://limitlesstcg.com">Limitless</a>.</p>
            </main>
          )}
      {open && (
        <TcgBook
          key={`${open.item.key} ${open.part?.show ?? ""} ${open.shop ?? ""}`} part={open.part} again={!!open.part} item={books.find((b) => b.key === open.item.key) ?? open.item} book={open.book} spine={open.spine} swap={open.swap} forms={forms} world={world} mine={mine} onPick={take} onClose={close}
          nearby={[row[at - 1], row[at + 1]]} shop={open.shop} gift={open.gift} onShop={(id, swap) => openShop(id, true, swap)} onGoTo={(item, swap, part) => setOpen({ item, swap, part })}
        />
      )}
      <ModeStart />
      {gifts && coins && <DailyGift sets={sets} onClose={() => setGifts(false)} onOpen={(set, pack, onTorn) => { const item = books.find((b) => b.key === set.id || b.set.id === set.id); if (item) setOpen({ item, shop: true, gift: { pack, onTorn } }); }} />}
      {showPulls && <TcgPulls onClose={() => setShowPulls(false)} />}
      <HeldCard ref={held} day={day} forms={forms} />
    </div>
    </AllSets>
  );
}

/** The series, to jump to. The one in sight is marked. */
function Rail({ shelves, now, onNow: setNow }: { shelves: SeriesShelf[]; now: string; onNow: (id: string) => void }) {
  const ref = useRef<HTMLElement>(null), away = useRef(0);
  useEffect(() => {
    const look = () => {
      if (Date.now() < away.current) return;
      const at = [...document.querySelectorAll<HTMLElement>("[data-series]")].findLast((s) => s.getBoundingClientRect().top < 260);
      if (at) setNow(at.dataset.series!);
    };
    addEventListener("scroll", look, { passive: true });
    look();
    return () => removeEventListener("scroll", look);
  }, [setNow]);
  useEffect(() => {
    const rail = ref.current!, tab = rail.querySelector<HTMLElement>("[aria-current]");
    if (tab) rail.scrollTo({ left: tab.offsetLeft - rail.offsetLeft - (rail.clientWidth - tab.clientWidth) / 2, behavior: "smooth" });
  }, [now]);
  return (
    <nav ref={ref} className={`${shelf.rail} ${styles.rail}`} aria-label="Series">
      {shelves.map(({ s, color, own }) => (
        <button key={s.id} aria-current={s.id === now || undefined} style={{ "--r": color } as CSSProperties} onClick={() => {
          const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
          away.current = Date.now() + (calm ? 0 : 900);
          setNow(s.id);
          const target = document.querySelector(`[data-series="${s.id}"]`);
          if (target) glideTo(target);
        }}>{s.face /* eslint-disable-next-line @next/next/no-img-element */ ? <img src={iconOf(s.face)} alt="" draggable={false} /> : <i aria-hidden><Small card={showCard(own[0].set, own[0].set.best[0])} eager /></i>}{s.name.replace("Pokémon TCG ", "")}</button>
      ))}
    </nav>
  );
}

/** Deals a row's cards out of its pack, once, as soon as some of it is in sight. */
let dealer: IntersectionObserver | undefined;
function deal(row: HTMLElement) {
  if (row.getBoundingClientRect().top < innerHeight) return;
  dealer ??= new IntersectionObserver((rows) => { for (const { isIntersecting, target } of rows) if (isIntersecting) { target.removeAttribute("data-shut"); dealer!.unobserve(target); } }, { threshold: 0.2 });
  row.dataset.shut = "";
  dealer.observe(row);
  return () => { dealer!.unobserve(row); delete row.dataset.shut; };
}
/** One set: its five best cards, slid out from behind its pack. */
function SetLine({ set, onPick, onOpen }: { set: SetFace; onPick: PickCard; onOpen: (id: string) => void }) {
  const best = useMemo(() => set.best.map((r) => showCard(set, r)), [set]), color = set.looks?.[0]?.color, row = useRef<HTMLElement>(null);
  useEffect(() => deal(row.current!), []);
  return (
    <article ref={row} data-shelf={set.id} className={styles.line} style={color ? { "--k": color } as CSSProperties : undefined}>
      <button className={styles.set} onClick={() => onOpen(set.id)} title={set.name} aria-label={`${set.name}, ${set.day.slice(0, 4)}`}>
        <Pack set={set} spot />
        <Logo set={set}><b>{set.name}</b></Logo>
        <small>{set.day.slice(0, 4)}</small>
      </button>
      <ol className={styles.best} aria-label={`Top cards of ${set.name}`}>
        {best.map((c, i) => (
          <li key={c.number} style={{ "--i": i } as CSSProperties}>
            <button onClick={(e) => onPick(best, i, e.currentTarget)} title={c.name} aria-label={`${c.name}, ${c.number}${c.price ? `, ${costs(c)}` : c.rare ? `, ${c.rare}` : ""}`}><Small card={c} /><Worth card={c} marks /></button>
          </li>
        ))}
      </ol>
    </article>
  );
}

function Found({ onAll, words, sets, all, only, still, onCount, onPick, onRetry, onOpen }: {
  /** Of those it finds only these: without words, all of them. */
  only?: (card: ShownCard) => boolean; onCount: (n: number | undefined) => void;
  // Something lies over it.
  still: boolean;
  /** Takes the filter off, if there is one. */
  onAll?: () => void;
  words: string[]; sets: SetFace[]; all: Record<string, SetRow[]> | "wait" | "failed" | null; onRetry: () => void; onOpen: (id: string) => void;
  onPick: PickCard;
}) {
  const key = words.join(" "), [across, setAcross] = usePockets(), size = across * across;
  const mySets = useMemo(() => (only || !words.length ? [] : sets.filter((s) => words.every((w) => wordsOf(s.name).includes(w)))), [sets, words, only]);
  const { shown } = usePrices();
  const cards = useMemo(() => {
    if (!all || typeof all === "string") return [];
    // What goes for the most first, then those of the app by how rare they are; alike, the newest set. Some of the words may be of the set, but not all of them: that would be every card of it.
    return inSetOrder([...sets].sort((a, b) => b.day.localeCompare(a.day)).flatMap((s) => {
      const name = wordsOf(s.name);
      return rowsAt(all[s.id] ?? [], s.id, shown).filter((r) => { const own = wordsOf(`${r[1]} ${r[0]}`); return words.every((w) => own.includes(w) || name.includes(w)) && (!!only || words.some((w) => own.includes(w) && /\p{L}/u.test(w))); }).map((r) => showCard(s, r)).filter((c) => !only || only(c));
    }), "worth");
  }, [all, sets, words, shown, only]);
  const counted = typeof all === "object" && all ? cards.length : undefined;
  useEffect(() => { onCount(counted); }, [counted, onCount]);
  const pages = useMemo(() => sheetsOf(cards, size), [cards, size]);
  return (
    <main className={styles.shelves}>
      {mySets.length > 0 && <section><h2>Sets<small>{mySets.length}</small></h2><ul className={styles.sets}>{mySets.map((s) => <li key={s.id}><SetLine set={s} onPick={onPick} onOpen={onOpen} /></li>)}</ul></section>}
      {all === "failed" ? <p className={styles.note}>The cards didn’t load. <button onClick={onRetry}>Try again</button></p>
        : all === "wait" || !all ? <p className={styles.note} role="status">Looking through every card…</p>
          : cards.length > 0 ? (
            <section className={styles.found}>
              <h2>{only ? "Cards with a movie" : "Cards"}<small role="status">{cards.length.toLocaleString("en-US")}</small></h2>
              <div className={styles.which} role="group" aria-label="Cards to a page">{([3, 4] as const).map((n) => <button key={n} aria-pressed={n === across} onClick={() => setAcross(n)}>{n}×{n}</button>)}</div>
              <div className={binderStyles.main}>
                <LeafBook
                  key={`${key} ${across}`} full={pages.length} still={still} className={styles.binder} label={<b>{cards.length.toLocaleString("en-US")} {cards.length === 1 ? "card" : "cards"}</b>}
                  page={(n, left, live) => <TcgSheet key={n} cards={pages[n] ?? []} across={across} number={pages[n] && n + 1} left={left} live={live} onPick={(i, from) => onPick(cards, n * size + i, from)} />}
                  near={(n) => pages[n]?.map((c, i) => <Small key={i} card={c} eager />)}
                />
              </div>
            </section>
          ) : !mySets.length && <p className={styles.note} role="status">{onAll ? <>Nothing like that with this filter. <button onClick={onAll}>Show all</button></> : "No card or set called that."}</p>}
    </main>
  );
}
