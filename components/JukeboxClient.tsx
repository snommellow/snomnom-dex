"use client";

import { Fragment, useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type CSSProperties, type RefObject } from "react";
import Link from "next/link";
import { ArrowLeft, Pause, Play, Repeat1, SkipBack, SkipForward, Volume1, Volume2 } from "lucide-react";
import { APPS } from "@/lib/apps";
import { itemIconUrl } from "@/lib/itemIcons";
import type { Show } from "@/lib/bands";
import { homePicture, menuIcon, movingPicture } from "@/lib/menuIcons";
import { elsewhere, newestModel } from "@/lib/moving";
import { type Choices, COMPOSER, EVERY, music, NONE, type Tune, TUNES, tuneFor } from "@/lib/music";
import { goOff } from "./leave";
import JukeboxArt from "./JukeboxArt";
import { useMusic } from "./Music";
import WorldAir from "./WorldAir";
import shelf from "./Shelf.module.css";
import bar from "./CardBar.module.css";
import styles from "./JukeboxClient.module.css";

const PLACES = [{ label: "Home menu", at: "", host: 0 }, ...APPS.filter((a) => a.ready && a.href !== "/jukebox").map((a) => ({ label: a.label, at: a.href.slice(1), host: a.host }))];
const nothing: Choices = {}, clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Every tune there is, and which app plays which. */
export default function JukeboxClient({ shows }: { shows: Record<string, Show> }) {
  const { on, now } = useMusic(), chosen = useSyncExternalStore(music.subscribe, music.chosen, () => nothing);
  const again = useSyncExternalStore(music.subscribe, music.again, () => false), loud = useSyncExternalStore(music.subscribe, music.loud, () => 0.4);
  const [apps, setApps] = useState(false), [time, setTime] = useState({ at: 0, long: 0 });
  const tune = now ?? tuneFor("jukebox")!, show = shows[tune.name], room = useRef<HTMLDivElement>(null), lead = useRef<HTMLDivElement>(null), [burst, setBurst] = useState(0);
  useBeat(room, on, () => setBurst((n) => n + 1));
  useEffect(() => { const timer = setInterval(() => setTime(music.time()), 250); return () => clearInterval(timer); }, []);
  const toggle = () => { if (on) music.set(false); else music.play(tune); };
  const hear = (t: Tune) => { if (on && t === now) music.set(false); else music.play(t); };

  return (
    <div ref={room} className={`${shelf.room} ${styles.room}`} data-playing={on || undefined} style={{ "--tint": show.tint } as CSSProperties}>
      <Scene src={show.scene} />
      <div className={styles.air}><WorldAir key={tune.name} shapes={show.shapes} colors={show.colors} picture={null} speed={on ? 90 : 40} page={0} burst={burst} at={() => { const r = lead.current?.getBoundingClientRect(); return { x: r ? r.left + r.width / 2 : innerWidth / 3, y: r ? r.top + r.height / 2 : innerHeight / 2 }; }} /></div>
      <header className={`${shelf.bar} ${bar.bar}`}>
        <div data-keys className={`${shelf.row} ${styles.top}`}>
          <Link href="/" className={shelf.back} title="Back to menu" aria-label="Back to menu"><ArrowLeft size={22} aria-hidden /></Link>
          <h1>Jukebox</h1>
        </div>
      </header>

      <Stage name={tune.name} band={show.band} leadRef={lead} />

      <section className={styles.panel}>
        <div className={styles.tabs} role="group" aria-label="What to show">
          <button aria-pressed={!apps} onClick={() => apps && goOff(document.querySelector<HTMLElement>("[data-list]"), () => setApps(false))}>Tunes</button>
          <button aria-pressed={apps} onClick={() => !apps && goOff(document.querySelector<HTMLElement>("[data-list]"), () => setApps(true))}>Music for each app</button>
        </div>
        {apps ? (
          <ul data-list className={styles.list} key="apps">
            <li className={styles.app}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className={styles.icon}><img src={itemIconUrl("poke-ball")} alt="" /></span>
              <label><b>All of them</b>
                <select value={Object.keys(chosen).some((k) => k !== EVERY) ? "" : chosen[EVERY] ?? ""} onChange={(e) => music.choose(EVERY, e.target.value || undefined)}><option value="">Each its own</option><Tunes /></select></label>
            </li>
            {PLACES.map((p) => {
              const own = tuneFor(p.at, chosen);
              return (
                <li key={p.at} className={styles.app}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span className={styles.icon}><img src={p.host ? menuIcon(p.host) : itemIconUrl("town-map")} alt="" /></span>
                  <label><b>{p.label}</b><select value={own?.name ?? NONE} onChange={(e) => music.choose(p.at, e.target.value)}><Tunes /></select></label>
                  <button className={styles.hear} disabled={!own} aria-label={own ? `${on && own === now ? "Pause" : "Hear"} ${own.name}` : "No music"} onClick={() => own && hear(own)}>{on && own === now ? <Pause size={20} aria-hidden /> : <Play size={20} aria-hidden />}</button>
                </li>
              );
            })}
          </ul>
        ) : (
          <ul data-list className={styles.list} key="tunes">
            {TUNES.map((t, i) => (
              <Fragment key={t.name}>
              {TUNES[i - 1]?.pack.name !== t.pack.name && <li className={styles.kind}><h2>{t.pack.name}</h2></li>}
              <li>
                <button className={styles.tune} aria-pressed={on && t === now} data-here={t === now || undefined} onClick={() => hear(t)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={shows[t.name].cover} alt="" loading="lazy" referrerPolicy="no-referrer" />
                  <span><b>{t.name}</b>{t.place}</span>
                  {on && t === now ? <Pause size={22} aria-hidden /> : <Play size={22} aria-hidden />}
                </button>
              </li>
              </Fragment>
            ))}
            <li className={styles.by}>All by {COMPOSER}, who gave them away for free (CC0). They play from <a href="https://archive.org/search?query=creator%3A%22Juhani+Junkala%22" target="_blank" rel="noreferrer">the Internet Archive</a>.</li>
          </ul>
        )}
      </section>

      <section className={styles.player} aria-label="Player">
        <div className={styles.title}><span className={styles.bars} aria-hidden>{Array.from({ length: BARS }, (_, i) => <i key={i} data-bar />)}</span><p><b>{tune.name}</b>{COMPOSER}</p></div>
        <div className={styles.keys}>
          <button onClick={() => music.skip(-1)} aria-label="The one before"><SkipBack size={22} aria-hidden /></button>
          <button className={styles.play} onClick={toggle} aria-label={on ? "Pause" : "Play"}>{on ? <Pause size={28} aria-hidden /> : <Play size={28} aria-hidden />}</button>
          <button onClick={() => music.skip(1)} aria-label="The next one"><SkipForward size={22} aria-hidden /></button>
          <button aria-pressed={again} onClick={() => music.repeat(!again)} aria-label="Play this one again and again" title="Play this one again and again"><Repeat1 size={22} aria-hidden /></button>
        </div>
        <label className={styles.time}><span>{clock(time.at)}</span><input type="range" aria-label="Where in the tune" min={0} max={time.long || 1} step={0.1} value={Math.min(time.at, time.long || 1)} disabled={!time.long} style={{ "--much": `${time.long ? (time.at / time.long) * 100 : 0}%` } as CSSProperties} onChange={(e) => { const to = Number(e.target.value); music.seek(to); setTime({ ...time, at: to }); }} /><span>{time.long ? clock(time.long) : ""}</span></label>
        <label className={styles.loud}>{loud < 0.4 ? <Volume1 size={22} aria-hidden /> : <Volume2 size={22} aria-hidden />}<input type="range" aria-label="How loud" min={0} max={1} step={0.05} value={loud} style={{ "--much": `${loud * 100}%` } as CSSProperties} onChange={(e) => music.volume(Number(e.target.value))} /></label>
      </section>
    </div>
  );
}
const Tunes = () => <>{TUNES.map((t) => <option key={t.name} value={t.name}>{t.name}</option>)}<option value={NONE}>No music</option></>;

/** The place the tune is of. The next one fades in over it. */
function Scene({ src }: { src?: string }) {
  const [[now, before], setShown] = useState<[string | undefined, string | undefined]>([src, undefined]);
  if (src !== now) setShown([src, now]);
  return (
    <div className={styles.scene} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {[before, now].map((s, i) => s && <img key={s} src={s} alt="" referrerPolicy="no-referrer" data-new={(i === 1 && !!before) || undefined} />)}
    </div>
  );
}
/** Those who play it. The next band comes on while the last one goes off. */
function Stage({ name, band, leadRef }: { name: string; band: Show["band"]; leadRef: RefObject<HTMLDivElement | null> }) {
  const [[now, before], setShown] = useState<[{ name: string; band: Show["band"] }, { name: string; band: Show["band"] } | undefined]>([{ name, band }, undefined]);
  if (name !== now.name) setShown([{ name, band }, now]);
  return (
    <div className={styles.stage} aria-hidden>
      <div className={styles.box}><JukeboxArt /></div>
      {[before, now].map((b, i) => b && (
        <div key={b.name} ref={i ? leadRef : undefined} className={styles.band} data-off={!i || undefined} onAnimationEnd={(e) => { if (!i && e.target === e.currentTarget) setShown(([is]) => [is, undefined]); }}>
          {b.band.map((d, n) => <Dancer key={d.id} id={d.id} tall={d.tall} n={n} />)}
        </div>
      ))}
    </div>
  );
}
function Dancer({ id, tall, n }: { id: number; tall: number; n: number }) {
  const model = newestModel(String(id)), pictures = [model, model && elsewhere(model), movingPicture(`${id}.ogg`), homePicture(id)].filter((p): p is string => !!p), [bad, setBad] = useState(0);
  // eslint-disable-next-line @next/next/no-img-element
  return <span className={styles.dancer} data-n={n} style={{ "--tall": tall, "--n": n } as CSSProperties}><img src={pictures[Math.min(bad, pictures.length - 1)]} alt="" onError={() => setBad((b) => Math.min(b + 1, pictures.length - 1))} /></span>;
}

const BARS = 14;
/** They dance to what is really heard: the one in front to the low notes, the others to the higher ones. The fuller those are, the further
 * they go, but always in one flowing move: nothing here may jump, not when the music starts or stops either. */
function useBeat(roomRef: RefObject<HTMLDivElement | null>, on: boolean, onBang: () => void) {
  const bang = useEffectEvent(onBang), playing = useEffectEvent(() => on);
  useEffect(() => {
    const room = roomRef.current;
    if (!room || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bars = [...room.querySelectorAll<HTMLElement>("[data-bar]")], tall = bars.map(() => 0), far = [0, 0, 0], usual = [0, 0, 0];
    let frame = 0, last = 0, turn = 0, banged = 0;
    const step = (t: number) => {
      frame = requestAnimationFrame(step);
      const s = Math.min(.05, (t - (last || t)) / 1000), plays = playing(), heard = plays ? music.bars(BARS) : undefined;
      last = t;
      if (!plays && far.every((f) => f < .002) && tall.every((h) => h < .002)) return;
      turn += s * Math.PI * 2 * .8;
      bars.forEach((b, i) => { tall[i] += ((heard?.[i] ?? 0) - tall[i]) * (1 - Math.exp(-s / .06)); b.style.scale = `1 ${Math.max(.08, tall[i]).toFixed(3)}`; });
      [[0, 4], [4, 9], [9, BARS]].forEach(([from, to], i) => {
        const level = heard ? heard.slice(from, to).reduce((a, b) => a + b, 0) / (to - from) : 0, out = level - usual[i];
        usual[i] += out * (1 - Math.exp(-s / .5));
        // Where the page can't hear it, they go along anyway.
        far[i] += ((plays ? (heard ? Math.min(1, .25 + level) : .5) : 0) - far[i]) * (1 - Math.exp(-s / .7));
        const at = turn + i * 2.1;
        room.style.setProperty(`--up${i}`, (far[i] * (.5 - .5 * Math.cos(at * 2))).toFixed(4));
        room.style.setProperty(`--lean${i}`, (far[i] * Math.sin(at)).toFixed(4));
        if (!i && out > .14 && t - banged > 5000) { banged = t; bang(); }
      });
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [roomRef]);
}
