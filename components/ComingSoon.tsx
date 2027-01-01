import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { APPS } from "@/lib/apps";
import { gameFont } from "@/lib/bookFont";
import { homePicture } from "@/lib/menuIcons";
import RegionWall from "./RegionWall";
import shelf from "./Shelf.module.css";
import bar from "./CardBar.module.css";
import { MusicButton } from "./Music";
import styles from "./ComingSoon.module.css";

/** A section that isn't there yet. */
export default function ComingSoon({ href }: { href: string }) {
  const app = APPS.find((a) => a.href === href)!;
  return (
    <div className={gameFont.variable}>
      <div className={shelf.room} style={{ "--wall": "#21425c" } as CSSProperties}>
        <RegionWall region="Kanto" />
        <header className={`${shelf.bar} ${bar.bar}`}>
          <div data-keys className={shelf.row}>
            <Link href="/" className={shelf.back} title="Back to menu" aria-label="Back to menu"><ArrowLeft size={22} aria-hidden /></Link>
            <h1>{app.label}</h1>
            <MusicButton />
          </div>
        </header>
        <main className={styles.main}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={homePicture(app.host)} alt="" />
          <p><b>Coming soon</b>This page isn&apos;t built yet.</p>
          <Link href="/">Back to menu</Link>
        </main>
      </div>
    </div>
  );
}
