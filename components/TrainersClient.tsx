"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft, Search, SlidersHorizontal, X } from "lucide-react";
import { gameOf } from "@/lib/games";
import { goodbye } from "./leave";
import { Land } from "./Land";
import { pictureUrl } from "@/lib/trainerBooks";
import type { JobKind } from "@/lib/trainerJobs";
import { KINDS, shelfOf, TRAINER_SHELVES, type ShelfTrainer, type TrainerShelf } from "@/lib/trainerShelf";
import GameSwitch from "./GameSwitch";
import PokeBall from "./PokeBall";
import RegionWall from "./RegionWall";
import SmallShelf, { type SmallBook } from "./SmallShelf";
import SoundSwitch from "./SoundSwitch";
import { MusicSwitch } from "./Music";
import ViewSwitch from "./ViewSwitch";
import SpineShelf, { tappedSpine } from "./SpineShelf";
import TrainerBook from "./TrainerBook";
import { faceOf, TrainerCover, TrainerSide, TrainerSlot, type OpenTrainer } from "./TrainerCover";
import { glideTo, holdInView, shelfView } from "./shelfMoves";
import ItemPic from "./ItemPic";
import shelf from "./Shelf.module.css";
import bar from "./CardBar.module.css";
import styles from "./TrainersClient.module.css";

const EAGER = 28;
interface Item { key: string; trainer: ShelfTrainer; eager: boolean }
const smallOf = ({ trainer: t }: Item): SmallBook => {
  const gen = gameOf(t.games[0])?.gen;
  return { name: t.name, note: t.title, tag: gen ? `Gen ${gen}` : undefined, image: faceOf(t), person: true, types: t.type ? [t.type.toLowerCase()] : [] };
};
const sideOf = ({ trainer }: Item) => <TrainerSide trainer={trainer} />;
interface Opened { trainer: ShelfTrainer; book?: HTMLElement; spine?: HTMLElement; swap?: number; tab?: string }
// "Pokémon", "pokemon": the same to someone looking for them.
const bare = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ.'’]/g, "");

export default function TrainersClient({ trainers }: { trainers: ShelfTrainer[] }) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<JobKind | null>(null);
  const [game, setGame] = useState<string | null>(null);
  const [selected, setSelected] = useState<Opened | null>(null);
  // The game picked in a book, kept while leafing from one to the next.
  const [pickedGame, setPickedGame] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [here, setHere] = useState<TrainerShelf>(TRAINER_SHELVES[0]);
  const view = useSyncExternalStore(shelfView.subscribe, shelfView.get, shelfView.first);
  const roomRef = useRef<HTMLDivElement>(null), menuRef = useRef<HTMLDivElement>(null), railRef = useRef<HTMLElement>(null);
  const wanted = useDeferredValue(bare(query.trim()));

  const open: OpenTrainer = useCallback((next) => setSelected(next), []);
  const closeBook = useCallback(() => { setSelected(null); setPickedGame(null); }, []);
  const openBook = useCallback(({ trainer }: Item) => setSelected({ trainer }), []);
  const find = useCallback((name: string) => trainers.find((t) => t.name === name), [trainers]);
  const goTo = useCallback((name: string, swap: number, tab: string) => { const trainer = find(name); if (trainer) setSelected({ trainer, swap, tab }); }, [find]);

  // Sent here from a Pokémon's book: trainers#Brock, with the page to open at behind a |.
  useEffect(() => {
    const arrive = () => { const [name, tab] = decodeURIComponent(location.hash.slice(1)).split("|"), trainer = find(name); if (trainer) { history.replaceState(null, "", location.pathname + location.search); setSelected({ trainer, tab }); } };
    const soon = setTimeout(arrive, 60);
    return () => clearTimeout(soon);
  }, [find]);

  useEffect(() => {
    if (!menuOpen) return;
    const away = (e: PointerEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [menuOpen]);

  const found = useMemo(() => trainers.filter((t) => (!kind || t.kinds.includes(kind)) && (!game || t.games.includes(game)) && (!wanted || bare(`${t.name} ${t.title} ${t.type ?? ""}`).includes(wanted))), [trainers, kind, game, wanted]);
  // A search stands together; otherwise everyone is with their region.
  const browsing = !wanted;
  const shelves = useMemo(() => {
    let count = 0;
    const draw = (list: ShelfTrainer[]): Item[] => list.map((trainer) => ({ key: trainer.slug, trainer, eager: count++ < EAGER }));
    if (!browsing) return [{ shelf: null, items: draw(found) }];
    return TRAINER_SHELVES.map((s) => ({ shelf: s, items: draw(found.filter((t) => shelfOf(t.region) === s)) })).filter((s) => s.items.length);
  }, [found, browsing]);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setHere(shelfOf((e.target as HTMLElement).dataset.region!));
    }, { rootMargin: "-40% 0px -59% 0px" });
    roomRef.current?.querySelectorAll("[data-region]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [shelves]);
  useEffect(() => {
    const rail = railRef.current, button = rail?.querySelector<HTMLElement>("[aria-current]");
    if (rail && button) rail.scrollTo({ left: button.offsetLeft - (rail.clientWidth - button.offsetWidth) / 2, behavior: "smooth" });
  }, [here, browsing]);

  const jumpTo = useRef<string | null>(null);
  const shelfAt = (name: string | null) => name && roomRef.current?.querySelector(`[data-region="${name}"]`);
  const travel = (name: string) => {
    const target = browsing && shelfAt(name);
    if (target) return glideTo(target);
    // Not on the shelves as they are now: everyone comes back first.
    jumpTo.current = name;
    setQuery(""); setKind(null); setGame(null);
  };
  useEffect(() => {
    const target = browsing && shelfAt(jumpTo.current);
    if (!target) return;
    jumpTo.current = null;
    holdInView(target);
  }, [browsing, shelves]);

  const at = selected ? found.findIndex((t) => t.slug === selected.trainer.slug) : -1;
  const around = browsing || !found.length ? here : shelfOf(found[0].region);
  const filters = (kind ? 1 : 0) + (game ? 1 : 0);
  const games = useMemo(() => new Set(trainers.flatMap((t) => t.games)), [trainers]);

  return (
    <div ref={roomRef} className={shelf.room} style={{ "--wall": around.color, "--deep": around.color, "--bright": "#fff", "--font-book": "var(--font-game)" } as CSSProperties}>
      <RegionWall region={around.map} />
      <header className={`${shelf.bar} ${bar.bar}`}>
        <div data-keys className={shelf.row}>
          <Link href="/" className={shelf.back} title="Back to menu" aria-label="Back to menu"><ArrowLeft size={22} aria-hidden /></Link>
          <h1>Trainers</h1>
          <div className={shelf.search}>
            <Search size={20} aria-hidden />
            <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, job or type" aria-label="Search trainers" />
            {found.length < trainers.length && <small role="status">{found.length} found</small>}
            {query && <button onClick={() => setQuery("")} aria-label="Clear search"><X size={20} aria-hidden /></button>}
          </div>
          <ViewSwitch room={roomRef} />
          <div className={shelf.drop} ref={menuRef}>
            <button className={shelf.tool} data-on={filters > 0 || undefined} onClick={() => setMenuOpen((v) => !v)} aria-expanded={menuOpen} aria-label={`Options${filters ? `, ${filters} on` : ""}`}>
              <SlidersHorizontal size={20} aria-hidden /><span>Options{filters > 0 && ` (${filters})`}</span>
            </button>
            {menuOpen && (
              <div ref={goodbye} className={shelf.menu}>
                <section>
                  <h3><ItemPic of="people" />What they do</h3>
                  <div className={`${shelf.types} ${styles.kinds}`}>
                    {KINDS.map((k) => (
                      <button key={k.kind} aria-pressed={kind === k.kind} data-off={(kind && kind !== k.kind) || undefined} onClick={() => setKind(kind === k.kind ? null : k.kind)} style={{ "--t": k.color } as CSSProperties}>{k.label}</button>
                    ))}
                  </div>
                </section>
                <section className={styles.game}>
                  <h3><ItemPic of="place" />Seen in</h3>
                  <GameSwitch game={game ?? undefined} available={games} reset="Every game" inPage onPick={setGame} onClosed={() => {}} />
                </section>
                <section className={shelf.switches}>
                  <h3><ItemPic of="sound" />Books</h3>
                  <SoundSwitch />
                  <MusicSwitch />
                </section>
                {filters > 0 && <button className={styles.clear} onClick={() => { setKind(null); setGame(null); }}>Show everyone</button>}
              </div>
            )}
          </div>
        </div>
        <nav data-swipe className={shelf.rail} ref={railRef} aria-label="Regions">
          {TRAINER_SHELVES.map((s) => {
            const face = s.hosts.map(find).find((t) => t?.art);
            return (
              <button key={s.name} aria-current={(browsing && s === here) || undefined} onClick={() => travel(s.name)} style={{ "--r": s.color } as CSSProperties}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {face ? <img src={faceOf(face)} alt="" className={styles.face} referrerPolicy="no-referrer" /> : <PokeBall className={styles.ball} />}{s.name === "Universal" ? "Classes" : s.title}
              </button>
            );
          })}
        </nav>
      </header>

      <main>
        {shelves.map(({ shelf: s, items }, i) => (
          <section key={s?.name ?? "found"} className={shelf.region} data-region={s?.name}>
            {s && (
              <div className={shelf.banner} style={{ "--r": s.color } as CSSProperties}>
                { }
                <Land className={shelf.land} region={s.map} loading={i ? "lazy" : "eager"} style={{ objectPosition: `50% ${s.view}%` }} />
                <div className={shelf.slab} data-long={s.title.length > 8 || undefined}>
                  <h2>{s.title}</h2>
                  <p>{items.length} {kind ? KINDS.find((k) => k.kind === kind)!.label.toLowerCase() : s.name === "Universal" ? "kinds of trainer" : "people"}{game && <><br />in {gameOf(game)!.name}</>}</p>
                </div>
                <div className={`${shelf.hosts} ${styles.hosts}`}>
                  {s.hosts.map(find).map((t) => t?.art && (
                    <button key={t.slug} className={shelf.host} onClick={() => open({ trainer: t })} aria-label={`Open ${t.name}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={pictureUrl(t.art, 400)} alt="" loading={i ? "lazy" : "eager"} referrerPolicy="no-referrer" style={{ aspectRatio: t.art[1] / t.art[2] }} />
                    </button>
                  ))}
                </div>
              </div>
            )}
            {view === "list" || view === "icons" ? <SmallShelf as={view} shelves={[{ key: 0, items }]} face={smallOf} onOpen={openBook} />
              : view === "spines"
              ? <SpineShelf shelves={[items]} face={sideOf} cover={({ trainer }) => <TrainerCover trainer={trainer} onOpen={(next) => open({ ...next, spine: tappedSpine() })} />} opened={!!selected} />
              : <div className={shelf.shelf}>{items.map(({ key, trainer, eager }) => <div key={key} className={shelf.place} data-shelf={key}><TrainerSlot trainer={trainer} eager={eager} onOpen={open} /></div>)}</div>}
          </section>
        ))}
        {!found.length && (
          <div className={shelf.none}>
            <p>No trainers match that.</p>
            <button onClick={() => { setQuery(""); setKind(null); setGame(null); }}>Show them all</button>
          </div>
        )}
      </main>

      {selected && (
        <TrainerBook
          key={selected.trainer.slug}
          trainer={selected.trainer} book={selected.book} spine={selected.spine} swap={selected.swap}
          nearby={[-1, 1].map((step) => (at < 0 ? undefined : found[at + step]))}
          find={find} pickedGame={pickedGame ?? game} onPickGame={setPickedGame} onGoTo={goTo} openedTab={selected.tab} onClose={closeBook}
        />
      )}
    </div>
  );
}
