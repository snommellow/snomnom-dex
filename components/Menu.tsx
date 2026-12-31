"use client";

import { useRef, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { Settings } from "lucide-react";
import { APPS, dayOf, pokemonOfTheDay } from "@/lib/apps";
import { cared } from "@/lib/care";
import { caughtIn } from "@/lib/caught";
import { dexRegionOf } from "@/lib/dexRegions";
import { trainerCard } from "@/lib/journey";
import { homePicture, menuIcon } from "@/lib/menuIcons";
import { Land } from "./Land";
import { TUNES } from "@/lib/music";
import { THEMES, themeChoice, type Theme } from "@/lib/theme";
import { cryUrl } from "@/lib/typeWorlds";
import { Ball, useCaught } from "./Caught";
import { useBinder } from "./Owned";
import ModeStart from "./ModeStart";
import Phone from "./Phone";
import RegionWall from "./RegionWall";
import { MusicButton } from "./Music";
import styles from "./Menu.module.css";

// Where each phone is from.
export const LAND: Record<Theme, string> = { default: "Kanto", snom: "Crown Tundra", rotom: "Paldea" };
const VOICE: Partial<Record<Theme, number>> = { snom: 872, rotom: 479 };

const clock = {
  subscribe: (listener: () => void) => { const t = setInterval(listener, 1000); return () => clearInterval(t); },
  minute: () => Math.floor(Date.now() / 60_000),
  none: () => 0,
};

/** The home screen: today's Pokémon, and an app for every section. */
export default function Menu({ names, trainers, sets }: { names: string[]; trainers: number; sets: number }) {
  const theme = useSyncExternalStore(themeChoice.subscribe, themeChoice.get, themeChoice.first);
  const minute = useSyncExternalStore(clock.subscribe, clock.minute, clock.none), time = minute ? new Date(minute * 60_000) : null;
  const caught = caughtIn(useCaught(), "").size, friends = Object.keys(useSyncExternalStore(cared.subscribe, cared.get, cared.none)).length;
  const games = useSyncExternalStore(trainerCard.subscribe, () => trainerCard.get().journeys.length, clock.none);
  const cards = Object.keys(useBinder()).length;
  const today = time && pokemonOfTheDay(dayOf(time), names.length);
  const phone = useRef<HTMLDivElement>(null);

  function poke() {
    const voice = VOICE[theme];
    if (!voice) return;
    const cry = new Audio(cryUrl(null, voice));
    cry.volume = 0.4;
    cry.play().catch(() => {});
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    phone.current?.animate(theme === "rotom"
      ? [{ rotate: "0deg" }, { rotate: "-1.6deg" }, { rotate: "1.6deg" }, { rotate: "-1deg" }, { rotate: "0deg" }]
      : [{ translate: "0 0" }, { translate: "0 7px" }, { translate: "0 0" }], { duration: 420, easing: "ease-in-out" });
  }

  const under: Record<string, ReactNode> = {
    "/pokedex": caught ? <><Ball full />{caught} of {names.length} caught</> : `${names.length} Pokémon`,
    "/trainers": `${trainers} trainers`,
    "/journey": games ? `${games} ${games === 1 ? "game" : "games"}` : "Games you played",
    "/tcg": `${sets} sets`,
    "/binder": cards ? `${cards} ${cards === 1 ? "card" : "cards"}` : "Cards you own",
    "/my-pokemon": caught ? `${caught} caught` : "Your boxes",
    "/day-care": friends ? `${friends} looked after` : "Pet and feed",
    "/who-is-that": "Guess who it is",
    "/jukebox": `${TUNES.length} tunes`,
    "/themes": THEMES.find((t) => t.key === theme)!.name,
  };
  return (
    <div className={styles.room}>
      <RegionWall region={LAND[theme]} />
      <ModeStart />
      <main ref={phone} className={styles.hand} data-theme={theme}>
        <Phone theme={theme} onPoke={VOICE[theme] ? poke : undefined}>
          <div className={styles.home}>
            <header>
              <h1>Snomnom Dex</h1>
              <MusicButton className={styles.music} named />
              <Link href="/settings" className={styles.gear} title="Settings and backup" aria-label="Settings and backup"><Settings size={20} strokeWidth={2.4} aria-hidden /></Link>
              <time dateTime={time?.toISOString()}>{time?.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</time>
            </header>
            {today ? (
              <Link key={today} href={`/pokedex#${today}`} className={styles.today}>
                { }
                <Land className={styles.land} region={dexRegionOf(today).name} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={styles.star} src={homePicture(today)} alt="" />
                <span>Pokémon of the day<b style={{ "--n": Math.max(8, names[today - 1].length) } as CSSProperties}>{names[today - 1]}</b></span>
              </Link>
            ) : <div className={styles.today} />}
            <nav aria-label="Sections">
              <ul className={styles.apps}>
                {APPS.filter((a) => a.ready && a.href !== "/settings").map((a) => (
                  <li key={a.href}>
                    <Link href={a.href} style={{ "--app": a.color } as CSSProperties} data-wide={a.wide} data-who={a.href === "/who-is-that" || undefined}>
                      <span><b>{a.label}</b><small>{under[a.href]}</small></span>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={homePicture(a.host)} alt="" />
                    </Link>
                  </li>
                ))}
              </ul>
              <h2>Coming soon</h2>
              <ul className={styles.soon}>
                {APPS.filter((a) => !a.ready).map((a) => (
                  <li key={a.href}>
                    <Link href={a.href} style={{ "--app": a.color } as CSSProperties}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <i><img src={menuIcon(a.host)} alt="" /></i>{a.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </Phone>
      </main>
    </div>
  );
}
