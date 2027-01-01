"use client";

// Every pack that was opened here: one thing at a time, each in a scene of the anime of its own.
import { useContext, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { X } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { tierOf } from "@/lib/openPack";
import { packPicture } from "@/lib/packLook";
import { ballOf, type Ball } from "@/lib/packVerdict";
import { luckOf, luckWord, NO_PULLS, pulls, type Pulls } from "@/lib/pulls";
import { marksNamed } from "@/lib/rareMarks";
import { money, RATE, usd, rarePlace } from "@/lib/tcgSets";
import { photosOf } from "@/lib/sceneArt";
import { BACK, flyCard } from "./flyCard";
import { leave } from "./leave";
import RareMarks from "./RareMarks";
import { AllSets, onePack, Pack } from "./TcgParts";
import Tilt from "./Tilt";
import game from "./GameSheet.module.css";
import styles from "./TcgPulls.module.css";

/** A key with words on it, as in the game whose shop it was opened from. */
const WORDS = `${game.key} ${game.words}`;
export const usePulls = () => useSyncExternalStore(pulls.subscribe, pulls.get, pulls.none);
const num = (n: number) => n.toLocaleString("en-US"), dayOf = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
const packs = (n: number) => `${num(n)} ${n === 1 ? "pack" : "packs"}`, odds = (chance: number) => `1 in ${num(Math.max(1, Math.round(1 / chance)))} packs`;
// eslint-disable-next-line @next/next/no-img-element
const Face = ({ card, big }: { card: { url: string; thumb: string; name: string }; big?: boolean }) => <img src={(big ? card.url : card.thumb) || card.url || BACK} alt={card.name} data-card={card.url} draggable={false} />;

/** Runs up to its number as it comes in. */
function Sum({ to, as = num }: { to: number; as?: (n: number) => string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = as(to); return; }
    let frame = 0, began = 0;
    const run = (now: number) => { began ||= now; const t = Math.min(1, (now - began) / 800); el.textContent = as(t < 1 ? Math.round(to * (1 - (1 - t) ** 3)) : to); if (t < 1) frame = requestAnimationFrame(run); };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [to, as]);
  return <b ref={ref}>{as(to)}</b>;
}
const Stat = ({ sum, children }: { sum: ReactNode; children: ReactNode }) => <li>{sum}<span>{children}</span></li>;
const Fan = ({ cards }: { cards: { url: string; thumb: string; name: string }[] }) => <ol className={styles.fan} style={{ "--n": cards.length } as CSSProperties}>{cards.map((c, i) => <li key={i} title={c.name} style={{ "--i": i } as CSSProperties}><Face card={c} /></li>)}</ol>;

/** The luckier, the better the balls, and the one in the scene: from Togekiss, who brings luck, down to Jigglypuff, who sang. */
const LUCKS: [from: number, ball: Ball, who: number][] = [[97, "master", 468], [80, "ultra", 113], [60, "great", 175], [41, "poke", 143], [4, "poke", 359], [0, "poke", 39]];
const luckAt = (luck: number | undefined) => LUCKS.find(([from]) => (luck ?? 60) >= from)!;
function Luck({ book }: { book: Pulls }) {
  const luck = luckOf(book), ball = luck === undefined ? "poke" : luckAt(luck)[1], full = luck === undefined ? 0 : Math.round(luck / 10), top = Object.entries(book.rares).reduce((n, [name, many]) => n + (tierOf(name) > 2 ? many : 0), 0);
  return <>
    <h3>{luck === undefined ? "Too early to tell" : luckWord(luck)}</h3>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <p className={styles.balls} aria-hidden>{Array.from({ length: 10 }, (_, i) => <img key={i} src={ballOf(ball).src} alt="" referrerPolicy="no-referrer" data-on={i < full || undefined} style={{ "--i": i } as CSSProperties} />)}</p>
    <p className={styles.lead}>{luck === undefined ? "A few more packs, and your luck shows here." : <>Luckier than {luck} of 100 people</>}</p>
    <ul className={styles.stats}>
      <Stat sum={<Sum to={book.hits} />}>special cards, and the odds give {book.hoped < 10 ? book.hoped.toFixed(1) : num(Math.round(book.hoped))}</Stat>
      {book.hits > 0 && <Stat sum={<b>1 in {Math.max(1, Math.round(book.packs / book.hits))}</b>}>packs had one</Stat>}
      {top > 0 && <Stat sum={<Sum to={top} />}>of the very rarest</Stat>}
      <Stat sum={<Sum to={book.driest} />}>packs, your longest wait</Stat>
      <Stat sum={<Sum to={book.dry} />}>packs since the last one</Stat>
    </ul>
  </>;
}
function Money({ book }: { book: Pulls }) {
  const won = book.worth - book.cost, { top } = book;
  return <>
    <h3>{book.cost > 0 ? `${usd(Math.abs(won))} ${won >= 0 ? "up" : "down"}` : "Your best pack"}</h3>
    {book.cost > 0 && <ul className={styles.stats}>
      <Stat sum={<Sum to={book.cost} as={usd} />}>of packs opened</Stat>
      <Stat sum={<Sum to={book.worth} as={usd} />}>of cards pulled</Stat>
      <Stat sum={<b>{usd(book.worth / book.cost)}</b>}>back for every {money.told === "real" ? `₽${RATE}` : "$1"}</Stat>
      {top && <Stat sum={<Sum to={top.worth} as={usd} />}>in your best pack</Stat>}
    </ul>}
    {top && <><Fan cards={top.cards} /><p className={styles.lead}>{top.set}, {dayOf(top.day)}</p></>}
  </>;
}
const FEW = 6;
function Cards({ book }: { book: Pulls }) {
  const [all, setAll] = useState(false), kinds = Object.keys(book.seen).length, { often } = book;
  const rares = Object.entries(book.rares).sort((a, b) => tierOf(b[0]) - tierOf(a[0]) || rarePlace(a[0]) - rarePlace(b[0]) || a[1] - b[1]);
  return <>
    <h3>{num(kinds)} different cards</h3>
    <ul className={styles.stats}>
      <Stat sum={<Sum to={book.cards} />}>cards pulled</Stat>
      <Stat sum={<Sum to={book.cards - kinds} />}>doubles</Stat>
      {often && <li className={styles.often}><i><Face card={often} /></i><b>{num(often.times)} times</b><span>{often.name}</span></li>}
    </ul>
    <ul className={styles.rares}>{(all ? rares : rares.slice(0, FEW)).map(([name, n]) => <li key={name}><RareMarks marks={marksNamed(name)} /><span>{name}</span><b>{num(n)}</b></li>)}</ul>
    {rares.length > FEW && <button className={`${styles.more} ${WORDS}`} onClick={() => { playBook("tick"); setAll(!all); }}>{all ? "Only the rarest" : `All ${rares.length} rarities`}</button>}
  </>;
}
function Packs({ book }: { book: Pulls }) {
  const [sure, setSure] = useState(false), sets = useContext(AllSets), mine = Object.entries(book.sets).sort((a, b) => b[1].packs - a[1].packs), days = Object.entries(book.days), busiest = days.toSorted((a, b) => b[1] - a[1])[0];
  return <>
    <h3>{packs(book.packs)} opened</h3>
    <ul className={styles.stats}>
      <Stat sum={<Sum to={mine.length} />}>{mine.length === 1 ? "set" : "sets"}</Stat>
      <Stat sum={<Sum to={days.length} />}>{days.length === 1 ? "day" : "days"} of opening</Stat>
      <Stat sum={<Sum to={Math.round(book.packs / Math.max(1, days.length))} />}>packs on a usual day</Stat>
      {busiest && <Stat sum={<Sum to={busiest[1]} />}>packs on {dayOf(busiest[0])}</Stat>}
    </ul>
    <ol className={styles.loved} aria-label="Your favorite sets">{mine.slice(0, 3).map(([id, s]) => { const set = sets.find((x) => x.id === id); return <li key={id}>{set && set.packs.length > 0 && <Pack eager set={onePack(set, 0)} />}<b>{num(s.packs)}</b><span>{s.name}</span></li>; })}</ol>
    {book.first && <p className={styles.reset}>Since {dayOf(book.first)}{sure ? <><button className={WORDS} onClick={() => { pulls.set(NO_PULLS); playBook("cardToss"); }}>Yes, forget it all</button><button className={WORDS} onClick={() => setSure(false)}>Keep it</button></> : <button className={WORDS} onClick={() => setSure(true)}>Start over</button>}</p>}
  </>;
}

/** A scene from the anime over the whole room. The next one fades in over it. */
function Scene({ src }: { src: string }) {
  const [[now, before], setShown] = useState<[string, string | null]>([src, null]);
  if (src !== now) setShown([src, now]);
  // eslint-disable-next-line @next/next/no-img-element
  return <div className={styles.scene} aria-hidden>{[before, now].map((s) => s && <img key={s} src={packPicture(s, 1920)} onError={(e) => { if (e.currentTarget.src !== s) e.currentTarget.src = s; }} alt="" decoding="async" draggable={false} ref={(img) => { if (img?.complete && img.naturalWidth) img.dataset.here = ""; }} onLoad={(e) => { e.currentTarget.dataset.here = ""; }} data-new={(s === now && !!before) || undefined} />)}</div>;
}
const sceneOf = (id: number) => photosOf(id, "anime")[0]?.url;
/** Who is on the page of the packs. */
const PACKER = 149;
type Page = { name: string; who?: number; show: ReactNode };

/** The luckiest on the stage; a tap on another one brings that up, and this one goes back. */
function Stage({ book, at, onAt }: { book: Pulls; at: number; onAt: (at: number) => void }) {
  const ref = useRef<HTMLDivElement>(null), card = book.best[at], marks = marksNamed(card.rare);
  const take = (i: number, from: HTMLElement) => {
    if (i === at) return;
    const it = ref.current!;
    flyCard({ from, host: () => it.closest("dialog") ?? document.body, big: () => it.querySelector<HTMLElement>("[data-big] > div > div"), home: it.querySelectorAll<HTMLElement>("ol button")[at], change: () => onAt(i) });
  };
  return (
    <div ref={ref} className={styles.stage}>
      <figure>
        <div data-big className={styles.big}><Tilt><Face key={card.url} card={card} big /></Tilt></div>
        <figcaption key={at}>
          <small>{at ? `Your number ${at + 1}` : "Your luckiest pull"}</small>
          <h3>{card.name}</h3>
          <span>{card.set}</span>
          {marks.length > 0 && <span className={styles.marks}><RareMarks marks={marks} title={card.rare} big /></span>}
          <strong className={game.label}>{odds(card.chance)}</strong>
          <span>{card.price ? `${usd(card.price)}, ` : ""}{dayOf(card.day)}</span>
        </figcaption>
      </figure>
      {book.best.length > 1 && <ol>{book.best.map((p, i) => <li key={`${p.url} ${i}`} data-up={i === at || undefined} style={{ "--i": i } as CSSProperties}><button onClick={(e) => take(i, e.currentTarget)} disabled={i === at} title={`${p.name}, ${odds(p.chance)}`} aria-label={`${p.name}, ${odds(p.chance)}`}><Face card={p} /></button></li>)}</ol>}
    </div>
  );
}

/** Every pack that was opened here, and how lucky they were. One page at a time. */
export default function TcgPulls({ inside, onClose }: { /** There is a dialog round it already. */ inside?: boolean; onClose: () => void }) {
  const book = usePulls(), ref = useRef<HTMLDialogElement>(null), room = useRef<HTMLElement>(null), grip = useRef<number | null>(null), busy = useRef(false), [page, setPage] = useState(0), [picked, setAt] = useState(0);
  const at = Math.min(picked, Math.max(0, book.best.length - 1)), up = book.best[at], luck = luckOf(book);
  useEffect(() => { const d = ref.current; d?.showModal(); return () => d?.close(); }, []);
  const pages: Page[] = !book.packs ? [] : [
    ...(up ? [{ name: "Luckiest", show: <Stage book={book} at={at} onAt={setAt} /> }] : []),
    { name: "Luck", who: luckAt(luck)[2], show: <Luck book={book} /> },
    ...(book.cost > 0 || book.top ? [{ name: "Money", who: book.worth >= book.cost ? 1000 : 52, show: <Money book={book} /> }] : []),
    { name: "Cards", who: 132, show: <Cards book={book} /> },
    { name: "Packs", who: PACKER, show: <Packs book={book} /> },
  ];
  const now = Math.min(page, Math.max(0, pages.length - 1)), here = pages[now], scene = here ? here.who && sceneOf(here.who) : sceneOf(175), soon = pages.flatMap((p) => (p.who && sceneOf(p.who)) || []).join(" ");
  // The other scenes are there by the time one turns to them.
  useEffect(() => { for (const src of soon.split(" ")) if (src) new Image().src = packPicture(src, 1920); }, [soon]);
  // By itself it is a window of its own; inside another one that lets it go.
  const away = () => (inside ? onClose() : leave(ref.current, onClose, ref.current?.querySelector<HTMLElement>("[data-sheet]")));
  const go = (to: number) => {
    if (!pages[to] || to === now || busy.current) return;
    playBook("page");
    const it = room.current?.querySelector<HTMLElement>("[data-page]"), way = to > now ? 1 : -1;
    if (!it || matchMedia("(prefers-reduced-motion: reduce)").matches) return setPage(to);
    busy.current = true;
    const move = (frames: Keyframe[], duration: number, easing: string) => it.animate(frames, { duration, easing, fill: "both" });
    const out = move([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateX(${way * -46}px)` }], 150, "ease-in");
    out.finished.then(() => {
      flushSync(() => setPage(to));
      room.current?.querySelector("[data-scrolls]")?.scrollTo(0, 0);
      const come = move([{ opacity: 0, transform: `translateX(${way * 64}px)` }, { opacity: 1, transform: "none" }], 380, "cubic-bezier(.2, .8, .25, 1)");
      out.cancel();
      busy.current = false;
      come.finished.then(() => come.cancel(), () => {});
    }, () => { busy.current = false; });
  };
  const all = (
    <section
      ref={room} data-sheet className={`${styles.room} ${game.sheet} ${game.big}`} data-scenic={!!scene || undefined} {...(inside ? { role: "dialog", "aria-label": "Your pulls" } : {})}
      onKeyDown={(e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.stopPropagation(); go(now + (e.key === "ArrowRight" ? 1 : -1)); } }}
      onPointerDown={(e) => { grip.current = e.pointerType === "mouse" ? null : e.clientX; }}
      onPointerUp={(e) => { const moved = grip.current === null ? 0 : e.clientX - grip.current; grip.current = null; if (Math.abs(moved) > 70) go(now + (moved < 0 ? 1 : -1)); }}
    >
      {/* The first page is lit by the card on it, the others are out in the world. */}
      {scene ? <Scene src={scene} /> : up && <i key={up.url} className={styles.light} aria-hidden style={{ backgroundImage: `linear-gradient(rgb(26 22 48 / .6), rgb(26 22 48 / .6)), url("${up.thumb || up.url}")` }} />}
      <header>
        <h2>Your pulls</h2>
        {pages.length > 0 && <nav aria-label="Pages" className={game.bar}>{pages.map((p, i) => <button key={p.name} aria-current={i === now || undefined} onClick={() => go(i)}>{p.name}</button>)}</nav>}
        <button className={`${styles.close} ${game.key}`} onClick={away} aria-label="Close" autoFocus><X size={24} aria-hidden /></button>
      </header>
      <div className={styles.view} data-scrolls>
        <div data-page className={here && !here.who ? styles.whole : styles.words}>{here ? here.show : <><h3>No packs yet</h3><p className={styles.lead}>Open any set, tap its pack, and what you pull is kept here.</p></>}</div>
      </div>
    </section>
  );
  return inside ? all : <dialog ref={ref} className={styles.dialog} aria-label="Your pulls" onCancel={(e) => { e.preventDefault(); away(); }}>{all}</dialog>;
}
