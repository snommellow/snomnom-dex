"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { SERIES, seriesFor, stillUrl, trainersFor, type AdventureFile, type Episode, type Still } from "@/lib/adventures";
import { gameOf } from "@/lib/games";
import { closeUp, type Photo } from "@/lib/sceneArt";
import styles from "./AdventurePage.module.css";

/** What is on the screen: an episode, or one of its partners. Nothing picked yet: what suits the open Pokédex. */
export interface AdventurePick { series?: string; episode?: string; partner?: string }
export const FIRST_ADVENTURE: AdventurePick = {};

interface Props {
  adventure: AdventureFile;
  name: string;
  // The form that is open, whose trainers these are.
  called?: string;
  // A form that has no episodes of its own: its picture comes first, then those of the Pokémon it is a form of.
  self?: { name: string; photo: Photo };
  // The game whose Pokédex is open, or the one picked in the book. Only its trainers are shown then.
  game?: string;
  ground: ReactNode;
  pick: AdventurePick;
  onPick: (pick: AdventurePick) => void;
  twoPages: boolean;
}

/** What it did on television on the left; whom it belongs to on the right. */
export function adventurePages(props: Props): [ReactNode, ReactNode] {
  const left = <Television key="tv" {...props} />, right = <Company key="company" {...props} />;
  return props.twoPages ? [left, right] : [null, <div key="both" className={styles.both}>{left}{right}</div>];
}

function Picture({ still, alt = "", big }: { still: Still; alt?: string; big?: boolean }) {
  const [state, setState] = useState<"small" | "full" | "gone">("small");
  const [tall, setTall] = useState(false);
  if (state === "gone") return null;
  const url = stillUrl(still, state === "full");
  return (
    <>
      {/* A poster doesn't fill a wide screen: it stands in front of itself. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {big && tall && <img src={url} alt="" className={styles.behind} referrerPolicy="no-referrer" />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={alt} loading={big ? undefined : "lazy"} referrerPolicy="no-referrer" data-tall={tall || undefined}
        onLoad={(e) => setTall(e.currentTarget.naturalHeight > e.currentTarget.naturalWidth)}
        onError={() => setState(state === "small" && still[1] > 800 ? "full" : "gone")} />
    </>
  );
}

const nameOf = (code: string) => SERIES.find((s) => s.code === code)!;
const channel = (code: string) => nameOf(code).region ?? nameOf(code).name;

function Television({ adventure, name, self, game, ground, pick, onPick }: Props) {
  const { episodes, partners } = adventure;
  if (!episodes.length) {
    return (
      <section className={styles.tv}>
        <div className={styles.stage}><div className={styles.ground}>{ground}</div><p className={styles.none}>{name} hasn&apos;t had an episode to itself yet.</p></div>
      </section>
    );
  }
  const home = gameOf(game)?.regions[0];
  const series = SERIES.find((s) => s.code === pick.series && episodes.some((e) => e.series === s.code))?.code ?? seriesFor(episodes, home) ?? episodes[0].series;
  const shown = episodes.filter((e) => e.series === series), partner = partners.find((p) => p.name === pick.partner);
  const episode: Episode = shown.find((e) => e.code === pick.episode) ?? shown[0];
  const still = partner?.still ?? episode.still, own = !partner && !pick.episode && !pick.series ? self : undefined;
  return (
    <section className={styles.tv}>
      <div className={styles.stage}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {own ? <div key="self" className={styles.picture}><img src={own.photo.url} alt={own.name} style={closeUp(own.photo)} referrerPolicy="no-referrer" /></div> : <div key={still[0]} className={styles.picture}><Picture still={still} alt={partner ? `${partner.name} and ${name}` : `${name} in ${episode.title}`} big /></div>}
        {!own && !partner && episode.star && <span className={styles.star}>Star of the {series === "MS" ? "film" : "episode"}</span>}
      </div>
      <p className={styles.caption} aria-live="polite">
        {own ? <><b>{own.name}</b><span>Its episodes as {name} are below</span></> : partner ? <b>{partner.name}&apos;s {name}</b> : <><b>{episode.title}</b><span>{series === "MS" ? "Film" : series === "TB" ? "Pokémon" : `Pokémon ${nameOf(series).name}`}, {episode.year}</span></>}
      </p>
      {(shown.length > 1 || self) && <ul className={styles.reel}>
        {self && (
          <li>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <button aria-pressed={!!own} aria-label={self.name} title={self.name} onClick={() => onPick(FIRST_ADVENTURE)}><img src={self.photo.url} alt="" style={closeUp(self.photo)} referrerPolicy="no-referrer" /></button>
          </li>
        )}
        {shown.map((e) => (
          <li key={e.code}>
            <button aria-pressed={!own && !partner && e === episode} aria-label={`${e.title}, ${e.year}`} title={e.title} onClick={() => onPick({ series, episode: e.code })}><Picture still={e.still} /></button>
          </li>
        ))}
      </ul>}
      <div className={styles.channels} role="group" aria-label="Where it was shown">
        {SERIES.filter((s) => episodes.some((e) => e.series === s.code)).map((s) => (
          <button key={s.code} aria-pressed={!own && s.code === series} title={s.name} onClick={() => onPick({ series: s.code })}>{channel(s.code)}</button>
        ))}
      </div>
    </section>
  );
}

function Company({ adventure, name, called = name, self, game, pick, onPick }: Props) {
  const { partners } = adventure, trainers = trainersFor(adventure.trainers, game), which = gameOf(game)?.name;
  return (
    <section className={styles.company}>
      {partners.length > 0 && (
        <div>
          <h4>In the anime{self && `, as ${name}`}</h4>
          <ul className={styles.partners} data-n={partners.length < 3 ? partners.length : undefined}>
            {partners.map((p) => (
              <li key={p.name}>
                <button aria-pressed={pick.partner === p.name} onClick={() => onPick(pick.partner === p.name ? { ...pick, partner: undefined } : { ...pick, partner: p.name })}>
                  <span><Picture still={p.still} /></span><b>{p.name}</b>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div>
        <h4>{which ? `In ${which}` : "In the games"}</h4>
        {trainers.length ? (
          <ul className={styles.trainers} data-big={trainers.length < 4 || undefined}>
            {trainers.map((t) => (
              <li key={t.name} data-ace={t.ace || undefined} title={t.artist && `Sprite by ${t.artist}`}>
                <Link href={`/trainers#${encodeURIComponent(t.name)}`} aria-label={`Open the book of ${t.name}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={t.image} alt="" width={80} height={80} loading="lazy" referrerPolicy="no-referrer" data-sprite={!!t.box || undefined} />
                  <p><b>{t.name}</b><span>Lv. {t.level}{t.ace && <em>Ace</em>}</span>{!game && <small>{gameOf(t.game)!.name}</small>}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className={styles.nobody}>{which ? `We found no famous trainer with ${called} there.` : `We found no famous trainer with ${called}.`}</p>}
      </div>
    </section>
  );
}
