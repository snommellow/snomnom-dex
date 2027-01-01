"use client";

// The Moves app: every move as it looks in the games. The clip, the numbers, the words and who learns it all go by the game that is picked.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft, Play, Search, X } from "lucide-react";
import { homePicture, menuIcon } from "@/lib/menuIcons";
import { clipUrl } from "@/lib/moveClips";
import type { Learner, MoveGame, MoveRow, Way } from "@/lib/moveDex";
import { formatTerm } from "@/lib/pokemonNames";
import { TYPE_COLOR, typeIconUrl } from "@/lib/typeColors";
import { faceOf } from "@/lib/typeMatch";
import { worldOf } from "@/lib/typeWorlds";
import GameText from "./GameText";
import MoveCategoryIcon, { CATEGORY_LABEL } from "./MoveCategoryIcon";
import { MusicButton } from "./Music";
import { calm } from "./ready";
import { MoveBar } from "./TypeBar";
import { Choice, goHash, TypeRail, useHash } from "./TypeParts";
import shelf from "./Shelf.module.css";
import bar from "./CardBar.module.css";
import styles from "./MovesClient.module.css";

/** What a tab opens with: the move everybody thinks of. A new type opens with its strongest. */
const KNOWN_FOR: Record<string, string> = { normal: "hyper-beam", fire: "flamethrower", water: "hydro-pump", grass: "solar-beam", electric: "thunderbolt", ice: "ice-beam", fighting: "close-combat", poison: "sludge-bomb", ground: "earthquake", flying: "brave-bird", psychic: "psychic", bug: "megahorn", rock: "stone-edge", ghost: "shadow-ball", dragon: "draco-meteor", dark: "dark-pulse", steel: "iron-tail", fairy: "moonblast" };
const WAYS: [Way, string][] = [["level", "By leveling up"], ["tm", "With a machine"], ["tutor", "From a Move Tutor"], ["egg", "From an Egg"], ["again", "From the Move Reminder"]];
const GROUPS = ["physical", "special", "status"] as const;

const loaded = new Map<string, Promise<MoveGame[]>>();
function load(move: string): Promise<MoveGame[]> {
  let request = loaded.get(move);
  if (!request) {
    request = fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/move-details/${move}.json`).then((res) => { if (!res.ok) throw new Error(`${move}: ${res.status}`); return res.json() as Promise<MoveGame[]>; });
    loaded.set(move, request);
    // Not remembered when it fails, so the next tap tries again.
    request.catch(() => loaded.delete(move));
  }
  return request;
}

/** The box with the words lies under the battle in the games drawn in dots, and is 48 of them high: without it the battle has the screen to itself. */
function fit(img: HTMLImageElement) {
  const w = img.naturalWidth, h = img.naturalHeight, box = [144, 160, 191, 192].includes(h) ? 48 : 0, size = Math.min(16 / w, 9 / (h - box));
  Object.assign(img.style, { inset: "auto", width: `${(w * size) / .16}%`, height: `${(h * size) / .09}%`, left: `${(16 - w * size) / .32}%`, top: `${(9 - (h - box) * size) / .18}%`, clipPath: `inset(0 0 ${(box / h) * 100}% 0)` });
}

/** The clip, over the one before until it is there. Who wants no movement, or a phone that is saving power, starts it with a tap. */
function Screen({ clip, type, name }: { clip?: string; type: string; name: string }) {
  const [kept, setKept] = useState<string | null>(null), [bad, setBad] = useState<string | null>(null), [tries, setTries] = useState<{ path?: string; n: number }>({ n: 0 }), [waits, setWaits] = useState(false), [asked, setAsked] = useState(false), box = useRef<HTMLDivElement>(null);
  // A clip that failed gets another turn when one comes back to it.
  if (bad && bad !== clip) setBad(null);
  const films = clip ? (kept && kept !== clip ? [kept, clip] : [clip]) : [];
  const here = (el: HTMLElement, path: string) => { el.dataset.here = ""; setTimeout(() => setKept(path), calm() ? 0 : 230); };
  const start = (el: HTMLVideoElement) => { if (calm() && !asked) return setWaits(true); el.play().then(() => setWaits(false), (e: Error) => { if (e.name === "NotAllowedError") setWaits(true); }); };
  // Poképédia keeps a clip ready once somebody has asked for it. It may stumble over the first one who does, and sometimes keeps only the start of it: then it is asked for afresh.
  const failed = (path: string) => { const n = tries.path === path ? tries.n : 0; if (n >= 4) setBad(path); else setTimeout(() => setTries({ path, n: n + 1 }), 400 + n * 500); };
  const keyOf = (path: string) => (tries.path === path ? `${path} ${tries.n}` : path);
  const urlOf = (path: string) => clipUrl(path) + (tries.path === path && tries.n > 1 ? `?${tries.n}` : "");
  const press = () => { setAsked(true); setWaits(false); const film = box.current?.querySelector("video:last-of-type") as HTMLVideoElement | null; film?.play().catch(() => setWaits(true)); };
  return (
    <div ref={box} className={styles.screen}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.sign} src={typeIconUrl(type)} alt="" />
      {films.map((path) => path.endsWith(".gif")
        // eslint-disable-next-line @next/next/no-img-element
        ? <img key={keyOf(path)} className={styles.film} data-dots src={urlOf(path)} alt={path === clip ? `${name} in the game` : ""} onLoad={(e) => { fit(e.currentTarget); here(e.currentTarget, path); }} onError={() => failed(path)} />
        : <video key={keyOf(path)} className={styles.film} src={urlOf(path)} muted loop playsInline preload="auto" aria-label={path === clip ? `${name} in the game` : undefined} onLoadedData={(e) => { here(e.currentTarget, path); start(e.currentTarget); }} onError={() => failed(path)} />)}
      {clip && clip !== kept && clip !== bad && <i key={clip} className={styles.loads} role="progressbar" aria-label="Loading the clip" />}
      {(!clip || clip === bad) && <p className={styles.nothing}>{clip ? "This clip didn’t load. Try another game." : "No clip of this one yet."}</p>}
      {waits && clip === kept && <button className={styles.play} onClick={press} aria-label="Play the clip"><Play size={34} fill="currentColor" aria-hidden /></button>}
    </div>
  );
}

/** A Pokémon that leads to its book. */
export function Tile({ look, p, tag }: { look: number; p: Learner; tag?: string }) {
  return (
    <li><Link href={`/pokedex#${p.id}${p.slug ? ` ${p.slug}` : ""}`} prefetch={false} style={{ "--one": TYPE_COLOR[p.types[0]], "--two": TYPE_COLOR[p.types[1] ?? p.types[0]] } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={homePicture(look)} alt="" loading="lazy" draggable={false} onLoad={(e) => { e.currentTarget.dataset.here = ""; }} onError={(e) => { const img = e.currentTarget, next = menuIcon(p.id); if (img.src !== next) img.src = next; }} />
      {tag && <small>{tag}</small>}
      <b>{p.name}</b>
    </Link></li>
  );
}

/** Who learns it in this game, by how. */
function Learners({ game, who }: { game: MoveGame; who: Record<number, Learner> }) {
  const ways = WAYS.flatMap(([way, label]) => { const them = game.learn[way]?.filter((one) => who[typeof one === "number" ? one : one[0]]); return them?.length ? [{ way, label: way === "tm" && game.machine ? `With ${game.machine}` : label, them }] : []; });
  if (!ways.length) return <p className={styles.nobody}>No Pokémon learns it in {game.name}.</p>;
  return ways.map(({ way, label, them }) => (
    <section key={way} className={styles.group}>
      <h3>{label} <small>{them.length}</small></h3>
      <ul className={styles.them}>
        {them.map((one) => {
          const [look, level] = typeof one === "number" ? [one] : one, p = who[look];
          return (
            <Tile key={look} look={look} p={p} tag={level === undefined ? undefined : level ? `Lv. ${level}` : "Evolving"} />
          );
        })}
      </ul>
    </section>
  ));
}

export default function MovesClient({ rows, who }: { rows: MoveRow[]; who: Record<number, Learner> }) {
  const hash = useHash(), by = useMemo(() => new Map(rows.map((r) => [r[0], r])), [rows]);
  const row = by.get(hash) ?? by.get(KNOWN_FOR.electric) ?? rows[0], [move, type, category] = row;
  const [query, setQuery] = useState(""), [side, setSide] = useState<"list" | "who">("list"), [wanted, setWanted] = useState<string | null>(null);
  const [found, setFound] = useState<{ move: string; games: MoveGame[] | null } | null>(null), [again, setAgain] = useState(0);
  useEffect(() => {
    let off = false;
    load(move).then((games) => { if (!off) setFound({ move, games }); }, () => { if (!off) setFound({ move, games: null }); });
    return () => { off = true; };
  }, [move, again]);
  // Until the next one is read, what is there stays.
  const games = found?.games ?? [], shown = found?.games ? by.get(found.move)! : row, game = games.find((g) => g.code === wanted) ?? games[0], name = formatTerm(shown[0]);
  const info = game?.info, power = info?.[2], accuracy = info?.[3], timed = game && game.code !== "PLA" && game.code !== "ZA", attack = (info?.[1] ?? shown[2]) !== "status";

  const words = query.toLowerCase().split(/[\s-]+/).filter(Boolean), panel = useRef<HTMLDivElement>(null), strip = useRef<HTMLDivElement>(null), watch = useRef<HTMLDivElement>(null);
  const hits = words.length ? rows.filter(([n]) => { const own = formatTerm(n).toLowerCase(); return words.every((w) => own.includes(w)); }) : null, own = useMemo(() => rows.filter((r) => r[1] === type), [rows, type]);
  const behavior = () => (calm() ? "auto" : "smooth") as ScrollBehavior;
  const see = (el: HTMLElement | null) => { const top = el?.getBoundingClientRect().top ?? 200; if (top < 170 || top > innerHeight * .5) el?.scrollIntoView({ block: "start", behavior: behavior() }); };
  const pick = (to: string) => { goHash(to); see(watch.current); };
  const search = (text: string) => { setQuery(text); setSide("list"); if (text && matchMedia("(max-width: 900px)").matches) panel.current?.scrollIntoView({ block: "start" }); };
  useEffect(() => {
    const el = strip.current, on = el?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (el && on) el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: behavior() });
  }, [game?.code, shown]);

  const button = (r: MoveRow) => <li key={r[0]}><button aria-pressed={r[0] === move} onClick={() => pick(r[0])}><MoveBar name={r[0]} info={[r[1], r[2], r[3]]} /></button></li>;
  return (
    <div className={`${shelf.room} ${styles.room}`} style={{ "--type": TYPE_COLOR[type], "--deep": worldOf(type).deep } as CSSProperties}>
      <header className={`${shelf.bar} ${bar.bar}`}>
        <div data-keys className={`${shelf.row} ${styles.row}`}>
          <Link href="/" className={shelf.back} title="Back to menu" aria-label="Back to menu"><ArrowLeft size={22} aria-hidden /></Link>
          <h1>Moves</h1>
          <div className={shelf.search}>
            <Search size={20} aria-hidden />
            <input type="text" value={query} onChange={(e) => search(e.target.value)} placeholder="Find a move" aria-label="Find a move" />
            {query && <button onClick={() => setQuery("")} aria-label="Clear search"><X size={20} aria-hidden /></button>}
          </div>
          <MusicButton />
        </div>
        <TypeRail now={type} face={(t) => faceOf(t, [])} onPick={(t) => { setQuery(""); pick(by.has(KNOWN_FOR[t]) ? KNOWN_FOR[t] : rows.find((r) => r[1] === t)?.[0] ?? move); }} />
      </header>
      <main className={styles.main}>
        <div ref={watch} className={styles.watch}>
          <section className={styles.tv} aria-label={name} style={{ "--type": TYPE_COLOR[info?.[0] ?? shown[1]], "--deep": worldOf(info?.[0] ?? shown[1]).deep } as CSSProperties}>
            <header>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={typeIconUrl(info?.[0] ?? shown[1])} alt={formatTerm(info?.[0] ?? shown[1])} />
              <h2 style={{ "--len": Math.max(10, name.length) } as CSSProperties}>{name}</h2>
              <span><MoveCategoryIcon category={info?.[1] ?? category} /><em>{CATEGORY_LABEL[info?.[1] ?? category]}</em></span>
            </header>
            <Screen clip={game?.clip} type={shown[1]} name={name} />
            <div ref={strip} className={styles.games} role="group" aria-label="Game">
              {games.map((g) => <button key={g.code} aria-pressed={g === game} onClick={() => setWanted(g.code)}>{g.name}</button>)}
            </div>
            <dl>
              <div><dt>Power</dt><dd>{!game ? "" : power ?? (attack ? "Varies" : "–")}</dd></div>
              <div><dt>Accuracy</dt><dd>{!timed ? "–" : accuracy ? `${accuracy}%` : attack ? "Sure hit" : "–"}</dd></div>
              <div><dt>PP</dt><dd>{timed ? info?.[4] ?? "–" : "–"}</dd></div>
              <div><dt>Machine</dt><dd>{game?.machine ?? "–"}</dd></div>
            </dl>
            <p className={styles.says}>{game?.says ? <GameText text={game.says} /> : found && !found.games ? <span>This move didn’t load. <button onClick={() => setAgain(again + 1)}>Try again</button></span> : null}</p>
          </section>
        </div>
        <div ref={panel} className={styles.side}>
          <Choice label="What to look at" now={side} onPick={setSide} list={[{ is: "list", name: hits ? `${hits.length} found` : `${formatTerm(type)} moves` }, { is: "who", name: "Who learns it" }]} />
          <div key={side + (side === "who" ? shown[0] + game?.code : hits ? "?" : type)} className={styles.scroll}>
            {side === "who" ? game && <Learners game={game} who={who} />
              : hits ? (hits.length ? <ul className={styles.list}>{hits.slice(0, 80).map(button)}</ul> : <p className={styles.nobody}>No move is called that.</p>)
              : GROUPS.map((g) => { const these = own.filter((r) => r[2] === g); return these.length > 0 && <section key={g} className={styles.group}><h3><MoveCategoryIcon category={g} />{CATEGORY_LABEL[g]}</h3><ul className={styles.list}>{these.map(button)}</ul></section>; })}
          </div>
        </div>
      </main>
    </div>
  );
}
