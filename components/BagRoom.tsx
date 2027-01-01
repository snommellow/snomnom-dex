"use client";

// Where the bag is opened: the place behind it, its weather, and the two things that stand beside the Pokémon. By itself all of it goes with the packs.
// The places are those of the shops and of the games' own maps, the things those of each generation, so whatever is added there can be picked here.
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Check } from "lucide-react";
import { placesByRegion } from "@/lib/binderBack";
import { GAMES } from "@/lib/games";
import { iconOf } from "@/lib/menuIcons";
import { iconOf as thingIcon, LAST_DOTS, type Decor } from "@/lib/shopDecor";
import { placePicture, smallPlace, type ShopScene, type World } from "@/lib/shopPlace";
import type { Sky } from "@/lib/weather";
import type { Shown } from "./ShopDecor";
import styles from "./BagStyle.module.css";

/** One word that is kept in this browser; whoever reads it sees to it that it still means something. */
const keep = (key: string) => {
  let now: string | undefined;
  const all = new Set<() => void>();
  return {
    subscribe: (l: () => void) => { all.add(l); return () => { all.delete(l); }; },
    get: () => { if (now === undefined) try { now = localStorage.getItem(key) ?? "auto"; } catch { /* private browsing */ } return now ??= "auto"; },
    first: () => "auto",
    set: (to: string) => { now = to; try { localStorage.setItem(key, to); } catch { /* just this once */ } all.forEach((l) => l()); },
  };
};
type Kept = ReturnType<typeof keep>;
const place = keep("snomnom-bag-place"), sky = keep("snomnom-bag-sky"), things = keep("snomnom-bag-things");
const use = (k: Kept) => useSyncExternalStore(k.subscribe, k.get, k.first);

/** Each with a Pokémon that brings it along. Rayquaza makes all weather go away. */
const SKIES: [Sky | "none", string, number][] = [["none", "None", 384], ["sun", "Sunshine", 383], ["rain", "Rain", 382], ["storm", "Thunder", 145], ["snow", "Snow", 460], ["leaves", "Leaves", 275], ["petals", "Petals", 671], ["sand", "Sand", 248], ["embers", "Embers", 146], ["mist", "Mist", 94], ["aurora", "Aurora", 488], ["bubbles", "Bubbles", 134]];

/** What was picked; whatever is missing goes with the packs. */
export function useBagRoom({ places, maps }: World): { place?: ShopScene; sky?: Sky | "none"; /** As "generation:file". */ things?: string[] } {
  const at = use(place), up = use(sky), by = use(things);
  return useMemo(() => {
    const map = Object.values(maps ?? {}).flat().find((m) => m.src === at), there = map || Object.values(places).some((r) => Object.values(r).includes(at));
    return { place: there ? { src: placePicture(at), ...(map ? { map } : {}) } : undefined, sky: SKIES.find(([s]) => s === up)?.[0], things: by === "auto" ? undefined : by.split("|").filter(Boolean) };
  }, [at, up, by, places, maps]);
}
/** The things on the board, with those that were picked at its two ends. */
export function withThings(decor: Shown | undefined, picked?: string[]): Shown | undefined {
  if (!decor || !picked) return decor;
  return { ...decor, ground: picked.slice(0, 2).flatMap((p, i) => { const gen = parseInt(p), thing = decor.list.items[gen]?.find(([file]) => file === p.slice(p.indexOf(":") + 1)); return thing ? [{ thing, gen, x: i * 84, y: 0 }] : []; }) };
}
const nameOfThing = (file: string) => file.split("/").at(-1)!.replace(/\.\w+$/, "").replace(/[-_]+/g, " ").replace(/^./, (c) => c.toUpperCase());

const TABS = ["Background", "Weather", "Items"] as const;
export default function BagRoom({ world, decor }: { world: World; decor?: Shown }) {
  const id = useId(), list = useRef<HTMLDivElement>(null), [open, setOpen] = useState(false), [tab, setTab] = useState<(typeof TABS)[number]>("Background"), at = use(place), up = use(sky), by = use(things), room = useBagRoom(world), [gen, setGen] = useState<number>();
  const regions = useMemo(() => (open ? placesByRegion(world.places) : []), [open, world]);
  const all: Decor["items"] = decor?.list.items ?? {}, gens = Object.keys(all).map(Number), now = gen ?? Math.min(decor?.gen ?? 1, Math.max(1, ...gens)), mine = room.things ?? [];
  useEffect(() => { list.current?.scrollTo(0, 0); }, [tab, now]);
  /** A third one takes the place of the first. */
  const put = (key: string) => things.set((mine.includes(key) ? mine.filter((m) => m !== key) : [...mine, key].slice(-2)).join("|"));
  const auto = (k: Kept, is: boolean, text: string) => <button className={styles.auto} data-press="swap" aria-pressed={is} onClick={() => k.set("auto")}><span>Automatic<small>{text}</small></span>{is && <Check size={20} strokeWidth={3.4} aria-hidden />}</button>;
  const sight = (path: string, name: string, map?: boolean) => <li key={path}><button data-press="swap" aria-pressed={at === path && !!room.place} aria-label={name} onClick={() => place.set(path)}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={map ? placePicture(path) : smallPlace(path)} alt="" loading="lazy" draggable={false} referrerPolicy="no-referrer" data-old={map || undefined} onError={(e) => { /* There is no small one of a picture that is small itself. */ const whole = placePicture(path); if (e.currentTarget.src !== whole) e.currentTarget.src = whole; }} /></button></li>;
  const group = (name: string, rows: ReactNode) => <section key={name}><h3>{name}</h3><ul className={styles.sights}>{rows}</ul></section>;
  return <>
    <button className={styles.key} data-press="swap" popoverTarget={id} title="Background" aria-label="Background, weather and items">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={iconOf(351)} alt="" draggable={false} /><span>Background</span></button>
    <div id={id} popover="auto" className={`${styles.menu} ${styles.room}`} role="group" aria-label="Background, weather and items" onToggle={(e) => setOpen((e.nativeEvent as ToggleEvent).newState === "open")}>
      <div className={styles.tabs}>{TABS.map((t) => <button key={t} data-press="swap" aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}</div>
      {tab === "Background" ? auto(place, !room.place, "Where your packs are from") : tab === "Weather" ? auto(sky, !room.sky, "Goes with your packs") : auto(things, by === "auto", "Other things every time")}
      <div ref={list} className={styles.list}>{open && (tab === "Background" ? <>
        {regions.map(([name, paths]) => group(name, paths.map((p, i) => sight(p, `${name}, ${i + 1}`))))}
        {Object.entries(world.maps ?? {}).map(([code, maps]) => { const name = GAMES.find((g) => g.code === code)?.name ?? code; return group(name, maps.map((m, i) => sight(m.src, `${name}, ${i + 1}`, true))); })}
      </> : tab === "Weather" ? <ul className={styles.skies}>{SKIES.map(([s, name, who]) => <li key={s}><button data-press="swap" aria-pressed={up === s} onClick={() => sky.set(s)}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={iconOf(who)} alt="" draggable={false} /><span>{name}</span></button></li>)}</ul>
        : <><div className={styles.gens} role="group" aria-label="Generation">{gens.map((g) => <button key={g} data-press="swap" aria-pressed={g === now} aria-label={`Generation ${g}`} onClick={() => setGen(g)}>{g}</button>)}</div>
          <p className={styles.tell}>{mine.length ? `${mine.length} of 2 picked` : by === "auto" ? "Pick up to two" : "Nothing stands there"}{by !== "" && <button data-press="back" onClick={() => things.set("")}>Nothing</button>}</p>
          <ul className={styles.them} key={now}>{(all[now] ?? []).map(([file]) => <li key={file}><button data-press="swap" aria-pressed={mine.includes(`${now}:${file}`)} title={nameOfThing(file)} aria-label={nameOfThing(file)} onClick={() => put(`${now}:${file}`)}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={thingIcon(file)} alt="" loading="lazy" draggable={false} data-old={now <= LAST_DOTS || undefined} onError={(e) => { /* A thing without its picture cannot be picked. */ const li = e.currentTarget.closest("li"); if (li) li.hidden = true; }} /></button></li>)}</ul></>)}</div>
    </div>
  </>;
}
