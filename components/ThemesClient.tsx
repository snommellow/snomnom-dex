"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { APPS } from "@/lib/apps";
import { playBook } from "@/lib/bookSounds";
import { menuIcon } from "@/lib/menuIcons";
import { THEMES, themeChoice } from "@/lib/theme";
import { LAND } from "./Menu";
import Phone from "./Phone";
import RegionWall from "./RegionWall";
import shelf from "./Shelf.module.css";
import bar from "./CardBar.module.css";
import { MusicButton } from "./Music";
import styles from "./ThemesClient.module.css";

export default function ThemesClient() {
  const theme = useSyncExternalStore(themeChoice.subscribe, themeChoice.get, themeChoice.first);
  return (
    <div className={shelf.room} style={{ "--wall": "#21425c" } as CSSProperties}>
      <RegionWall region={LAND[theme]} />
      <header className={`${shelf.bar} ${bar.bar}`}>
        <div data-keys className={`${shelf.row} ${styles.row}`}>
          <Link href="/" className={shelf.back} title="Back to menu" aria-label="Back to menu"><ArrowLeft size={22} aria-hidden /></Link>
          <h1>Themes</h1>
          <MusicButton />
        </div>
      </header>
      <main className={styles.main} role="radiogroup" aria-label="Theme">
        {THEMES.map((t) => (
          <button key={t.key} role="radio" aria-checked={t.key === theme} onClick={() => { themeChoice.set(t.key); playBook("theme"); }}>
            <span className={styles.phone} aria-hidden>
              <Phone theme={t.key}>
                <span className={styles.apps}>
                  {APPS.slice(0, 8).map((a) => (
                    <i key={a.href} style={{ background: a.color }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={menuIcon(a.host)} alt="" />
                    </i>
                  ))}
                </span>
              </Phone>
            </span>
            <span className={styles.name}><b>{t.name}</b><small>{t.says}</small>{t.key === theme && <em><Check size={20} strokeWidth={3} aria-hidden />In use</em>}</span>
          </button>
        ))}
      </main>
    </div>
  );
}
