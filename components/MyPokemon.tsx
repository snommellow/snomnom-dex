"use client";

import { useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { BookOpen, ChevronLeft, ChevronRight, Heart, Search } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { bondOf, heartsOf, type Care, type Cared } from "@/lib/care";
import { caughtIn, gamesCaught, type Caught } from "@/lib/caught";
import { GAME_DEXES } from "@/lib/gameDexes";
import type { Cast, Stage } from "@/lib/simulation";
import { Face } from "./play/Talk";
import styles from "./Collect.module.css";

const SPRITES = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";
export const whole = (path: string) => (path.startsWith("https:") ? path : SPRITES + path);
export const placeOf = (file: string, wide: number) => `https://www.pokepedia.fr/images/${file.replace(/\/\d+px-/, `/${wide}px-`)}`;
const BOX = 30;

export const Hearts = ({ care }: { care?: Care }) => {
  const full = heartsOf(care);
  return <span className={styles.hearts} role="img" aria-label={`${Math.floor(full)} of 5 hearts`}>{[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ "--full": `${Math.max(0, Math.min(1, full - i)) * 100}%` } as CSSProperties}><Heart size={22} strokeWidth={2.5} aria-hidden /><span><Heart size={22} strokeWidth={2.5} fill="currentColor" aria-hidden /></span></i>)}</span>;
};

/** The ones that are marked as caught, thirty to a box as in the games. */
export function MyBoxes({ by, caught, care, stages, onCare }: { by: Map<string, Cast>; caught: Caught; care: Cared; stages: Stage[]; onCare: (key: string) => void }) {
  const [game, setGame] = useState(""), [box, setBox] = useState(0), [picked, setPicked] = useState<number | null>(null);
  const games = GAME_DEXES.filter((d) => caught[d.code]?.length), list = useMemo(() => [...caughtIn(caught, game)].filter((id) => by.has(String(id))).sort((a, b) => a - b), [caught, game, by]);
  const boxes = Math.max(1, Math.ceil(list.length / BOX)), at = Math.min(box, boxes - 1), here = list.slice(at * BOX, at * BOX + BOX), id = picked !== null && here.includes(picked) ? picked : here[0], who = id === undefined ? undefined : by.get(String(id)), place = stages[at % Math.max(1, stages.length)];
  const turn = (n: number) => { playBook("page"); setBox((at + n + boxes) % boxes); setPicked(null); };
  if (!list.length && !game) return <div className={styles.none}><h2>No Pokémon yet</h2><p>Open any book in the Pokédex and press the Poké Ball to mark it as caught. It moves in here.</p><Link href="/pokedex">Open the Pokédex</Link></div>;
  return (
    <section className={styles.pc}>
      {games.length > 0 && <nav className={styles.games} aria-label="Games">{[{ code: "", games: "All games" }, ...games].map((d) => <button key={d.code} aria-pressed={d.code === game} onClick={() => { playBook("pick"); setGame(d.code); setBox(0); setPicked(null); }}>{d.games}<b>{d.code ? caught[d.code].length : caughtIn(caught, "").size}</b></button>)}</nav>}
      <div className={styles.box}>
        <header>
          <button onClick={() => turn(-1)} disabled={boxes < 2} aria-label="Previous box"><ChevronLeft size={28} strokeWidth={3} aria-hidden /></button>
          <h2>Box {at + 1}<small>{place?.name.split(",")[0]}</small></h2>
          <button onClick={() => turn(1)} disabled={boxes < 2} aria-label="Next box"><ChevronRight size={28} strokeWidth={3} aria-hidden /></button>
        </header>
        <div key={`${game} ${at}`} className={styles.slots}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {place && <img className={styles.place} src={placeOf(place.file, 960)} alt="" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.display = "none"; }} />}
          <ul>
            {here.map((n, i) => { const c = by.get(String(n))!; return (
              <li key={n} style={{ "--i": i } as CSSProperties}><button aria-pressed={n === id} title={c.name} aria-label={c.name} onClick={() => { playBook("tap"); setPicked(n); }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={whole(c.icon)} alt="" loading="lazy" />{care[String(n)] && <Heart size={18} fill="currentColor" aria-label="Looked after" />}
              </button></li>
            ); })}
          </ul>
        </div>
      </div>
      {who && (
        <aside className={styles.card} key={who.key}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={whole(who.picture)} alt="" />
          <h2>{who.name}</h2>
          <p>{who.genus}</p>
          {care[who.key] && <Hearts care={care[who.key]} />}
          <p className={styles.where}>{gamesCaught(caught, who.id).length ? `Caught in ${gamesCaught(caught, who.id).map((d) => d.games).join(", ")}` : "Caught, no game marked"}</p>
          <div className={styles.keys}><button data-main onClick={() => { playBook("open"); onCare(who.key); }}><Heart size={20} aria-hidden />Look after it</button><Link href={`/pokedex#${who.id}`}><BookOpen size={20} aria-hidden />Its book</Link></div>
        </aside>
      )}
    </section>
  );
}

const ago = (day: string) => { const days = Math.round((new Date(new Date().toDateString()).getTime() - new Date(`${day}T00:00:00`).getTime()) / 864e5); return days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`; };
/** Those one looked after, the best friends first, and a way to begin with another. */
export function Friends({ by, cast, own, care, onCare }: { by: Map<string, Cast>; cast: Cast[]; own: ReadonlySet<number>; care: Cared; onCare: (key: string) => void }) {
  const [query, setQuery] = useState(""), text = query.trim().toLowerCase();
  const all = Object.entries(care).filter(([k]) => by.has(k)).sort((a, b) => heartsOf(b[1]) - heartsOf(a[1]) || b[1].last.localeCompare(a[1].last));
  // Without a name, the first of one's own come up.
  const found = (text ? cast.filter((c) => c.name.toLowerCase().includes(text)).sort((a, b) => Number(!a.name.toLowerCase().startsWith(text)) - Number(!b.name.toLowerCase().startsWith(text))) : [...own].map((id) => by.get(String(id))).filter((c): c is Cast => !!c && !care[c.key])).slice(0, 12);
  const open = (key: string) => { playBook("open"); onCare(key); };
  return (
    <section className={styles.friends}>
      {all.length > 0 ? (
        <ul className={styles.list}>
          {all.map(([key, c]) => { const who = by.get(key)!, hearts = heartsOf(c); return (
            <li key={key}><button onClick={() => open(key)}>
              <Face of={key} icon={whole(who.icon)} mood={hearts >= 4 ? "Joyous" : hearts >= 1 ? "Happy" : "Normal"} />
              <span><b>{who.name}</b><Hearts care={c} /><small>{bondOf(hearts)}</small></span>
              <span className={styles.deeds}><span>Petted <b>{c.pet}</b></span><span>Fed <b>{c.fed}</b></span><span>Played <b>{c.played}</b></span><small>Last seen {ago(c.last)}</small></span>
            </button></li>
          ); })}
        </ul>
      ) : <p className={styles.intro}>Pick a Pokémon to pet, feed and play with. Whoever you look after here, in the Simulation or in Alive mode on the shelves gets a place here.</p>}
      <div className={styles.meet}>
        <h2>{all.length ? "Look after another" : "Who is it going to be?"}</h2>
        <label><Search size={20} aria-hidden /><input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Any Pokémon" aria-label="Find a Pokémon to look after" /></label>
        <ul>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {found.map((c) => <li key={c.key}><button onClick={() => open(c.key)}><img src={whole(c.icon)} alt="" loading="lazy" />{c.name}</button></li>)}
          {text && !found.length && <li>No Pokémon called that</li>}
        </ul>
      </div>
    </section>
  );
}
