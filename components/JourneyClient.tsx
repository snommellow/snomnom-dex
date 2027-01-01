"use client";

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowUp, BookOpen, Check, Pencil, Plus, Search, Sparkles, X } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { caughtIn } from "@/lib/caught";
import { DEX_REGIONS } from "@/lib/dexRegions";
import { GAME_DEXES } from "@/lib/gameDexes";
import { GAMES, gameOf } from "@/lib/games";
import { choicesIn, isYear, leadersOf, moved, search, STORY, TEAM, titleOf, totals, trainerCard, versionName, type Candidate, type Choice, type Journey, type Partner, type Trainer } from "@/lib/journey";
import { homePicture, menuIcon } from "@/lib/menuIcons";
import { longest, nicknames, type Nickname } from "@/lib/nicknames";
import { foldUp, goOff, leave } from "./leave";
import { Land } from "./Land";
import { lookOfGame } from "@/lib/shopGame";
import { allPlayers, playersOf } from "@/lib/sizeCheck";
import { Ball, useCaught } from "./Caught";
import { dots } from "./dots";
import RegionWall from "./RegionWall";
import looks from "./GameLook.module.css";
import menu from "./GameSheet.module.css";
import shelf from "./Shelf.module.css";
import bar from "./CardBar.module.css";
import { MusicButton } from "./Music";
import styles from "./JourneyClient.module.css";

const GENS = [...new Set(GAMES.map((g) => g.gen))];
const regionOf = (game: string) => DEX_REGIONS.find((r) => r.name === gameOf(game)!.regions[0])!;
const colorOf = (game: string) => GAME_DEXES.find((d) => d.code === game)?.color ?? regionOf(game).color;
/** What is in it looks like the menus of its game. */
const GAMELY = `${looks.look} ${dots.variable}`, KEY = `${menu.key} ${menu.words}`;
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const without = <T extends object>(from: T, ...keys: (keyof T)[]) => Object.fromEntries(Object.entries(from).filter(([k]) => !keys.includes(k as keyof T))) as T;

// What is open under a game: its story, or one place on its team.
interface Open { key: string; what: "story" | number }
interface Face { url: string; wide: boolean }
interface Cast { byId: Map<number, Candidate>; families: Map<number, Candidate[]>; named: Map<string, Nickname>; names: Nickname[] }
const formOf = (cast: Cast, { id, form }: Pick<Partner, "id" | "form">) => cast.byId.get(id)?.forms.find((f) => f.slug === form);
const kindOf = (cast: Cast, p: Pick<Partner, "id" | "form">) => formOf(cast, p)?.name ?? cast.byId.get(p.id)?.name ?? `No. ${p.id}`;
const picture = (cast: Cast, p: Partner) => { const url = formOf(cast, p)?.image ?? homePicture(p.id); return p.shiny ? url.replace("other/home/", "other/home/shiny/") : url; };

export default function JourneyClient({ everyone, faces }: { everyone: Candidate[]; faces: Record<string, Record<string, Face>> }) {
  const trainer = useSyncExternalStore<Trainer | null>(trainerCard.subscribe, trainerCard.get, trainerCard.none);
  const names = useSyncExternalStore(nicknames.subscribe, nicknames.get, nicknames.none);
  const [open, setOpen] = useState<Open | null>(null);
  const [adding, setAdding] = useState(false);
  const [gone, setGone] = useState<{ journey: Journey; at: number } | null>(null);
  const [unsaved, setUnsaved] = useState(false);
  const cast = useMemo((): Cast => {
    const families = new Map<number, Candidate[]>();
    for (const c of everyone) families.set(c.familyId, [...(families.get(c.familyId) ?? []), c]);
    return { byId: new Map(everyone.map((c) => [c.id, c])), families, names, named: new Map(names.map((n) => [n.key, n])) };
  }, [everyone, names]);
  const road = useRef<HTMLOListElement>(null);

  const save = (next: Trainer) => setUnsaved(!trainerCard.set(next));
  const journeys = trainer?.journeys ?? [];
  const change = (key: string, next: (j: Journey) => Journey) => save({ ...trainerCard.get(), journeys: trainerCard.get().journeys.map((j) => (j.key === key ? next(j) : j)) });
  const start = (game: string, version?: string) => {
    const now = trainerCard.get(), last = now.journeys.at(-1), key = crypto.randomUUID();
    save({ ...now, journeys: [...now.journeys, { key, game, ...(version ? { version } : {}), side: last?.side ?? "boy", team: [], badges: [] }] });
    setAdding(false); setGone(null); setOpen({ key, what: "story" }); playBook("land");
    requestAnimationFrame(() => road.current?.lastElementChild?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }));
  };
  const remove = (key: string) => {
    const at = journeys.findIndex((j) => j.key === key);
    setGone({ journey: journeys[at], at }); setOpen(null);
    save({ ...trainerCard.get(), journeys: journeys.filter((j) => j.key !== key) });
  };
  const bringBack = () => { if (!gone) return; save({ ...trainerCard.get(), journeys: journeys.toSpliced(gone.at, 0, gone.journey) }); setGone(null); };
  const undo = gone && <li key="gone" className={styles.gone} role="status">{titleOf(gone.journey)} is gone. <button onClick={bringBack}>Bring it back</button></li>;
  const here = journeys.find((j) => j.key === open?.key) ?? journeys.at(-1);

  return (
    <div className={`${shelf.room} ${styles.room}`} style={{ "--wall": "#21425c" } as CSSProperties}>
      <RegionWall region={here ? regionOf(here.game).name : "Kanto"} />
      <header className={`${shelf.bar} ${bar.bar}`}>
        <div data-keys className={`${shelf.row} ${styles.row}`}>
          <Link href="/" className={shelf.back} title="Back to menu" aria-label="Back to menu"><ArrowLeft size={22} aria-hidden /></Link>
          <h1>My Journey</h1>
          {journeys.length > 0 && <button className={shelf.tool} data-on onClick={() => setAdding(true)}><Plus size={21} strokeWidth={3} aria-hidden />Add a game</button>}
          <MusicButton />
        </div>
      </header>
      {trainer && (
        <main className={styles.main}>
          {unsaved && <p className={styles.warn} role="status">Your browser isn&apos;t letting us save this. It will be gone once you leave the page.</p>}
          <Card trainer={trainer} onChange={save} />
          {journeys.length > 0 || gone ? (
            <ol ref={road} className={styles.road} aria-label="Games you played, in order">
              {journeys.flatMap((j, i) => [
                gone?.at === i && undo,
                <Stop
                  key={j.key} journey={j} cast={cast} faces={faces[j.game]} open={open?.key === j.key ? open.what : null} first={i === 0} last={i === journeys.length - 1}
                  onOpen={(what) => (what === null ? foldUp(road.current?.querySelector<HTMLElement>("[data-panel]"), () => setOpen(null)) : setOpen({ key: j.key, what }))} onChange={(next) => change(j.key, next)}
                  onMove={(by) => save({ ...trainerCard.get(), journeys: moved(journeys, j.key, by) })} onRemove={() => remove(j.key)}
                />,
              ])}
              {gone && gone.at >= journeys.length && undo}
            </ol>
          ) : <section data-begin className={styles.start}><h2>Where did your journey begin?</h2><GameList names={names} onPick={(game, version) => goOff(document.querySelector<HTMLElement>("[data-begin]"), () => start(game, version))} /></section>}
          {journeys.length > 0 && <button className={styles.more} onClick={() => setAdding(true)}><Plus size={24} strokeWidth={3} aria-hidden />Where did you go next?</button>}
          <p className={styles.kept}>Only you can see this: it stays in this browser.</p>
        </main>
      )}
      {adding && <Window title="Which game did you play?" onClose={() => setAdding(false)}><GameList names={names} onPick={start} /></Window>}
    </div>
  );
}

/** The trainer card of the games, with the reader's own sums on it. */
function Card({ trainer, onChange }: { trainer: Trainer; onChange: (next: Trainer) => void }) {
  const [choosing, setChoosing] = useState(false);
  const caught = caughtIn(useCaught(), "").size, sum = totals(trainer), field = useId();
  const players = useMemo(() => allPlayers(), []);
  const last = trainer.journeys.at(-1), own = last && playersOf(undefined, last.game)[last.side];
  const me = players.find((p) => p.name === trainer.look) ?? own ?? players[0], region = players.find((p) => p.name === me.name)!.region;
  const rows: [string, ReactNode][] = [["Games", sum.games], ["Beaten", sum.done], ["Badges", sum.badges], ["Partners", sum.partners], ["Pokédex", `${caught} caught`], ["Started", sum.since ?? "?"]];
  return (
    <section className={styles.card} aria-label="Your trainer card">
      { }
      <Land className={styles.land} region={region} />
      <div className={styles.data}>
        <label htmlFor={field}>Trainer card</label>
        <input id={field} value={trainer.name ?? ""} maxLength={12} placeholder="Your name" aria-label="Your trainer name" autoComplete="off" spellCheck={false} onChange={(e) => onChange(e.target.value ? { ...trainer, name: e.target.value } : without(trainer, "name"))} />
        <dl>{rows.map(([what, value]) => <div key={what}><dt>{what}</dt><dd>{value}</dd></div>)}</dl>
      </div>
      <button className={styles.me} onClick={() => setChoosing(true)} aria-label={`You look like ${me.name}. Change`} title="Change your look">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={me.name} src={me.image} alt="" referrerPolicy="no-referrer" />
        <span><Pencil size={18} aria-hidden /></span>
      </button>
      {choosing && (
        <Window title="Who are you?" onClose={() => setChoosing(false)}>
          <div className={styles.looks}>
            {players.map((p) => (
              <button key={p.name} aria-pressed={p.name === me.name} onClick={() => { onChange({ ...trainer, look: p.name }); setChoosing(false); playBook("land"); }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image} alt="" loading="lazy" referrerPolicy="no-referrer" /><b>{p.name}</b><small>{p.region}</small>
              </button>
            ))}
          </div>
        </Window>
      )}
    </section>
  );
}

/** Every game there is, by generation; those with a nickname from there say so. */
function GameList({ names, onPick }: { names: Nickname[]; onPick: (game: string, version?: string) => void }) {
  return (
    <div className={styles.games}>
      {GENS.map((gen) => (
        <section key={gen} aria-label={`Generation ${gen}`}>
          <h3>Gen {gen}</h3>
          <ul>
            {GAMES.filter((g) => g.gen === gen).map((g) => {
              const from = names.filter((n) => n.game === g.code);
              return (
                <li key={g.code} className={GAMELY} {...lookOfGame(g.code)} style={{ "--g": colorOf(g.code) } as CSSProperties}>
                  { }
                  <Land region={g.regions[0]} loading="lazy" />
                  {from.length > 0 && <p>{from[0].name}{from.length > 1 ? ` and ${from.length - 1} more are` : " is"} from here</p>}
                  <div className={menu.sheet}>{g.versions.map((v) => <button key={v} className={KEY} onClick={() => onPick(g.code, g.versions.length > 1 ? v : undefined)}>{versionName(v)}</button>)}</div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

interface StopProps {
  journey: Journey; cast: Cast; faces: Record<string, Face>; open: Open["what"] | null; first: boolean; last: boolean;
  onOpen: (what: Open["what"] | null) => void; onChange: (next: (j: Journey) => Journey) => void; onMove: (by: 1 | -1) => void; onRemove: () => void;
}
/** One game on the road: its land, who you were, and your team standing there. */
function Stop({ journey: j, cast, faces, open, first, last, onOpen, onChange, onMove, onRemove }: StopProps) {
  const region = regionOf(j.game), me = playersOf(undefined, j.game)[j.side], title = titleOf(j), leaders = leadersOf(j.game, j.version);
  const caught = useCaught()[j.game]?.length ?? 0, panel = useId();
  const facts = [j.badges.length > 0 && count(j.badges.length, "badge"), caught > 0 && `${caught} caught`].filter(Boolean);
  const partner = typeof open === "number" ? j.team[open] : undefined;
  return (
    <li className={`${styles.stop} ${GAMELY}`} {...lookOfGame(j.game)} style={{ "--g": colorOf(j.game) } as CSSProperties}>
      <div className={`${styles.scene} ${menu.sheet}`}>
        { }
        <Land className={styles.land} region={region.name} style={{ objectPosition: `50% ${region.view}%` }} />
        <div className={styles.about}>
          {j.year && <p>{j.year}</p>}
          <h2 style={{ "--n": Math.max(9, ...title.split(" ").map((w) => w.length)) } as CSSProperties}>{title}</h2>
          {facts.length > 0 && <p>{facts.join(", ")}</p>}
          {j.done && <p className={styles.won}><Ball full />Beat the game</p>}
          <button className={KEY} aria-expanded={open === "story"} aria-controls={panel} onClick={() => onOpen(open === "story" ? null : "story")}>{open === "story" ? <Check size={19} strokeWidth={3} aria-hidden /> : <Pencil size={18} aria-hidden />}{open === "story" ? "Done" : "Edit"}</button>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={me.name} className={styles.hero} src={me.image} alt={`You, as ${me.name}`} referrerPolicy="no-referrer" />
        <ul className={styles.team} aria-label="Your team">
          {Array.from({ length: TEAM }, (_, i) => {
            const p = j.team[i], kind = p && kindOf(cast, p), nick = p?.nick ? cast.named.get(p.nick)?.name : undefined;
            if (!p && i > j.team.length) return <li key={i} className={styles.later} aria-hidden><Ball /></li>;
            return (
              <li key={i}>
                <button aria-expanded={open === i} aria-controls={panel} data-free={!p || undefined} onClick={() => onOpen(open === i ? null : i)} aria-label={p ? `${nick ? `${nick} the ` : ""}${p.shiny ? "shiny " : ""}${kind}` : "Add a Pokémon"}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p ? <img key={picture(cast, p)} src={picture(cast, p)} alt="" /> : <i><Plus size={30} strokeWidth={3} aria-hidden /></i>}
                  <b className={menu.plate}>{p ? nick ?? kind : "Add"}</b>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      {j.story && open !== "story" && <div className={`${styles.told} ${menu.sheet}`}><p className={menu.window}>{j.story}</p></div>}
      <div id={panel} className={menu.sheet}>
        {open === "story" && <Story {...{ journey: j, faces, leaders, first, last, onChange, onMove, onRemove }} />}
        {partner && <PartnerPanel key={open} {...{ journey: j, partner, cast }} onClose={() => onOpen(null)}
          onChange={(next) => onChange((now) => ({ ...now, team: next ? now.team.map((p, i) => (i === open ? next : p)) : now.team.filter((_, i) => i !== open) }))} />}
      </div>
      {typeof open === "number" && !partner && (
        <Window title={`Who was with you in ${title}?`} onClose={() => onOpen(null)}>
          <Picker journey={j} cast={cast} onPick={(p) => { onChange((now) => ({ ...now, team: [...now.team, p].slice(0, TEAM) })); onOpen(p.nick ? null : j.team.length); playBook("catch"); }} />
        </Window>
      )}
    </li>
  );
}

function Story({ journey: j, faces, leaders, first, last, onChange, onMove, onRemove }: Pick<StopProps, "journey" | "faces" | "first" | "last" | "onChange" | "onMove" | "onRemove"> & { leaders: string[][] }) {
  const game = gameOf(j.game)!, players = playersOf(undefined, j.game), id = useId(), story = j.story ?? "";
  const toggle = (i: number) => { if (!j.badges.includes(i)) playBook("catch"); onChange((now) => ({ ...now, badges: now.badges.includes(i) ? now.badges.filter((b) => b !== i) : [...now.badges, i].sort((a, b) => a - b) })); };
  return (
    <div data-panel className={styles.panel}>
      <div className={styles.three}>
        {game.versions.length > 1 && (
          <div role="group" aria-label="Version"><h3>Version</h3>
            <div className={`${styles.pick} ${menu.bar}`}>{game.versions.map((v) => <button key={v} aria-pressed={v === j.version} onClick={() => onChange((now) => ({ ...now, version: v }))}>{versionName(v)}</button>)}</div>
          </div>
        )}
        <div role="group" aria-label="You were"><h3>You were</h3>
          <div className={`${styles.pick} ${menu.bar}`}>{(["boy", "girl"] as const).map((s) => <button key={s} aria-pressed={s === j.side} onClick={() => onChange((now) => ({ ...now, side: s }))}>{players[s].name}</button>)}</div>
        </div>
        <div><h3><label htmlFor={`${id}y`}>Year</label></h3>
          <input id={`${id}y`} className={`${styles.year} ${menu.window}`} inputMode="numeric" maxLength={4} placeholder="2010" defaultValue={j.year} autoComplete="off"
            onChange={(e) => { const year = Number(e.target.value); onChange((now) => (isYear(year) ? { ...now, year } : without(now, "year"))); }} />
        </div>
      </div>
      {leaders.length > 0 && (
        <div role="group" aria-label="Who did you beat?"><h3>Who did you beat?{j.badges.length < leaders.length && <button className={KEY} onClick={() => { playBook("catch"); onChange((now) => ({ ...now, badges: leaders.map((_, i) => i) })); }}>All of them</button>}</h3>
          <ul className={styles.leaders}>
            {leaders.map((who, i) => (
              <li key={i}>
                <button aria-pressed={j.badges.includes(i)} onClick={() => toggle(i)}>
                  {/* Tate and Liza are always drawn together. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span data-many={who.length > 2 || undefined}>{who.filter((name) => name !== "Liza").map((name) => <img key={name} src={faces[name].url} data-wide={faces[name].wide || undefined} alt="" loading="lazy" referrerPolicy="no-referrer" />)}</span>
                  <b>{who.length > 2 ? "Cilan, Chili or Cress" : who.join(" & ")}</b>
                  <Ball full={j.badges.includes(i)} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <button className={`${styles.beat} ${j.done ? menu.label : menu.key}`} aria-pressed={!!j.done} onClick={() => { if (!j.done) playBook("catch"); onChange((now) => (now.done ? without(now, "done") : { ...now, done: true })); }}><Ball full={!!j.done} />I beat the game</button>
      <div><h3><label htmlFor={`${id}s`}>What do you remember?</label></h3>
        <textarea id={`${id}s`} className={menu.window} rows={2} maxLength={STORY} value={story} placeholder="Who you raised, where you got lost, how it ended" onChange={(e) => onChange((now) => (e.target.value ? { ...now, story: e.target.value } : without(now, "story")))} />
      </div>
      <div className={styles.foot}>
        <button className={KEY} disabled={first} onClick={() => onMove(-1)}><ArrowUp size={19} aria-hidden />Earlier</button>
        <button className={KEY} disabled={last} onClick={() => onMove(1)}><ArrowDown size={19} aria-hidden />Later</button>
        <button className={KEY} onClick={onRemove}><X size={19} aria-hidden />Remove this game</button>
      </div>
    </div>
  );
}

/** Someone on the team: their name, and who they were by the end. */
function PartnerPanel({ journey, partner: p, cast, onChange, onClose }: { journey: Journey; partner: Partner; cast: Cast; onChange: (next: Partner | null) => void; onClose: () => void }) {
  const id = useId(), nick = p.nick ? cast.named.get(p.nick) : undefined, kind = kindOf(cast, p), room = longest(journey.game);
  const [typed, setTyped] = useState(nick?.name ?? "");
  const family = choicesIn(cast.families.get(cast.byId.get(p.id)?.familyId ?? 0) ?? [], journey.game);
  // The same nickname as in its book. One other players can see is only changed there.
  const name = () => {
    const clean = typed.trim(), all = nicknames.get();
    if (nick?.shared || clean === (nick?.name ?? "")) return;
    if (nick && clean) nicknames.set(all.map((n) => (n.key === nick.key ? { ...n, name: clean } : n)));
    else if (nick) { nicknames.set(all.filter((n) => n.key !== nick.key || !!n.memory)); onChange(without(p, "nick")); }
    else { const key = crypto.randomUUID(); nicknames.set([{ key, id: p.id, name: clean, game: journey.game }, ...all]); onChange({ ...p, nick: key }); }
  };
  return (
    <div data-panel className={`${styles.panel} ${styles.partner}`}>
      <form onSubmit={(e) => { e.preventDefault(); name(); onClose(); }}>
        <h3><label htmlFor={id}>Nickname</label></h3>
        <div className={styles.naming}>
          <input id={id} className={menu.window} value={typed} readOnly={nick?.shared} maxLength={room} placeholder={kind} autoComplete="off" spellCheck={false} onChange={(e) => setTyped(e.target.value)} onBlur={name} />
          <button type="submit" className={menu.label}>Done</button>
        </div>
        {nick?.shared && <p>Other players can see this name, so it can only be changed in its book.</p>}
      </form>
      {family.length > 1 && (
        <div role="group" aria-label="In the end it was"><h3>In the end it was</h3>
          <div className={styles.family}>
            {family.map((c) => (
              <button key={c.form ?? c.id} aria-pressed={c.id === p.id && c.form === p.form} title={c.name} aria-label={c.name} onClick={() => onChange({ ...without(p, "form"), id: c.id, ...(c.form ? { form: c.form } : {}) })}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.form ? picture(cast, c) : menuIcon(c.id)} alt="" />
              </button>
            ))}
          </div>
        </div>
      )}
      <div className={styles.foot}>
        <button className={KEY} aria-pressed={!!p.shiny} onClick={() => onChange(p.shiny ? without(p, "shiny") : { ...p, shiny: true })}><Sparkles size={19} aria-hidden />Shiny</button>
        <Link href={`/pokedex#${p.id}`} className={KEY}><BookOpen size={19} aria-hidden />Open its book</Link>
        <button className={KEY} onClick={() => { onChange(null); onClose(); }}><X size={19} aria-hidden />Take off the team</button>
      </div>
    </div>
  );
}

function Picker({ journey, cast, onPick }: { journey: Journey; cast: Cast; onPick: (p: Partner) => void }) {
  const [typed, setTyped] = useState("");
  const all = useMemo(() => choicesIn([...cast.byId.values()], journey.game), [cast.byId, journey.game]);
  const found = useMemo(() => search(all, typed), [all, typed]);
  const taken = new Set(journey.team.map((p) => p.nick)), named = cast.names.filter((n) => n.game === journey.game && !taken.has(n.key));
  const pick = (c: Choice) => onPick({ id: c.id, ...(c.form ? { form: c.form } : {}) });
  return (
    <div className={styles.picker}>
      <form className={shelf.search} onSubmit={(e) => { e.preventDefault(); if (typed.trim() && found[0]) pick(found[0]); }}>
        <Search size={20} aria-hidden />
        <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Name or number" aria-label="Find a Pokémon" className={menu.window} autoComplete="off" autoFocus enterKeyHint="done" />
      </form>
      {named.length > 0 && !typed.trim() && (
        <><h3>You named them there</h3>
          <ul className={styles.choices}>{named.map((n) => <li key={n.key}><button onClick={() => onPick({ id: n.id, nick: n.key })}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={menuIcon(n.id)} alt="" /><b>{n.name}</b></button></li>)}</ul>
          <h3>Everyone in the game</h3></>
      )}
      {found.length ? (
        <ul className={styles.choices}>{found.map((c) => <li key={c.form ?? c.id}><button onClick={() => pick(c)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={c.form ? picture(cast, c) : menuIcon(c.id)} alt="" loading="lazy" /><b>{c.name}</b></button></li>)}</ul>
      ) : <p>Nobody called &ldquo;{typed.trim()}&rdquo; is in this game.</p>}
    </div>
  );
}

/** A window over the page. Escape, the cross and a click beside it close it. */
function Window({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const it = box.current!; it.showModal(); return () => it.close(); }, []);
  const away = () => leave(box.current, onClose);
  return (
    <dialog ref={box} className={styles.window} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); away(); }} onClick={(e) => { if (e.target === box.current) away(); }}>
      <div>
        <header className={menu.sheet}><h2 id={id}>{title}</h2><button className={menu.key} onClick={away} aria-label="Close" title="Close"><X size={24} strokeWidth={3} aria-hidden /></button></header>
        <div className={`${styles.inside} ${menu.sheet}`}>{children}</div>
      </div>
    </dialog>
  );
}
