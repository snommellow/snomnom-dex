"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, ChevronDown } from "lucide-react";
import { GAME_DEXES, dexSize, type GameDex } from "@/lib/gameDexes";
import { caughtIn } from "@/lib/caught";
import { homePicture } from "@/lib/menuIcons";
import { goodbye } from "./leave";
import { Ball, useCaught } from "./Caught";
import styles from "./DexSwitch.module.css";

const paint = (dex: GameDex) => ({ "--c1": dex.color, "--c2": dex.second }) as CSSProperties;

/** The name of the page, which is also how you change to the Pokédex of another game. */
export default function DexSwitch({ dex, total, onChange }: { dex: GameDex | null; total: number; onChange: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const caught = useCaught();
  const tally = (code: string) => { const n = caughtIn(caught, code).size; return n > 0 && <em aria-label={`${n} caught`}><Ball full />{n}</em>; };

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const choose = (code: string) => {
    setOpen(false);
    ref.current?.querySelector("button")?.focus({ preventScroll: true });
    onChange(code);
  };

  return (
    <div ref={ref} className={styles.wrap} onKeyDown={(e) => { if (e.key === "Escape" && open) { setOpen(false); ref.current?.querySelector("button")?.focus(); } }}>
      <h1>
        <button className={styles.title} aria-expanded={open} onClick={() => setOpen(!open)} title="Change Pokédex">
          <span>Snomnom</span>
          {dex && <b key={dex.code} style={paint(dex)}>{dex.code}</b>}
          <span>Dex</span>
          <ChevronDown size={20} aria-hidden />
        </button>
      </h1>
      {open && (
        <div ref={goodbye} className={styles.menu} role="group" aria-label="Pokédex">
          <button className={styles.all} aria-pressed={!dex} onClick={() => choose("")}>
            <strong>National</strong><span>Every game<small>{total} Pokémon</small></span>{tally("")}{!dex && <Check size={20} aria-hidden />}
          </button>
          {([["Main games", GAME_DEXES.filter((d) => !d.national)], ["Spin-offs", GAME_DEXES.filter((d) => d.national)]] as const).map(([name, dexes]) => (
            <section key={name} aria-label={name}>
              <h2>{name}</h2>
              {dexes.map((d) => (
                <button key={d.code} aria-pressed={d === dex} style={paint(d)} onClick={() => choose(d.code)}>
                  <strong>{d.code}</strong>
                  <span>{d.games}<small>{d.parts.length > 1 ? d.parts.map((p) => p.name.replace(/ Kalos$/, "")).join(", ") : `${dexSize(d.parts[0])} Pokémon`}</small></span>
                  {tally(d.code)}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {d === dex ? <Check size={20} aria-hidden /> : <img src={homePicture(d.face)} alt="" />}
                </button>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
