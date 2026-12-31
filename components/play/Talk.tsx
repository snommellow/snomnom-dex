"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, X } from "lucide-react";
import { NATURE_NAME } from "@/lib/characterLines";
import { itemIconUrl } from "@/lib/itemIcons";
import { portraitOf, type Mood } from "@/lib/portraits";
import { type About, type Game, GAMES, type Trick, TRICKS } from "./games";
import styles from "./Talk.module.css";

/** Its face, as in Mystery Dungeon. Whoever nobody has drawn one of yet is there with the picture from the menu. */
export function Face({ of, icon, mood = "Normal", small }: { of: string; icon: string; mood?: Mood; small?: boolean }) {
  const drawn = portraitOf(of, mood), [gone, setGone] = useState<string[]>([]), src = [drawn?.src, portraitOf(of)?.src].find((s) => s && !gone.includes(s));
  return (
    <span className={styles.face} data-small={small || undefined} data-icon={src ? undefined : ""}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src ?? icon} alt="" draggable={false} onError={() => { if (src) setGone([...gone, src]); }} />
    </span>
  );
}

/** What somebody has to say, with its face next to it. */
export const Line = ({ line, face }: { line: string; face?: { key: string; icon: string; mood: Mood } }) => (
  <div className={styles.line}>{face && <Face key={face.key} of={face.key} icon={face.icon} mood={face.mood} small />}<p>{line}</p></div>
);

/** The one that was tapped: its face, what it says or is up to, and under one button each the rest. */
export function Talk({ of, about, line, friends, foot, children, docked, onTrick, onGame, onClose }: { of: string; about: About; line?: string; friends?: ReactNode; onTrick: (what: Trick) => void; /** Without it there is no such button. */ onGame?: (what: Game) => void; foot: ReactNode; children?: ReactNode; /** It stands on the buttons of the mode, and folds away into them. */ docked?: boolean; onClose: () => void }) {
  const [open, setOpen] = useState<string | null>(null), by = portraitOf(of)?.by, all: Record<string, ReactNode> = {
    Tricks: (Object.keys(TRICKS) as Trick[]).map((t) => <button key={t} onClick={() => onTrick(t)}>{TRICKS[t]}</button>),
    ...(onGame && { Games: (Object.keys(GAMES) as Game[]).map((g) => <button key={g} onClick={() => onGame(g)}>{GAMES[g]}</button>) }),
    ...(friends ? { Friends: friends } : {}),
    About: (
      <div className={styles.about}>
        {about.dex && <q>{about.dex}</q>}
        <dl>
          <div><dt>Loves</dt><dd>{about.loves ? <><Berry of={about.loves} />{about.loves} berries</> : "every berry"}</dd></div>
          {about.leaves && <div><dt>Spits out</dt><dd><Berry of={about.leaves} />{about.leaves} berries</dd></div>}
          {about.ties.map((t) => <div key={t.word}><dt>{t.word}</dt><dd>{t.names.join(", ")}</dd></div>)}
          <div><dt>Size</dt><dd>{about.heightM} m{about.weightKg ? `, ${about.weightKg} kg` : ""}</dd></div>
        </dl>
        {by && <small>Portrait by {by.length ? by.join(", ") : "the fans"} at <a href="https://sprites.pmdcollab.org/" target="_blank" rel="noreferrer">PMD Sprite Collab</a> (<a href="https://creativecommons.org/licenses/by-nc/4.0/" target="_blank" rel="noreferrer">CC BY-NC</a>)</small>}
        {about.drawn && <small>Its steps by {about.drawn.by.join(", ") || "the fans"}{about.drawn.here ? <>, from <a href="https://github.com/rh-hideout/pokeemerald-expansion" target="_blank" rel="noreferrer">pokeemerald-expansion</a></> : <> at <a href="https://sprites.pmdcollab.org/" target="_blank" rel="noreferrer">PMD Sprite Collab</a> (<a href="https://creativecommons.org/licenses/by-nc/4.0/" target="_blank" rel="noreferrer">CC BY-NC</a>)</>}</small>}
      </div>
    ),
  };
  return (
    <section className={styles.talk} data-docked={docked || undefined} aria-label={about.name}>
      <header>
        <Face key={of} of={of} icon={about.icon} mood={about.mood} />
        <div>
          <h2>{about.name}<span>{NATURE_NAME[about.nature]}</span></h2>
          <p>{line ?? <>{about.doing}.{about.why && <em> {about.why}</em>}</>}</p>
        </div>
        <button className={styles.close} onClick={onClose} aria-label={docked ? "Fold away" : "Close"} title={docked ? "Fold away" : undefined}>{docked ? <ChevronDown size={22} aria-hidden /> : <X size={20} aria-hidden />}</button>
      </header>
      {children}
      {open && all[open] && <div className={styles.part} key={open}>{all[open]}</div>}
      <footer>
        {Object.keys(all).map((name) => <button key={name} aria-expanded={open === name} onClick={() => setOpen(open === name ? null : name)}>{name}</button>)}
        {foot}
      </footer>
    </section>
  );
}
// eslint-disable-next-line @next/next/no-img-element
const Berry = ({ of }: { of: string }) => <img src={itemIconUrl(`${of}-berry`)} alt="" width={26} height={26} draggable={false} />;
