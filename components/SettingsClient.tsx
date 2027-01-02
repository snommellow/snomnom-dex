"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type DragEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Download, RotateCcw, Undo2, Upload } from "lucide-react";
import { fileName, insideOf, insidePart, lastSaved, makeBackup, makePart, MOST, partOf, putBack, readBackup, saveIn, SLOTS, slotOf, startOver, type Backup, type Slot } from "@/lib/backup";
import { playBook } from "@/lib/bookSounds";
import { allPlayers, playersOf } from "@/lib/sizeCheck";
import { playMode, PLAYS, type Play } from "@/lib/playMode";
import { homePicture } from "@/lib/menuIcons";
import { themeChoice } from "@/lib/theme";
import { Land } from "./Land";
import { LAND } from "./Menu";
import { MusicButton } from "./Music";
import { usePrices } from "./usePrices";
import RegionWall from "./RegionWall";
import ItemPic from "./ItemPic";
import shelf from "./Shelf.module.css";
import bar from "./CardBar.module.css";
import styles from "./SettingsClient.module.css";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** What was there before a file was loaded or one of both began anew, until this tab is closed. */
const BEFORE = "snomnom-before";
const WHY = { other: "That file isn't a save from this site.", newer: "That save was made by a newer version of the site. Reload the page and try again.", empty: "There's nothing in that save." };

/** What this browser keeps, as text, so that nothing is drawn anew as long as it is the same. */
let seen = "", many = 0;
function kept(): string {
  try {
    const { data } = makeBackup(localStorage), text = JSON.stringify(data);
    many = Object.keys(data).length;
    return (seen = text === seen ? seen : text);
  } catch { return "{}"; }
}
const listen = (l: () => void) => { addEventListener("storage", l); return () => removeEventListener("storage", l); };
const nothing = () => null, had = () => { try { return sessionStorage.getItem(BEFORE); } catch { return null; } }, last = () => { try { return lastSaved.get(localStorage); } catch { return null; } };
const dayIn = (when: string) => new Date(when).toLocaleDateString("en", { month: "long", day: "numeric", year: "numeric" });

/** Adventure or Creative. */
function Modes() {
  const { mode } = usePrices(), [failed, setFailed] = useState(false), at: Play = mode.coins ? "adventure" : "creative";
  return (
    <div className={styles.modes}>
      <div role="group" aria-label="How you play">{(Object.keys(PLAYS) as Play[]).map((key) => <button key={key} aria-pressed={at === key} onClick={() => { if (at === key) return; playBook("tick"); setFailed(false); void playMode.set(key).then((fine) => { setFailed(!fine); dispatchEvent(new Event("storage")); }); }}>{PLAYS[key].name}</button>)}</div>
      <p role="status">{failed ? "That didn’t load. Try again." : PLAYS[at].line}</p>
    </div>
  );
}

type Ask = { do: "save" | "load" | "reset" } | { do: "over" | "back"; slot: Slot };
const timeOf = (when: string) => (when ? new Date(when).toLocaleString("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "No date");
interface Doing { save: (slot?: Slot) => void; load: (slot?: Slot) => void; reset: () => void; undo?: () => void; read: () => void }
/** What Adventure, or Creative, has for itself: to keep it in one of its places, to go on from one, or to begin anew. */
function PlayCard({ play, data, busy, says, on }: { play: Play; data: Record<string, string> | null; busy: boolean; /** What was just done, where the numbers are. */ says?: string; on: Doing }) {
  const [asked, setAsked] = useState<Ask | null>(null), ask = says ? null : asked, it = PLAYS[play], other = PLAYS[play === "adventure" ? "creative" : "adventure"].name, all = data ?? {}, own = partOf(all, play), counts = insidePart(own, play).slice(0, 4), none = !Object.keys(own).length, off = !data || busy, room = useRef<HTMLElement>(null), moved = useRef(false), what = says ? "says" : ask ? `${ask.do}${"slot" in ask ? ask.slot : ""}` : "";
  // The keys change places: whoever uses a keyboard stays among them.
  useEffect(() => { if (!moved.current) return; moved.current = false; room.current?.querySelector<HTMLButtonElement>("[data-keys] button:last-child")?.focus({ preventScroll: true }); }, [what]);
  const go = (next: Ask | null, sound: "menu" | "back" = next ? "menu" : "back") => { playBook(sound); moved.current = true; setAsked(next); };
  const done = (act: () => void) => { moved.current = true; setAsked(null); act(); };
  const choose = (slot: Slot, full: boolean) => { if (ask?.do === "save") { if (full) go({ do: "over", slot }); else done(() => on.save(slot)); } else if (none) done(() => on.load(slot)); else go({ do: "back", slot }); };
  const question = !ask ? null : ask.do === "reset" ? [`Start ${it.name} over?`, `${play === "adventure" ? "Your money, cards, binders and packs" : "Your cards, binders and packs"} there go back to the very beginning. Your saves and ${other} stay.`] : ask.do === "over" ? [`Replace save ${ask.slot}?`, `What is in it now is lost.`] : ask.do === "back" ? [`Load save ${ask.slot}?`, `It takes the place of the ${it.name} you’re playing now. ${other} stays as it is.`] : null;
  const list = ask?.do === "save" || ask?.do === "load" ? ask.do : null;
  return (
    <section ref={room} className={styles.play} style={{ "--p": it.color } as CSSProperties} aria-label={it.name} onKeyDown={(e) => { if (e.key === "Escape" && ask) go("slot" in ask ? { do: ask.do === "over" ? "save" : "load" } : null, "back"); }}>
      <div className={styles.scene}>
        <Land region={it.land} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={homePicture(it.host)} alt="" draggable={false} />
        <h3>{it.name}</h3>
      </div>
      <div className={styles.told}>
        <dl data-off={!!says || !!ask || undefined} inert={!!says || !!ask}>{counts.map(([name, n]) => <div key={name}><dt>{name}</dt><dd>{name === "Pokédollars" ? "₽" : ""}{n.toLocaleString("en")}</dd></div>)}</dl>
        <ul data-off={!list || undefined} inert={!list} aria-label={list === "load" ? "Load which save?" : "Save where?"}>{SLOTS.map((n) => { const kept = slotOf(all, play, n), inside = kept && insidePart(kept.data, play); return (
          <li key={n}><button disabled={off || (list === "load" && !kept)} onClick={() => choose(n, !!kept)}><b>{n}</b>{inside ? <span>{timeOf(kept.saved)}<small>{play === "adventure" ? `₽${inside[0][1].toLocaleString("en")}, ${inside[1][1].toLocaleString("en")} ${inside[1][1] === 1 ? "card" : "cards"}` : `${inside[0][1].toLocaleString("en")} ${inside[0][1] === 1 ? "card" : "cards"}, ${inside[1][1].toLocaleString("en")} packs opened`}</small></span> : <span>Empty</span>}</button></li>
        ); })}</ul>
        <p role="status" data-off={(!says && !question) || undefined}>{says ?? (question && <><b>{question[0]}</b>{question[1]}</>)}</p>
      </div>
      <div data-keys className={styles.both}>
        {says ? <>{on.undo && <button key="undo" disabled={busy} onClick={on.undo}><Undo2 size={20} strokeWidth={2.8} aria-hidden />Undo</button>}<button key="ok" data-main disabled={busy} onClick={() => { moved.current = true; playBook("tick"); on.read(); }}>OK</button></>
          : list ? <><button key="file" disabled={off || (list === "save" && none)} onClick={() => done(() => (list === "save" ? on.save() : on.load()))}>{list === "save" ? "To a file" : "From a file"}</button><button key="back" onClick={() => go(null)}>Back</button></>
          : ask?.do === "reset" ? <><button key="yes" data-bad disabled={busy} onClick={on.reset}>Yes, reset</button><button key="no" disabled={busy} onClick={() => go(null)}>Keep it</button></>
          : ask?.do === "over" ? <><button key="yes" data-main disabled={busy} onClick={() => done(() => on.save(ask.slot))}>Replace it</button><button key="no" onClick={() => go({ do: "save" }, "back")}>Back</button></>
          : ask?.do === "back" ? <><button key="yes" data-main disabled={busy} onClick={() => done(() => on.load(ask.slot))}>Load it</button><button key="no" onClick={() => go({ do: "load" }, "back")}>Back</button></>
          : <><button key="save" data-main disabled={off || none} onClick={() => go({ do: "save" })}><Download size={20} strokeWidth={2.6} aria-hidden />Save</button><button key="load" disabled={off} onClick={() => go({ do: "load" })}><Upload size={20} strokeWidth={2.6} aria-hidden />Load</button><button key="reset" disabled={off || none} onClick={() => go({ do: "reset" })}><RotateCcw size={20} strokeWidth={2.6} aria-hidden />Reset</button></>}
      </div>
    </section>
  );
}
/** Which of both began anew or went on from one of its saves, if that is what was done last. */
const beganAnew = (before: string) => { try { const b = JSON.parse(before) as { only?: Play; did?: string }; return b.did ? b.only : undefined; } catch { return undefined; } };
/** What was done last to the save, as it says so and can be undone. */
const doneOf = (before: string) => { try { const b = JSON.parse(before) as { only?: Play; did?: string }, name = b.only && PLAYS[b.only]?.name; return b.did === "reset" ? `${name} starts from the beginning.` : b.did ? `You’re now playing save ${b.did}.` : name ? `Your ${name} save was loaded.` : "Your save was loaded."; } catch { return "Your save was loaded."; } };

export default function SettingsClient() {
  const theme = useSyncExternalStore(themeChoice.subscribe, themeChoice.get, themeChoice.first);
  const text = useSyncExternalStore(listen, kept, nothing), before = useSyncExternalStore(listen, had, nothing), savedAt = useSyncExternalStore(listen, last, nothing);
  const here = useMemo(() => (text === null ? null : (JSON.parse(text) as Record<string, string>)), [text]);
  const [file, setFile] = useState<Backup | null>(null), [says, setSays] = useState<{ text: string; bad?: true | undefined; /** In the card of that one. */ at?: Play } | null>(null), [over, setOver] = useState(false), [busy, setBusy] = useState(false);
  const pick = useRef<HTMLInputElement>(null), cards = useRef<HTMLDivElement>(null), load = useRef<HTMLButtonElement>(null), told = useRef<HTMLDivElement>(null);
  useEffect(() => { if (file) load.current?.focus(); }, [file]);
  // It may be far below the card that was pressed.
  useEffect(() => { if (says?.bad && !says.at) told.current?.scrollIntoView({ block: "nearest" }); }, [says]);

  const save = (only?: Play) => {
    const now = new Date(), name = fileName(now, only), url = URL.createObjectURL(new Blob([JSON.stringify(only ? makePart(localStorage, only, now) : makeBackup(localStorage, now))], { type: "application/json" })), a = document.createElement("a");
    a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    if (!only) try { lastSaved.set(localStorage, now.toISOString()); } catch { /* it only wouldn't be known when */ }
    dispatchEvent(new Event("storage"));
    playBook("catch");
    setSays({ text: `Your ${only ? `${PLAYS[only].name} ` : ""}save is in ${name}. Keep it somewhere safe.`, at: only });
  };
  const keep = (only: Play, slot: Slot) => {
    const fine = saveIn(localStorage, only, slot);
    dispatchEvent(new Event("storage"));
    playBook(fine ? "catch" : "wrong");
    setSays({ text: fine ? `Saved as save ${slot}.` : "There’s no room for it in this browser. Save it to a file instead.", bad: fine ? undefined : true, at: only });
  };
  const goOn = (only: Play, slot: Slot) => { const it = here && slotOf(here, only, slot); if (it) void put(it, true, slot); };
  const reset = (only: Play) => {
    if (busy) return;
    setBusy(true);
    try { sessionStorage.setItem(BEFORE, JSON.stringify({ ...makePart(localStorage, only), did: "reset" })); }
    catch { setBusy(false); playBook("wrong"); setSays({ text: `There’s no room to undo it later, so nothing was changed. Save ${PLAYS[only].name} to a file first.`, bad: true }); return; }
    startOver(localStorage, only);
    playBook("theme");
    location.reload();
  };
  const read = async (it: File | undefined) => {
    if (!it || busy) return;
    const got = it.size > MOST ? "other" : readBackup(await it.text().catch(() => ""));
    if (typeof got === "string") { playBook("wrong"); setFile(null); setSays({ text: WHY[got], bad: true }); return; }
    playBook("land"); setSays(null); setFile(got);
  };
  /** The card of the file goes over the one here, and then everything begins anew with it. */
  const put = async (it: Pick<Backup, "data" | "only">, undo: boolean, slot?: Slot) => {
    if (busy) return;
    setBusy(true);
    const old = JSON.stringify(it.only ? { ...makePart(localStorage, it.only), ...(slot ? { did: String(slot) } : {}) } : makeBackup(localStorage));
    if (!putBack(localStorage, it)) { setBusy(false); playBook("wrong"); setSays({ text: "There's no room for it in this browser. Nothing was changed.", bad: true, at: slot && it.only }); return; }
    try { if (undo) sessionStorage.setItem(BEFORE, old); else sessionStorage.removeItem(BEFORE); } catch { sessionStorage.removeItem(BEFORE); }
    playBook("theme");
    const [to, from] = [...(cards.current?.querySelectorAll("section") ?? [])].map((s) => s.getBoundingClientRect());
    if (from && !calm()) await cards.current!.querySelectorAll("section")[1].animate([{ transform: "none" }, { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px)` }], { duration: 520, easing: "cubic-bezier(.4, 0, .1, 1)", fill: "forwards" }).finished.catch(() => {});
    location.reload();
  };
  const undo = () => { const old = readBackup(before ?? ""); if (typeof old !== "string") void put(old, false); else forget(); };
  const forget = () => { sessionStorage.removeItem(BEFORE); dispatchEvent(new Event("storage")); };
  const began = before ? beganAnew(before) : undefined;
  const cancel = async () => {
    const card = cards.current?.querySelectorAll("section")[1];
    playBook("back");
    if (card && !calm()) await card.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(26px) scale(.96)" }], { duration: 190, easing: "ease-in", fill: "forwards" }).finished.catch(() => {});
    setFile(null);
  };
  const drop = { onDragOver: (e: DragEvent) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setOver(true); } }, onDragLeave: (e: DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); }, onDrop: (e: DragEvent) => { e.preventDefault(); setOver(false); void read(e.dataTransfer.files[0]); } };

  return (
    <div className={shelf.room} style={{ "--wall": "#21425c" } as CSSProperties} {...drop}>
      <RegionWall region={LAND[theme]} />
      <header className={`${shelf.bar} ${bar.bar}`}>
        <div data-keys className={`${shelf.row} ${styles.row}`}>
          <Link href="/" className={shelf.back} title="Back to menu" aria-label="Back to menu"><ArrowLeft size={22} aria-hidden /></Link>
          <h1>Settings</h1>
          <MusicButton />
        </div>
      </header>
      <main className={styles.main}>
        <h2><ItemPic of="play" size={36} />How you play</h2>
        <Modes />
        <div className={styles.plays}>{(Object.keys(PLAYS) as Play[]).map((play) => <PlayCard key={play} play={play} data={here} busy={busy} says={says?.at === play ? says.text : began === play ? doneOf(before!) : undefined} on={{ save: (slot) => (slot ? keep(play, slot) : save(play)), load: (slot) => (slot ? goOn(play, slot) : pick.current!.click()), reset: () => reset(play), undo: began === play && says?.at !== play ? undo : undefined, read: () => { if (says?.at === play) setSays(null); else forget(); } }} />)}</div>
        <h2><ItemPic of="save" size={36} />Everything together</h2>
        <div ref={cards} className={styles.cards} data-two={file ? "" : undefined} data-over={over || undefined}>
          {here ? <SaveCard title="On this device" only={file?.only} data={here} note={savedAt ? `Last backup: ${dayIn(savedAt)}` : "Not backed up yet"} /> : <section className={styles.card} aria-hidden />}
          {file && <><ArrowLeft className={styles.arrow} size={44} strokeWidth={3} aria-hidden /><SaveCard title="In the file" only={file.only} me={file.only && here ? here : undefined} data={file.data} note={file.saved ? `Saved ${dayIn(file.saved)}` : "No date"} fresh /></>}
        </div>
        {file ? (
          <div className={styles.keys}>
            <p>{file.only ? `Loading it replaces only ${PLAYS[file.only].name} on this device.` : "Loading it replaces everything on this device."}</p>
            <button ref={load} data-main disabled={busy} onClick={() => void put(file, true)}>Load this save</button>
            <button disabled={busy} onClick={() => void cancel()}>Cancel</button>
          </div>
        ) : (
          <div className={styles.keys}>
            <button data-main disabled={!here || !many} onClick={() => save()}><Download size={22} strokeWidth={2.6} aria-hidden />Save to a file</button>
            <button disabled={!here} onClick={() => pick.current!.click()}><Upload size={22} strokeWidth={2.6} aria-hidden />Load a file</button>
          </div>
        )}
        <input ref={pick} type="file" accept=".json,application/json" hidden onChange={(e) => { const it = e.target.files?.[0]; e.target.value = ""; void read(it); }} aria-label="Load a file" />
        <div ref={told} className={styles.says} role="status">
          {says && !says.at ? <p key={says.text} data-bad={says.bad}>{says.text}</p> : before && !began && !file ? <p>{doneOf(before)}<button disabled={busy} onClick={undo}><Undo2 size={18} strokeWidth={2.8} aria-hidden />Undo</button></p> : null}
        </div>
        <p className={styles.about}>Your cards, Pokémon and settings are kept in this browser only. Clearing it would lose them, and a file brings them back, on another device too. “Load a file” takes any save: of everything, of Adventure or of Creative.</p>
      </main>
    </div>
  );
}

/** The trainer card of a save, with what is in it. */
function SaveCard({ title, data, note, fresh, only, me: whose }: { title: string; data: Record<string, string>; note: string; fresh?: boolean; /** Only what is of that one. */ only?: Play; /** Where the trainer is from, when the save has none. */ me?: Record<string, string> }) {
  const { trainer } = useMemo(() => insideOf(whose ?? data), [whose, data]), counts = useMemo(() => (only ? insidePart(data, only) : insideOf(data).counts), [data, only]), players = useMemo(() => allPlayers(), []);
  const latest = trainer.journeys.at(-1), me = players.find((p) => p.name === trainer.look) ?? (latest && playersOf(undefined, latest.game)[latest.side]) ?? players[0], region = players.find((p) => p.name === me.name)?.region ?? "Kanto", some = counts.filter(([, n]) => n > 0);
  return (
    <section className={styles.card} data-fresh={fresh} aria-label={title}>
      <Land className={styles.land} region={region} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.me} src={me.image} alt="" referrerPolicy="no-referrer" />
      <div className={styles.data}>
        <h3>{only ? `${PLAYS[only].name}, ${title.toLowerCase()}` : title}</h3>
        <b>{trainer.name ?? "Trainer"}</b>
        {some.length ? <dl>{some.map(([what, n]) => <div key={what}><dt>{what}</dt><dd>{n.toLocaleString("en")}</dd></div>)}</dl> : <p>Nothing collected yet.</p>}
        <small>{note}</small>
      </div>
    </section>
  );
}
