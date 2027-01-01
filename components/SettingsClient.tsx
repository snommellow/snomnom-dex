"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type DragEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Undo2, Upload } from "lucide-react";
import { fileName, insideOf, lastSaved, makeBackup, MOST, putBack, readBackup, type Backup } from "@/lib/backup";
import { playBook } from "@/lib/bookSounds";
import { allPlayers, playersOf } from "@/lib/sizeCheck";
import { playMode, PLAYS, type Play } from "@/lib/playMode";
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
/** What was there before a file was loaded, until this tab is closed. */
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

export default function SettingsClient() {
  const theme = useSyncExternalStore(themeChoice.subscribe, themeChoice.get, themeChoice.first);
  const text = useSyncExternalStore(listen, kept, nothing), before = useSyncExternalStore(listen, had, nothing), savedAt = useSyncExternalStore(listen, last, nothing);
  const here = useMemo(() => (text === null ? null : (JSON.parse(text) as Record<string, string>)), [text]);
  const [file, setFile] = useState<Backup | null>(null), [says, setSays] = useState<{ text: string; bad?: true } | null>(null), [over, setOver] = useState(false), [busy, setBusy] = useState(false);
  const pick = useRef<HTMLInputElement>(null), cards = useRef<HTMLDivElement>(null), load = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (file) load.current?.focus(); }, [file]);

  const save = () => {
    const now = new Date(), name = fileName(now), url = URL.createObjectURL(new Blob([JSON.stringify(makeBackup(localStorage, now))], { type: "application/json" })), a = document.createElement("a");
    a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    try { lastSaved.set(localStorage, now.toISOString()); } catch { /* it only wouldn't be known when */ }
    dispatchEvent(new Event("storage"));
    playBook("catch");
    setSays({ text: `Your save is in ${name}. Keep it somewhere safe.` });
  };
  const read = async (it: File | undefined) => {
    if (!it || busy) return;
    const got = it.size > MOST ? "other" : readBackup(await it.text().catch(() => ""));
    if (typeof got === "string") { playBook("wrong"); setFile(null); setSays({ text: WHY[got], bad: true }); return; }
    playBook("land"); setSays(null); setFile(got);
  };
  /** The card of the file goes over the one here, and then everything begins anew with it. */
  const put = async (it: Pick<Backup, "data">, undo: boolean) => {
    if (busy) return;
    setBusy(true);
    const old = JSON.stringify(makeBackup(localStorage));
    if (!putBack(localStorage, it)) { setBusy(false); playBook("wrong"); setSays({ text: "There's no room for it in this browser. Nothing was changed.", bad: true }); return; }
    try { if (undo) sessionStorage.setItem(BEFORE, old); else sessionStorage.removeItem(BEFORE); } catch { sessionStorage.removeItem(BEFORE); }
    playBook("theme");
    const [to, from] = [...(cards.current?.querySelectorAll("section") ?? [])].map((s) => s.getBoundingClientRect());
    if (from && !calm()) await cards.current!.querySelectorAll("section")[1].animate([{ transform: "none" }, { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px)` }], { duration: 520, easing: "cubic-bezier(.4, 0, .1, 1)", fill: "forwards" }).finished.catch(() => {});
    location.reload();
  };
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
        <h2><ItemPic of="save" size={36} />Your save</h2>
        <div ref={cards} className={styles.cards} data-two={file ? "" : undefined} data-over={over || undefined}>
          {here ? <SaveCard title="On this device" data={here} note={savedAt ? `Last backup: ${dayIn(savedAt)}` : "Not backed up yet"} /> : <section className={styles.card} aria-hidden />}
          {file && <><ArrowLeft className={styles.arrow} size={44} strokeWidth={3} aria-hidden /><SaveCard title="In the file" data={file.data} note={file.saved ? `Saved ${dayIn(file.saved)}` : "No date"} fresh /></>}
        </div>
        {file ? (
          <div className={styles.keys}>
            <p>Loading it replaces everything on this device.</p>
            <button ref={load} data-main disabled={busy} onClick={() => void put(file, true)}>Load this save</button>
            <button disabled={busy} onClick={() => void cancel()}>Cancel</button>
          </div>
        ) : (
          <div className={styles.keys}>
            <button data-main disabled={!here || !many} onClick={save}><Download size={22} strokeWidth={2.6} aria-hidden />Save to a file</button>
            <button disabled={!here} onClick={() => pick.current!.click()}><Upload size={22} strokeWidth={2.6} aria-hidden />Load a file</button>
          </div>
        )}
        <input ref={pick} type="file" accept=".json,application/json" hidden onChange={(e) => { const it = e.target.files?.[0]; e.target.value = ""; void read(it); }} aria-label="Load a file" />
        <div className={styles.says} role="status">
          {says ? <p key={says.text} data-bad={says.bad}>{says.text}</p> : before && !file ? <p>Your save was loaded.<button disabled={busy} onClick={() => { const old = readBackup(before); if (typeof old === "string") { sessionStorage.removeItem(BEFORE); dispatchEvent(new Event("storage")); } else void put(old, false); }}><Undo2 size={18} strokeWidth={2.8} aria-hidden />Undo</button></p> : null}
        </div>
        <p className={styles.about}>Your cards, Pokémon and settings are kept in this browser only. Clearing it would lose them, and a file brings them back, on another device too.</p>
      </main>
    </div>
  );
}

/** The trainer card of a save, with what is in it. */
function SaveCard({ title, data, note, fresh }: { title: string; data: Record<string, string>; note: string; fresh?: boolean }) {
  const { trainer, counts } = useMemo(() => insideOf(data), [data]), players = useMemo(() => allPlayers(), []);
  const latest = trainer.journeys.at(-1), me = players.find((p) => p.name === trainer.look) ?? (latest && playersOf(undefined, latest.game)[latest.side]) ?? players[0], region = players.find((p) => p.name === me.name)?.region ?? "Kanto", some = counts.filter(([, n]) => n > 0);
  return (
    <section className={styles.card} data-fresh={fresh} aria-label={title}>
      <Land className={styles.land} region={region} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.me} src={me.image} alt="" referrerPolicy="no-referrer" />
      <div className={styles.data}>
        <h3>{title}</h3>
        <b>{trainer.name ?? "Trainer"}</b>
        {some.length ? <dl>{some.map(([what, n]) => <div key={what}><dt>{what}</dt><dd>{n.toLocaleString("en")}</dd></div>)}</dl> : <p>Nothing collected yet.</p>}
        <small>{note}</small>
      </div>
    </section>
  );
}
