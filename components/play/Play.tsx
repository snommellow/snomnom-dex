"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { X } from "lucide-react";
import type { Berry, Character } from "@/lib/characters";
import { itemIconUrl } from "@/lib/itemIcons";
import { type Alive, type Lively, nextBerry, type Said, startAlive } from "./alive";
import { type About, type Game, GAMES } from "./games";
import { type Physics, startPhysics } from "./physics";
import Grab from "./Grab";
import styles from "./Play.module.css";
import { Line, Talk } from "./Talk";

// eslint-disable-next-line @next/next/no-img-element
const Item = ({ name }: { name: string }) => <img src={itemIconUrl(name)} alt="" width={30} height={30} draggable={false} />;
/** A picture with its word under it. */
const Tool = ({ item, word, ...rest }: { item: string; word: string } & React.ComponentProps<"button">) => <button {...rest}><Item name={item} />{word}</button>;
/** The one box both modes have at the bottom. Whatever opens does so on top of the buttons, as wide as they are. */
const Panel = ({ name, box, above, children, onClose }: { name: string; box?: RefObject<HTMLDivElement | null>; above?: ReactNode; children: ReactNode; onClose: () => void }) => (
  <div ref={box} className={styles.panel} role="group" aria-label={name} data-source>
    {above && <div className={styles.above}>{above}</div>}
    <div className={styles.tools}>{children}<button className={styles.close} onClick={onClose} aria-label={`Put everything back and close ${name}`} title="Put everything back and close"><X size={22} aria-hidden /></button></div>
  </div>
);
/** Escape, unless it is meant for an open book or the search. */
const isAway = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("[role=dialog]") && !(e.target as Element).closest?.("header");

/** The shelves come loose. Put back, they wait to be let go of again. */
export function PhysicsMode({ room, shelves, find, onOpen, onEnd }: { room: RefObject<HTMLElement | null>; /** Changes whenever other books are on them. */ shelves: unknown; find: (key: string) => Lively | undefined; onOpen: (key: string) => void; onEnd: () => void }) {
  const box = useRef<HTMLDivElement>(null), game = useRef<Physics | null>(null);
  const [floating, setFloating] = useState(false), [tidy, setTidy] = useState(false);
  const latest = useRef({ find, onOpen, onEnd, floating }), were = useRef<unknown>(undefined), staying = useRef(false);
  useEffect(() => { latest.current = { find, onOpen, onEnd, floating }; });
  useEffect(() => {
    if (tidy) return;
    let closed = false, own: Physics | null = null;
    staying.current = false;
    // Other books than before get to their places first.
    const timer = setTimeout(() => {
      own = game.current = startPhysics(room.current!, box.current, (key) => latest.current.find(key)?.cry, (key) => latest.current.onOpen(key), () => {
        if (closed) return;
        if (staying.current) { setTidy(true); setFloating(false); } else latest.current.onEnd();
      });
      if (latest.current.floating) own.float(true);
    }, were.current === undefined || were.current === shelves ? 0 : 800);
    were.current = shelves;
    return () => {
      closed = true;
      clearTimeout(timer);
      own?.stop();
      game.current = null;
    };
  }, [room, shelves, tidy]);
  const close = () => { staying.current = false; if (game.current) game.current.back(); else latest.current.onEnd(); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (isAway(e)) { staying.current = false; if (game.current) game.current.back(); else latest.current.onEnd(); } };
    addEventListener("keydown", key);
    box.current?.querySelector("button")?.focus({ preventScroll: true });
    return () => removeEventListener("keydown", key);
  }, []);
  return (
    <Panel name="Physics mode" box={box} onClose={close}>
      {/* Shaking a tidy shelf, or taking the ground from under it, is a way to let go too. */}
      <Tool item="iron-ball" word="Shake" onClick={() => (tidy ? setTidy(false) : game.current?.shake())} />
      <Tool item="float-stone" word="Float" aria-pressed={floating} onClick={() => { game.current?.float(!floating); setFloating(!floating); setTidy(false); }} />
      <i />
      {tidy ? <Tool data-wide item="poke-ball" word="Let go" onClick={() => setTidy(false)} /> : <Tool data-wide item="escape-rope" word="Put back" title="Put everything back" onClick={() => { staying.current = true; game.current?.back(); }} />}
    </Panel>
  );
}

/** The Pokémon in view come out and live on the shelves, for as long as this is there. `find` and `onOpen` may change. */
export function AliveMode({ room, find, onOpen, onEnd }: { room: RefObject<HTMLElement | null>; find: (key: string) => Lively | undefined; onOpen: (key: string) => void; onEnd: () => void }) {
  const latest = useRef({ find, onEnd }), world = useRef<Alive | null>(null);
  const [said, setSaid] = useState<Said | null>(null), [floating, setFloating] = useState(false), [berry, setBerry] = useState<Berry>("pecha"), [games, setGames] = useState(false), [now, setNow] = useState<About | null>(null), [heard, setHeard] = useState<Said | null>(null), [anybody, setAnybody] = useState(true);
  useEffect(() => { latest.current = { find, onEnd }; });
  useEffect(() => {
    let off = false;
    void import("@/lib/characters.json").then(({ default: characters }) => {
      if (!off) world.current = startAlive(room.current!, (key) => latest.current.find(key), characters as unknown as Record<string, Character>, (what) => setSaid((is) => (is?.out && !what.out ? is : what)), () => latest.current.onEnd(), setAnybody);
    });
    return () => { off = true; world.current?.stop(); world.current = null; };
  }, [room]);
  // What was said is gone after a while.
  useEffect(() => {
    if (!said) return;
    // The one you tapped stays until you put it away. When it has said its piece, you see what it is doing.
    const timer = setTimeout(() => (said.out ? setHeard(said) : setSaid(null)), said.out ? 3600 : 4200);
    return () => clearTimeout(timer);
  }, [said]);
  // What it is doing goes on while you read.
  const who = said?.out ? said.key : undefined;
  useEffect(() => {
    if (!who) return;
    const look = () => { const it = world.current?.about(who) ?? null; setNow(it); if (!it) setSaid(null); }, first = setTimeout(look), timer = setInterval(look, 400);
    return () => { clearTimeout(first); clearInterval(timer); };
  }, [who]);
  const play = (what: Game) => { setGames(false); setSaid(null); world.current?.play(what, who); };
  const close = () => { setSaid(null); setGames(false); if (world.current) world.current.back(true); else onEnd(); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (!isAway(e)) return; if (who) setSaid(null); else if (world.current) world.current.back(true); else latest.current.onEnd(); };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [who]);

  const talk = who && now && (
    <Talk key={who} docked of={who} about={now} line={heard === said ? undefined : said?.line} onClose={() => setSaid(null)} onTrick={(what) => world.current?.ask(who, what)}
      foot={<><button onClick={() => { setSaid(null); world.current?.home(who); }}>Put back</button><button data-main onClick={() => onOpen(who)}>Open book</button></>} />
  );
  return (
    <div className={styles.dock}>
      <div className={styles.said} role="status">{said && !who && <div key={said.line}><Line line={said.line} face={said.face} /></div>}</div>
      <Panel name="Alive mode" onClose={close} above={(talk || games) && <>
        {talk}
        {games && <div className={styles.games} role="group" aria-label="Games">{(Object.keys(GAMES) as Game[]).map((g) => <button key={g} onClick={() => play(g)}>{GAMES[g]}</button>)}</div>}
      </>}>
        <Grab title="Drag it to somebody, or just drop it" onDrop={(at) => { world.current?.drop(berry, at); setBerry(nextBerry(berry)); }}><Item name={`${berry}-berry`} />Berry</Grab>
        <Grab title="Drag it to somebody, or just drop it" onDrop={(at) => world.current?.drop("toy", at)}><Item name="poke-toy" />Toy</Grab>
        <Tool item="poke-flute" word="Flute" onClick={() => world.current?.flute()} />
        <Tool item="vs-seeker" word="Games" aria-expanded={games} onClick={() => setGames(!games)} />
        <Tool item="iron-ball" word="Shake" onClick={() => world.current?.shake()} />
        <Tool item="float-stone" word="Float" aria-pressed={floating} onClick={() => { world.current?.float(!floating); setFloating(!floating); }} />
        <i />
        {anybody ? <Tool data-wide item="escape-rope" word="Put back" title="Put them all back" onClick={() => { setSaid(null); setGames(false); setFloating(false); world.current?.back(); }} /> : <Tool data-wide item="poke-ball" word="Let out" onClick={() => world.current?.out()} />}
      </Panel>
    </div>
  );
}
