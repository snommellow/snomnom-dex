"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpenText, Eye, EyeOff, Pause, Play, Search, Shuffle, Volume2, VolumeX, X } from "lucide-react";
import { playBook, soundSwitch } from "@/lib/bookSounds";
import type { Berry, Character } from "@/lib/characters";

import { canFly } from "@/lib/fliers";
import { itemIconUrl } from "@/lib/itemIcons";
import { menuIcon, movingPicture } from "@/lib/menuIcons";
import { newestModel } from "@/lib/moving";
import { formatTerm } from "@/lib/pokemonNames";
import { airOf } from "@/lib/signatures";
import { EMPTY, HOURS, MOST, PROPS, PULL, readVisit, WEATHER, WEATHER_ICON, HOUR_ICON, type Cast, type Hour, type PropKind, type Pull, type Stage, type Visit, type Weather } from "@/lib/simulation";
import { TYPE_COLOR } from "@/lib/typeColors";
import { worldOf } from "@/lib/typeWorlds";
import { goodbye } from "./leave";
import { type Game, GAMES } from "./play/games";
import Grab from "./play/Grab";
import { Face as Portrait, Line, Talk } from "./play/Talk";
import { type Build, BUILDS, startSimulation, type Face, type Guest, type Item, type Picked, type Simulation, type Status } from "./play/simulate";
import type { Lively } from "./play/world";
import { useFavorites } from "./FavoriteButton";
import shelf from "./Shelf.module.css";
import bar from "./CardBar.module.css";
import { MusicButton } from "./Music";
import styles from "./SimulationClient.module.css";

const KEY = "snomnom-simulation";
const SPRITES = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/", CRIES = "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/";
const whole = (path: string) => (path.startsWith("https:") ? path : SPRITES + path);
/** Who is there the very first time: a few who have plenty to say to each other. */
const FIRST = ["25", "133", "143", "872", "94", "1"];
const BERRIES: [Berry, string][] = [["cheri", "Cheri Berry"], ["pecha", "Pecha Berry"], ["chesto", "Chesto Berry"], ["rawst", "Rawst Berry"], ["aspear", "Aspear Berry"]];
const TOYS: [Item, string, string][] = [["toy", "poke-toy", "Toy"], ["candy", "rare-candy", "Rare Candy"], ["big", "big-mushroom", "Big Mushroom"], ["tiny", "tiny-mushroom", "Tiny Mushroom"]];
const KINDS = { all: "Everybody", loved: "My favorites", plain: "Standard forms", regional: "Regional forms", mega: "Mega Evolution", gmax: "Gigantamax", other: "Other forms" } as const;
const SPEEDS: [number, string][] = [[0.5, "Slow"], [1, "Normal"], [2, "Fast"], [3, "Very fast"]];
const TRAYS = { who: "Pokémon", items: "Items", build: "Build", battle: "Battle", sky: "Weather", world: "Place" } as const;
type Tray = keyof typeof TRAYS;
const RULES: Record<Game, string> = { battle: "", cup: "Four of them, two rounds, one winner", race: "The fast ones win, if they stay awake", tag: "Don’t be it after twenty seconds", hide: "One counts, the rest find a spot" };
const any = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** Something out of a game, cut out of its picture as big as it fits. */
const Small = ({ kind, tall = 58 }: { kind: PropKind; tall?: number }) => {
  const { pic, wide, at: [x, y, w, h] } = PROPS[kind];
  return <svg viewBox={`${x} ${y} ${w} ${h}`} height={tall} width={tall * 1.25} aria-hidden><image href={pic} width={wide} height={wide} /></svg>;
};
// eslint-disable-next-line @next/next/no-img-element
const Item = ({ name }: { name: string }) => <img src={itemIconUrl(name)} alt="" width={30} height={30} draggable={false} />;
/** A picture with its word under it, as in the modes of the Pokédex. */
const Tool = ({ picture, word, ...rest }: { picture: ReactNode; word: string } & React.ComponentProps<"button">) => <button {...rest}><span>{picture}</span>{word}</button>;
/** What the weather or the time looks like in Scarlet and Violet. */
// eslint-disable-next-line @next/next/no-img-element
const Sky = ({ src, tint }: { src: string; tint: string }) => <img className={styles.sky} src={src} alt="" width={30} height={30} draggable={false} referrerPolicy="no-referrer" style={{ background: tint }} />;

/** A place to put Pokémon and see what they do. What is there is kept in this browser. */
export default function SimulationClient({ cast, stages }: { cast: Cast[]; stages: Stage[] }) {
  const stage = useRef<HTMLDivElement>(null), wall = useRef<HTMLDivElement>(null), sim = useRef<Simulation | null>(null), begun = useRef(false);
  const [place, setPlace] = useState(EMPTY.stage), [weather, setWeather] = useState<Weather>("clear"), [hour, setHour] = useState<Hour>("day"), [pull, setPull] = useState<Pull>("normal");
  const [tray, setTray] = useState<Tray | null>(null), [guests, setGuests] = useState<Guest[]>([]), [away, setAway] = useState<Pick<Visit, "who" | "blocks" | "bonds"> | null>(null), [ready, setReady] = useState(false), [hidden, setHidden] = useState(false);
  const [paused, setPaused] = useState(false), [speed, setSpeed] = useState(1), [picked, setPicked] = useState<Picked>(null), [status, setStatus] = useState<Status | null>(null), [following, setFollowing] = useState<string | null>(null);
  const [said, setSaid] = useState<{ line: string; face?: Face; n: number } | null>(null), [diary, setDiary] = useState<Visit["diary"]>([]), [reading, setReading] = useState(false);
  const sounds = useSyncExternalStore(soundSwitch.subscribe, soundSwitch.on, () => true);
  const count = guests.length;
  const by = useMemo(() => new Map(cast.map((c) => [c.key, c])), [cast]);

  const find = useCallback((key: string): (Lively & { next?: string[] }) | undefined => {
    const c = by.get(key);
    return c && {
      id: c.id, name: c.name, moving: movingPicture(`${c.no}.ogg`), model: newestModel(c.look ?? String(c.id)), dots: c.key, picture: whole(c.picture), icon: whole(c.icon), flies: canFly({ name: c.form ? c.key : c.name, types: c.types }), heightM: c.tall, weightKg: c.heavy, cry: `${CRIES}${c.no}.ogg`, types: c.types,
      shapes: airOf(c.id, c.genus, c.types), colors: c.types.flatMap((t) => [...worldOf(t).air, worldOf(t).bright]), next: c.next,
    };
  }, [by]);

  // What is saved, always as it is now.
  const latest = useRef({ place, weather, hour, pull, diary });
  useEffect(() => { latest.current = { place, weather, hour, pull, diary }; });
  const save = useCallback(() => {
    if (!sim.current) return;
    const { place: at, ...rest } = latest.current;
    try { localStorage.setItem(KEY, JSON.stringify({ ...rest, stage: at, ...sim.current.visit() } satisfies Visit)); } catch { /* private browsing: it is gone afterwards */ }
  }, []);

  useEffect(() => {
    let off = false, own: Simulation | null = null, n = 0;
    void import("@/lib/characters.json").then(({ default: characters }) => {
      if (off) return;
      let from: Visit | null = null;
      try { from = readVisit(localStorage.getItem(KEY)); } catch { /* nothing kept */ }
      const v = from ?? EMPTY;
      if (stages.some((s) => s.name === v.stage)) setPlace(v.stage);
      setWeather(v.weather); setHour(v.hour); setPull(v.pull); setDiary(v.diary);
      own = sim.current = startSimulation(stage.current!, { back: wall.current!, stageName: v.stage }, find, characters as unknown as Record<string, Character>, v, {
        say: (line, face) => setSaid({ line, face, n: ++n }),
        note: (line) => setDiary((d) => [...d, { line, at: Date.now() }].slice(-60)),
        here: (who) => { setGuests(who); if (who.length) setAway(null); },
        pick: (what) => { setPicked(what); setStatus(what && "uid" in what ? own?.status(what.uid) ?? null : null); if (what) { setReading(false); setTray(null); } },
      });
      if (!from) FIRST.forEach((key) => own!.add(key));
      setReady(true);
    });
    const timer = setInterval(save, 4000);
    addEventListener("pagehide", save);
    // Nothing behind this page scrolls, or bounces under a finger.
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      off = true;
      save();
      clearInterval(timer);
      removeEventListener("pagehide", save);
      document.body.style.overflow = before;
      own?.stop();
      sim.current = null;
    };
  }, [find, save, stages]);

  useEffect(() => {
    if (!said) return;
    const timer = setTimeout(() => setSaid(null), 4000);
    return () => clearTimeout(timer);
  }, [said]);
  // How the one that was tapped is doing.
  const uid = picked && "uid" in picked ? picked.uid : null;
  useEffect(() => {
    if (!uid) return;
    const timer = setInterval(() => { const now = sim.current?.status(uid) ?? null; setStatus(now); if (!now) setPicked(null); }, 500);
    return () => clearInterval(timer);
  }, [uid]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as Element).closest?.("input, select")) { if (e.key === "Escape") (e.target as HTMLElement).blur(); return; }
      if (e.key === "Escape") { setHidden(false); setTray(null); setReading(false); setPicked(null); }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  useEffect(() => { begun.current = true; }, []);

  const run = (n: number) => sim.current?.speed(n);
  const pause = () => { run(paused ? speed : 0); setPaused(!paused); };
  const open = (what: Tray) => { setTray(tray === what ? null : what); setPicked(null); setReading(false); };
  const play = (what: Game, one?: string, other?: string) => { setTray(null); setPicked(null); if (paused) pause(); sim.current?.play(what, one, other); };
  const gravity = (p: Pull) => { setPull(p); sim.current?.pull(p); };
  // They wait where they were, until somebody new comes in.
  const tidy = () => { const now = sim.current!.visit(); setPicked(null); setFollowing(null); sim.current!.empty(); setAway(now); playBook("slide"); };
  const back = () => { if (away) sim.current?.restore(away); setAway(null); playBook("drop"); };
  const nobody = !count && !!away;
  const full = count >= MOST;
  const bring = (keys: string[]) => keys.forEach((key, i) => setTimeout(() => sim.current?.add(key), i * 140));
  const file = stages.find((s) => s.name === place)?.file ?? stages[0]?.file, small = file && `https://www.pokepedia.fr/images/${file}`, large = small?.replace(/thumb\/(.+)\/[^/]+$/, "$1");
  const now = uid ? status : null, who = now && by.get(now.key);

  return (
    <div className={`${shelf.room} ${styles.room}`} data-hidden={hidden || undefined}>
      <div ref={stage} className={styles.stage} data-hour={hour} aria-label="The place where the Pokémon are">
        <div className={styles.sight}>
          <div ref={wall} className={styles.wall}>
            {/* The small one is there at once, the sharp one a little later. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {[small, large].map((src, i) => src && (i === 0 || src !== small) && <img key={src} src={src} alt="" draggable={false} referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.display = "none"; }} />)}
          </div>
        </div>
      </div>

      <header className={`${shelf.bar} ${bar.bar}`}>
        <div data-keys className={`${shelf.row} ${styles.top}`}>
          <Link href="/" className={shelf.back} title="Back to menu" aria-label="Back to menu"><ArrowLeft size={22} aria-hidden /></Link>
          <div className={styles.title}><h1>Simulation</h1><span aria-live="polite">{count} of {MOST}</span></div>
          <button className={shelf.tool} data-on={paused || undefined} onClick={pause}>{paused ? <Play size={20} aria-hidden /> : <Pause size={20} aria-hidden />}<span>{paused ? "Play" : "Pause"}</span></button>
          <button className={shelf.tool} data-on={reading || undefined} aria-expanded={reading} onClick={() => { setReading(!reading); setPicked(null); setTray(null); }}><BookOpenText size={20} aria-hidden /><span>Diary</span></button>
          <MusicButton />
          <button className={shelf.sound} aria-pressed={sounds} title={sounds ? "Sounds are on" : "Sounds are off"} aria-label="Sounds" onClick={() => { soundSwitch.set(!sounds); playBook("on"); }}>{sounds ? <Volume2 size={21} aria-hidden /> : <VolumeX size={21} aria-hidden />}</button>
          <button className={shelf.sound} title="Hide the buttons" aria-label="Hide the buttons" onClick={() => { setHidden(true); setTray(null); setReading(false); setPicked(null); }}><EyeOff size={21} aria-hidden /></button>
        </div>
      </header>
      {hidden && <button className={styles.show} onClick={() => setHidden(false)} aria-label="Show the buttons" title="Show the buttons"><Eye size={22} aria-hidden /></button>}

      <div className={styles.said} role="status">{/* Whoever is picked says it in its own box. */}
        {said && !(uid && now && said.face?.uid === uid) && <div key={said.n}><Line line={said.line} face={said.face} /></div>}</div>

      {now && who && (
        <div ref={goodbye} className={styles.card}>
          <Talk key={uid} of={now.key} about={now.about} line={said?.face?.uid === uid ? said?.line : undefined} onClose={() => setPicked(null)}
            onTrick={(what) => sim.current?.ask(uid!, what)} onGame={(what) => sim.current?.play(what, uid!)}
            friends={now.friends.length > 0 && (
                <ul>{now.friends.map((f) => (
                  <li key={f.uid}><button onClick={() => { setPicked({ uid: f.uid }); setStatus(sim.current?.status(f.uid) ?? null); }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f.icon} alt="" /><b>{f.name}</b><span>{f.word}</span>
                  </button></li>
                ))}</ul>
            )}
            foot={<>
              <button aria-pressed={following === uid} onClick={() => { const next = following === uid ? null : uid; sim.current?.follow(next); setFollowing(next); }}>Follow</button>
              <button onClick={() => { sim.current?.leave(uid!); if (following === uid) { sim.current?.follow(null); setFollowing(null); } setPicked(null); }}>Send home</button>
              <Link data-main href={`/pokedex#${encodeURIComponent(`${who.id} ${who.form ? who.key : ""}`.trim())}`}>Open its book</Link>
            </>}>
            <dl>
              {([["Food", now.food, "#3fb950"], ["Energy", now.rest, "#38a8ee"], ["Joy", now.joy, "#ff7fa8"]] as const).map(([word, much, color]) => (
                <div key={word}><dt>{word}</dt><dd role="meter" aria-label={word} aria-valuenow={Math.round(much * 100)} aria-valuemin={0} aria-valuemax={100} style={{ "--much": `${much * 100}%`, "--of": color } as CSSProperties} /></div>
              ))}
            </dl>
          </Talk>
        </div>
      )}
      {picked && "block" in picked && (
        <section ref={goodbye} className={styles.card} data-small aria-label={picked.name}>
          <button className={styles.close} onClick={() => setPicked(null)} aria-label="Close"><X size={20} aria-hidden /></button>
          <h2>{picked.name}</h2>
          <footer><button onClick={() => { sim.current?.sweep(picked.block); setPicked(null); }}>Take away</button></footer>
        </section>
      )}
      {reading && (
        <section ref={goodbye} className={styles.card} data-diary aria-label="Diary">
          <button className={styles.close} onClick={() => setReading(false)} aria-label="Close"><X size={20} aria-hidden /></button>
          <h2>Diary</h2>
          {diary.length ? <ol>{[...diary].reverse().map((d, i) => <li key={`${d.at} ${i}`}><time>{new Date(d.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>{d.line}</li>)}</ol> : <p>Nothing has happened yet. Put a few Pokémon in and watch.</p>}
        </section>
      )}

      {tray && (
        <section key={tray} ref={goodbye} className={styles.tray} data-is={tray} aria-label={TRAYS[tray]} data-source>
          <header><h2>{TRAYS[tray]}</h2>{tray === "who" && <span>{count} of {MOST} are here</span>}<button className={styles.close} onClick={() => setTray(null)} aria-label="Close"><X size={20} aria-hidden /></button></header>
          {tray === "who" && <Who cast={cast} full={full} onAdd={(key, at) => sim.current?.add(key, at)} onBring={bring} />}
          {tray === "items" && (
            <div className={styles.things}>
              {BERRIES.map(([key, name]) => <Thing key={key} name={name} icon={itemIconUrl(`${key}-berry`)} onDrop={(at) => sim.current?.item(key, at)} />)}
              {TOYS.map(([key, item, name]) => <Thing key={key} name={name} icon={itemIconUrl(item)} onDrop={(at) => sim.current?.item(key, at)} />)}
              <Thing name="Voltorb" icon={menuIcon(100)} onDrop={(at) => sim.current?.item("voltorb", at)} />
            </div>
          )}
          {tray === "build" && <>
            <div className={styles.chips}>
              {(Object.keys(BUILDS) as Build[]).map((b) => <button key={b} onClick={() => sim.current?.build(b)}>{BUILDS[b]}</button>)}
              <button data-quiet onClick={() => sim.current?.sweep()}>Clear all</button>
            </div>
            <div className={styles.things}>
              {(Object.keys(PROPS) as PropKind[]).map((kind) => <Grab key={kind} className={styles.thing} onDrop={(at) => sim.current?.block(kind, at)}><Small kind={kind} />{PROPS[kind].name}</Grab>)}
            </div>
          </>}
          {tray === "battle" && <Arena guests={guests} onPlay={play} />}
          {tray === "sky" && <>
            <Choose name="Weather" of={WEATHER} now={weather} picture={(k) => <Sky {...WEATHER_ICON[k]} />} onPick={(w) => { setWeather(w); sim.current?.weather(w); }} />
            <Choose name="Time of day" of={HOURS} now={hour} picture={(k) => <Sky {...HOUR_ICON[k]} />} onPick={(h) => { setHour(h); sim.current?.hour(h); }} />
          </>}
          {tray === "world" && <>
            <div className={styles.places} role="group" aria-label="Place">
              {stages.map((s) => (
                <button key={s.name} aria-pressed={s.name === place} onClick={() => { setPlace(s.name); playBook("page"); }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`https://www.pokepedia.fr/images/${s.file.replace(/\/\d+px-/, "/320px-")}`} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { const img = e.currentTarget, whole = `https://www.pokepedia.fr/images/${s.file}`; if (img.src !== whole) img.src = whole; }} />
                  <span>{s.name}</span>
                </button>
              ))}
            </div>
            <fieldset className={styles.chips}><legend>Gravity</legend>{(Object.keys(PULL) as Pull[]).map((k) => <button key={k} aria-pressed={k === pull} onClick={() => gravity(k)}>{PULL[k]}</button>)}</fieldset>
            <fieldset className={styles.chips}><legend>Speed</legend>{SPEEDS.map(([n, word]) => <button key={n} aria-pressed={speed === n} onClick={() => { setSpeed(n); setPaused(false); run(n); }}>{word}</button>)}</fieldset>
          </>}
        </section>
      )}

      <nav className={styles.dock} aria-label="What to do" data-source>
        {(Object.keys(TRAYS) as Tray[]).map((t) => <Tool key={t} word={TRAYS[t]} aria-expanded={tray === t} disabled={!ready} onClick={() => open(t)} picture={{ who: <Item name="poke-ball" />, items: <Item name="sitrus-berry" />, build: <Small kind="crate" tall={28} />, battle: <Item name="vs-seeker" />, sky: <Sky {...(hour === "day" || weather !== "clear" ? WEATHER_ICON[weather] : HOUR_ICON[hour])} />, world: <Item name="town-map" /> }[t]} />)}
        <i />
        <Tool word="Flute" disabled={!ready} onClick={() => sim.current?.flute()} picture={<Item name="poke-flute" />} />
        <Tool word="Shake" disabled={!ready} onClick={() => sim.current?.shake()} picture={<Item name="iron-ball" />} />
        <Tool word="Float" disabled={!ready} aria-pressed={pull === "none"} onClick={() => gravity(pull === "none" ? "normal" : "none")} picture={<Item name="float-stone" />} />
        {nobody ? <Tool word="Let out" onClick={back} picture={<Item name="poke-ball" />} /> : <Tool word="Put back" title="Put everybody and everything away" disabled={!ready} onClick={tidy} picture={<Item name="escape-rope" />} />}
      </nav>
    </div>
  );
}

/** Who fights whom, or what they all play. */
function Arena({ guests, onPlay }: { guests: Guest[]; onPlay: (what: Game, one?: string, other?: string) => void }) {
  const [picked, setPicked] = useState<string[]>([]), two = picked.flatMap((u) => guests.find((g) => g.uid === u) ?? []);
  if (guests.length < 2) return <p className={styles.note}>At least two Pokémon have to be here for a battle or a game.</p>;
  const side = (g?: Guest) => (
    <button className={styles.side} disabled={!g} onClick={() => setPicked(picked.filter((u) => u !== g!.uid))} aria-label={g ? `Not ${g.name}` : "Anybody"}>
      {g ? <Portrait of={g.key} icon={g.icon} mood="Determined" /> : <span className={styles.anybody}><Item name="poke-ball" /></span>}<b>{g?.name ?? "Anybody"}</b>
    </button>
  );
  return <>
    <div className={styles.versus}>{side(two[0])}<button className={styles.fight} onClick={() => onPlay("battle", two[0]?.uid, two[1]?.uid)}>Battle!</button>{side(two[1])}</div>
    <div className={styles.fighters} role="group" aria-label="Who fights">
      {guests.map((g) => (
        <button key={g.uid} aria-pressed={picked.includes(g.uid)} title={g.name} aria-label={g.name} onClick={() => setPicked(picked.includes(g.uid) ? picked.filter((u) => u !== g.uid) : [...two.map((t) => t.uid).slice(-1), g.uid])}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={g.icon} alt="" draggable={false} />
        </button>
      ))}
    </div>
    <div className={styles.games}>
      {(Object.keys(GAMES) as Game[]).filter((g) => g !== "battle").map((g) => <button key={g} onClick={() => onPlay(g)}><b>{GAMES[g]}</b><span>{RULES[g]}</span></button>)}
    </div>
  </>;
}

const Thing = ({ name, icon, onDrop }: { name: string; icon: string; onDrop: (at?: { x: number; y: number }) => void }) => (
  <Grab className={styles.thing} onDrop={onDrop}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={icon} alt="" draggable={false} />{name}
  </Grab>
);
function Choose<T extends string>({ name, of, now, picture, onPick }: { name: string; of: Record<T, string>; now: T; picture: (what: T) => ReactNode; onPick: (what: T) => void }) {
  return <fieldset className={styles.choose}><legend>{name}</legend>{(Object.keys(of) as T[]).map((k) => <button key={k} aria-pressed={k === now} onClick={() => onPick(k)}>{picture(k)}{of[k]}</button>)}</fieldset>;
}

/** Everybody there is, to be tapped or dragged in. */
function Who({ cast, full, onAdd, onBring }: { cast: Cast[]; full: boolean; onAdd: (key: string, at?: { x: number; y: number }) => void; onBring: (keys: string[]) => void }) {
  const [query, setQuery] = useState(""), [type, setType] = useState(""), [kind, setKind] = useState<keyof typeof KINDS>("all"), [shown, setShown] = useState(90);
  const loved = useFavorites();
  const found = useMemo(() => {
    const words = query.trim().toLowerCase().replace(/^#?0*(?=\d)/, "");
    return cast.filter((c) => (!words || (/^\d+$/.test(words) ? String(c.id) === words : c.name.toLowerCase().includes(words)))
      && (!type || c.types.includes(type))
      && (kind === "all" || (kind === "loved" ? loved.has(c.key) : kind === "plain" ? !c.form : kind === "other" ? !!c.form && !["regional", "mega", "gmax"].includes(c.form) : c.form === kind)));
  }, [cast, query, type, kind, loved]);
  const families = useMemo(() => {
    const all = new Map<number, string[]>();
    for (const c of cast) if (!c.form) all.set(c.family, [...(all.get(c.family) ?? []), c.key]);
    return [...all.values()].filter((f) => f.length > 1);
  }, [cast]);
  return (
    <>
      <div className={styles.search}>
        <label><Search size={19} aria-hidden /><input type="search" value={query} placeholder="Name or number" aria-label="Name or number" onChange={(e) => { setQuery(e.target.value); setShown(90); }} /></label>
        <select aria-label="Type" value={type} onChange={(e) => { setType(e.target.value); setShown(90); }}><option value="">Every type</option>{Object.keys(TYPE_COLOR).filter((t) => cast.some((c) => c.types.includes(t))).map((t) => <option key={t} value={t}>{formatTerm(t)}</option>)}</select>
        <select aria-label="Which ones" value={kind} onChange={(e) => { setKind(e.target.value as keyof typeof KINDS); setShown(90); }}>{Object.entries(KINDS).map(([k, word]) => <option key={k} value={k}>{word}</option>)}</select>
        <button disabled={full} onClick={() => onBring(Array.from({ length: 5 }, () => any(cast).key))}><Shuffle size={18} aria-hidden />Surprise me</button>
        <button disabled={full} onClick={() => onBring(any(families))}>A whole family</button>
      </div>
      {full && <p className={styles.full}>It’s full. Send somebody home to make room.</p>}
      <div className={styles.cast} onScroll={(e) => { const el = e.currentTarget; if (el.scrollTop + el.clientHeight > el.scrollHeight - 260 && shown < found.length) setShown(shown + 90); }}>
        {found.slice(0, shown).map((c) => (
          <Grab key={c.key} className={styles.one} title={c.name} label={`Add ${c.name}`} mouseOnly onDrop={(at) => onAdd(c.key, at)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={whole(c.icon)} alt="" loading="lazy" draggable={false} /><span>{c.name}</span>
          </Grab>
        ))}
        {!found.length && <p>{kind === "loved" && !loved.size ? "You have no favorites yet. Tap the heart in a Pokémon’s book." : "Nobody like that."}</p>}
      </div>
    </>
  );
}
