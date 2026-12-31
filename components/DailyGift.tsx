"use client";

// The gifts of the day: a pack one picks, and one that comes as it likes.
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Search, X } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { giftLeft, giftTaken, surpriseOf, type Gift } from "@/lib/gift";
import { dayName, dayNumber, luck } from "@/lib/market";
import { homePicture } from "@/lib/menuIcons";
import { everyPack, type SetFace } from "@/lib/tcgSets";
import { wallet } from "@/lib/wallet";
import { goOff, leave } from "./leave";
import { onePack, Pack } from "./TcgParts";
import { useWallet } from "./useWallet";
import styles from "./DailyGift.module.css";

/** `onOpen` lays that pack of that set in one's hand; it is gone from here once it is torn. */
export default function DailyGift({ sets, onOpen, onClose }: { sets: SetFace[]; onOpen: (set: SetFace, pack: number, onTorn: () => void) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), room = useRef<HTMLDivElement>(null), w = useWallet(), [today] = useState(dayName), [day] = useState(() => dayNumber());
  const [view, setView] = useState<"all" | "pick" | "shown">("all"), [query, setQuery] = useState("");
  const packs = useMemo(() => sets.filter((s) => s.opens && s.packs.length).toSorted((a, b) => b.day.localeCompare(a.day)), [sets]);
  const surprise = useMemo(() => surpriseOf(packs.map((s) => ({ id: s.id, set: s, coins: s.price ?? 2500, real: s.real?.price })), day), [packs, day]);
  // Those of the app differ in what is in them, the others only in their picture.
  const choice = useMemo(() => { const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean); return packs.filter((s) => words.every((x) => s.name.toLowerCase().includes(x))).flatMap((s) => (s.series === "tcgp" ? s.packs.map((_, pack) => ({ s, pack })) : [{ s, pack: 0 }])); }, [packs, query]);
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close(); }, []);
  const shut = () => leave(ref.current, onClose, room.current);
  const show = (next: typeof view) => goOff(room.current?.firstElementChild as HTMLElement, () => { setView(next); requestAnimationFrame(() => { if (!matchMedia("(prefers-reduced-motion: reduce)").matches) room.current?.firstElementChild?.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.2, .8, .3, 1)" }); }); });
  const open = (set: SetFace, pack: number, which: Gift) => { playBook("packUp"); leave(ref.current, () => { onClose(); onOpen(set, pack, () => wallet.set(giftTaken(wallet.get(), today, which))); }, room.current); };
  const pick = giftLeft(w, today, "pick"), other = giftLeft(w, today, "surprise"), it = surprise?.pack.set, nth = it ? Math.floor(luck(`which ${day}`) * everyPack(it).packs.length) : 0;
  return (
    <dialog ref={ref} className={styles.gift} aria-label="Daily gift" onCancel={(e) => { e.preventDefault(); if (view === "pick") show("all"); else shut(); }} onClick={(e) => { if (e.target === ref.current) shut(); }}>
      <div ref={room} className={styles.room} data-view={view}>
        {view === "pick" ? (
          <section key="pick" className={styles.pick}>
            <header>
              <button onClick={() => { playBook("tick"); show("all"); }} aria-label="Back to the gifts"><ArrowLeft size={22} aria-hidden /></button>
              <h2>Pick a pack</h2>
              <div><Search size={20} aria-hidden /><input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name of a set" aria-label="Search the packs" /></div>
            </header>
            {choice.length ? <ul>{choice.map(({ s, pack }) => <li key={`${s.id} ${pack}`}><button onClick={() => open(s, pack, "pick")} aria-label={`${s.name}${s.series === "tcgp" && s.packs.length > 1 ? `, pack ${pack + 1}` : ""}`}><Pack set={onePack(everyPack(s), pack)} /><span>{s.name}</span></button></li>)}</ul> : <p>No set is called that.</p>}
          </section>
        ) : (
          <section key="all" className={styles.all}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.host} src={homePicture(225)} alt="" />
            <h2>Today’s gifts</h2>
            <ul>
              <li data-done={!pick || undefined}>
                <div className={styles.fan} aria-hidden>{packs.slice(0, 3).map((s) => <Pack key={s.id} set={onePack(everyPack(s), 0)} eager />)}</div>
                <h3>A pack you pick</h3>
                <button disabled={!pick} onClick={() => { playBook("menu"); show("pick"); }}>{pick ? "Pick a pack" : "Opened"}</button>
              </li>
              <li data-done={!other || undefined}>
                <div className={styles.fan} data-hidden={(other && view !== "shown") || undefined} aria-hidden>{it && <Pack set={onePack(everyPack(it), nth)} eager />}{other && view !== "shown" && <b>?</b>}</div>
                <h3>{other && view !== "shown" ? "A surprise pack" : it?.name}</h3>
                {view === "shown" && surprise && surprise.oneIn > 1 && <p>Comes up 1 day in {surprise.oneIn.toLocaleString("en-US")}</p>}
                <button disabled={!other || !it} onClick={() => { if (view === "shown") return open(it!, nth, "surprise"); playBook("catch"); setView("shown"); }}>{!other ? "Opened" : view === "shown" ? "Open it" : "See what it is"}</button>
              </li>
            </ul>
            {!pick && !other && <p className={styles.over}>That was all for today. Come back tomorrow.</p>}
          </section>
        )}
      </div>
      <button className={styles.close} onClick={shut} aria-label="Close"><X size={24} aria-hidden /></button>
    </dialog>
  );
}
