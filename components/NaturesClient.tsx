"use client";

// The Natures app: a Pokémon that behaves by its nature, the five berries it likes or spits out, and what the nature does to its stats.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Search, Shuffle, X } from "lucide-react";
import { playBook } from "@/lib/bookSounds";
import { itemIconUrl } from "@/lib/itemIcons";
import { homePicture, iconOfLook, menuIcon } from "@/lib/menuIcons";
import { clipUrl } from "@/lib/moveClips";
import { ABOUT, atFifty, effectLine, EVEN, foodLine, MANNERS, mintOf, natureOf, NATURES, STATS, suits, TABS, tabOf, tasteOf, timesOf, TOXEL, toxtricityOf, type Nature, type Stat, type StatBook } from "@/lib/natureDex";
import { sceneUrl } from "@/lib/places";
import { portraitOf, type Mood } from "@/lib/portraits";
import { TYPE_COLOR } from "@/lib/typeColors";
import { fieldOf, type Fighter } from "@/lib/typeMatch";
import { bookOf, cryOf, Plate, wait } from "./BattleParts";
import Creature from "./Creature";
import GameText from "./GameText";
import { goodbye } from "./leave";
import { behave, chew } from "./manners";
import { Tile } from "./MovesClient";
import { MusicButton } from "./Music";
import { playCry } from "./play/cries";
import { Face } from "./play/Talk";
import { calm } from "./ready";
import { Choice, goHash, Rail, useHash } from "./TypeParts";
import shelf from "./Shelf.module.css";
import bar from "./CardBar.module.css";
import fight from "./BattleParts.module.css";
import page from "./MovesClient.module.css";
import styles from "./NaturesClient.module.css";

interface Now { line: string; mood: Mood; ill?: true }

/** A berry as it looks in Scarlet & Violet, or else the small one from the bag. */
const Berry = ({ of }: { of: Stat }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={clipUrl(ABOUT[of].pic)} alt="" draggable={false} onError={(e) => { const img = e.currentTarget, next = itemIconUrl(`${ABOUT[of].berry}-berry`); if (img.src !== next) img.src = next; }} />
);

/** One Pokémon that shows its nature, and once more with every other `run`. */
function Stage({ nature, mine, run }: { nature: Nature; mine: Fighter; run: string }) {
  const stage = useRef<HTMLDivElement>(null), own = useRef<HTMLDivElement>(null), here = useRef(0), turn = useRef(0), eating = useRef(false);
  const manner = MANNERS[nature.id], start: Now = { line: `Here comes ${mine.name}!`, mood: "Normal" }, [now, setNow] = useState<Now>(start), [about, setAbout] = useState(run);
  if (about !== run) { setAbout(run); setNow(start); }
  useEffect(() => {
    const mark = ++turn.current, gone = () => mark !== turn.current;
    eating.current = false;
    (async () => {
      await wait(0);
      for (let n = 0; n < 26 && here.current !== mine.look; n++) { await wait(100); if (gone()) return; }
      await wait(calm() ? 0 : 380);
      if (gone() || !own.current) return;
      setNow({ line: manner.does.replaceAll("X", mine.name), mood: manner.mood });
      if (!manner.mute) playCry(cryOf(mine), true);
      void behave(own.current, nature.id);
    })();
    // Whatever it was at is off, too.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return () => { turn.current++; };
    // It is played once for each run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  const feed = async (stat: Stat, from: HTMLElement) => {
    const el = own.current, box = stage.current;
    if (!el || !box || eating.current) return;
    eating.current = true;
    const mark = ++turn.current, gone = () => mark !== turn.current, taste = tasteOf(nature, stat), { flavor, berry } = ABOUT[stat];
    setNow({ line: `${mine.name} tries the ${berry[0].toUpperCase()}${berry.slice(1)} Berry…`, mood: "Normal" });
    await chew(box, el, from.querySelector("img")!, () => !gone() && playBook("munch"));
    if (gone()) return;
    eating.current = false;
    if (taste === "loves") { setNow({ line: `${mine.name} loves it! It’s nice and ${flavor}!`, mood: "Joyous" }); playBook("reveal2"); void behave(el, "jolly"); }
    else if (taste === "leaves") { setNow({ line: `Too ${flavor}! ${mine.name} became confused!`, mood: "Pain", ill: true }); playBook("wrong"); void behave(el, "yuck"); }
    else { setNow({ line: nature.up ? `${mine.name} ate it all up.` : `${mine.name} ate it all up. It eats anything!`, mood: "Happy" }); void behave(el, "docile"); }
  };
  const field = fieldOf(mine.types[0]);
  return (
    <>
      <div ref={stage} className={`${fight.stage} ${styles.stage}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={field} ref={goodbye} className={fight.field} src={sceneUrl(field)} alt="" />
        <div key={`m${mine.look}`} ref={goodbye} className={`${fight.own} ${styles.own}`}><div ref={own}><Creature who={mine} flies={!!mine.flies} onHere={() => { here.current = mine.look; }} /></div></div>
        <Plate key={`p${mine.look}`} f={mine} level={50} away ill={now.ill && "cnf"} />
      </div>
      <div className={`${fight.says} ${styles.says}`}>
        <Face key={mine.look} of={mine.slug ?? String(mine.id)} icon={iconOfLook(mine)} mood={now.mood} small />
        <p role="status"><GameText text={now.line} /></p>
      </div>
      <div className={styles.berries} role="group" aria-label={`Give ${mine.name} a berry`}>
        {STATS.map((s) => <button key={s} onClick={(e) => void feed(s, e.currentTarget)} aria-label={`${ABOUT[s].flavor} berry`}><Berry of={s} /><b>{ABOUT[s].flavor}</b></button>)}
      </div>
    </>
  );
}

/** Its five stats, and where the nature pushes them. */
function Stats({ nature, base }: { nature: Nature; base: number[] }) {
  const top = Math.max(...base.map((b) => atFifty(b, 1.1)));
  return (
    <dl className={styles.stats}>
      {STATS.map((s, i) => {
        const way = nature.up === s ? "up" : nature.down === s ? "down" : undefined, n = atFifty(base[i], timesOf(nature, s));
        return <div key={s} data-way={way}><dt>{s}</dt><dd>{n}<span>{way === "up" ? <ArrowUp size={17} strokeWidth={4} aria-label="higher" /> : way === "down" && <ArrowDown size={17} strokeWidth={4} aria-label="lower" />}</span></dd><i aria-hidden><u style={{ transform: `scaleX(${n / top})` }} /></i></div>;
      })}
    </dl>
  );
}

export default function NaturesClient({ who, stats }: { who: Record<number, Fighter>; stats: StatBook }) {
  const hash = useHash(), nature = NATURES.find((n) => n.id === hash) ?? NATURES.find((n) => n.id === "jolly")!, tab = tabOf(nature);
  const [query, setQuery] = useState(""), [side, setSide] = useState<"list" | "chart" | "who">("list"), [turn, setTurn] = useState({ id: "", n: 0, again: 0 }), [guest, setGuest] = useState<number | null>(null);
  const fits = useMemo(() => Object.values(who).filter((f) => stats[f.look] && suits(nature, stats[f.look])).sort((a, b) => a.id - b.id || a.look - b.look), [nature, who, stats]);
  /** Who shows it: first the one that is known for it, then whoever it suits. */
  const team = useMemo(() => { const first = who[MANNERS[nature.id].who], rest = fits.filter((f) => !f.slug && f !== first).sort((a, b) => b.might - a.might); return first ? [first, ...rest] : rest; }, [nature, fits, who]);
  const { n, again } = turn.id === nature.id ? turn : { n: 0, again: 0 }, mine = (guest !== null && who[guest]) || team[n % team.length];
  const panel = useRef<HTMLDivElement>(null), watch = useRef<HTMLDivElement>(null), world = TABS.find((t) => t.is === tab)!.color, mint = mintOf(nature), grown = who[toxtricityOf(nature)] ?? who[TOXEL.amped], by = portraitOf(mine.slug ?? String(mine.id))?.by;

  const words = query.toLowerCase().split(/\s+/).filter(Boolean), hit = (text: string) => words.every((w) => text.toLowerCase().includes(w));
  const called = words.length ? NATURES.filter((x) => hit(x.name) || (x.up && hit(x.up))) : null, them = words.length ? Object.values(who).filter((f) => stats[f.look] && hit(f.name)).sort((a, b) => Number(!a.name.toLowerCase().startsWith(words[0])) - Number(!b.name.toLowerCase().startsWith(words[0])) || a.id - b.id) : [];
  const toTop = () => { const top = watch.current?.getBoundingClientRect().top ?? 200; if (top < 170 || top > innerHeight * .5) watch.current?.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" }); };
  const pick = (to: string) => { goHash(to); toTop(); };
  const search = (text: string) => { setQuery(text); setSide("list"); if (text && matchMedia("(max-width: 900px)").matches) panel.current?.scrollIntoView({ block: "start" }); };

  const key = (x: Nature) => {
    const face = who[MANNERS[x.id].who];
    return (
      <li key={x.id}><button className={styles.key} aria-pressed={x === nature} onClick={() => pick(x.id)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {face && <img src={iconOfLook(face)} alt="" loading="lazy" onError={(e) => { const img = e.currentTarget, next = menuIcon(face.id); if (img.src !== next) img.src = next; }} />}
        <b>{x.name}</b>
        {x.up ? <span><em data-way="up">{x.up}<ArrowUp size={15} strokeWidth={4} aria-label="up" /></em><em data-way="down">{x.down}<ArrowDown size={15} strokeWidth={4} aria-label="down" /></em></span> : <span><em>{foodLine(x).replace(".", "")}</em></span>}
      </button></li>
    );
  };
  return (
    <div className={`${shelf.room} ${page.room}`} style={{ "--type": world, "--deep": world } as CSSProperties}>
      <header className={`${shelf.bar} ${bar.bar}`}>
        <div data-keys className={`${shelf.row} ${page.row}`}>
          <Link href="/" className={shelf.back} title="Back to menu" aria-label="Back to menu"><ArrowLeft size={22} aria-hidden /></Link>
          <h1>Natures</h1>
          <div className={shelf.search}>
            <Search size={20} aria-hidden />
            <input type="text" value={query} onChange={(e) => search(e.target.value)} placeholder="Find a nature or a Pokémon" aria-label="Find a nature or a Pokémon" />
            {query && <button onClick={() => setQuery("")} aria-label="Clear search"><X size={20} aria-hidden /></button>}
          </div>
          <MusicButton />
        </div>
        <Rail label="What goes up" tabs={TABS} now={tab} onPick={(to) => { setQuery(""); setSide("list"); pick((to === "Speed" ? NATURES.find((x) => x.id === "jolly")! : NATURES.find((x) => tabOf(x) === to)!).id); }} />
      </header>
      <main className={page.main}>
        <div ref={watch} className={page.watch}>
          <section className={page.tv} aria-label={nature.name}>
            <header className={styles.head}>
              <h2 style={{ "--len": 10 } as CSSProperties}>{nature.name}</h2>
              <button onClick={() => setTurn({ id: nature.id, n, again: again + 1 })} aria-label="Show it again" title="Show it again"><RotateCcw size={21} strokeWidth={2.8} aria-hidden /></button>
              <button onClick={() => { setTurn({ id: nature.id, n: guest === null ? n + 1 : n, again }); setGuest(null); }} aria-label="Another Pokémon" title="Another Pokémon"><Shuffle size={21} strokeWidth={2.8} aria-hidden /></button>
            </header>
            <Stage run={`${nature.id} ${mine.look} ${n} ${again}`} nature={nature} mine={mine} />
            {stats[mine.look] && <Stats nature={nature} base={stats[mine.look]} />}
            <p className={page.says}><GameText text={effectLine(nature)} /></p>
          </section>
        </div>
        <div ref={panel} className={page.side}>
          <Choice label="What to look at" now={side} onPick={setSide} list={[{ is: "list", name: called ? `${called.length + them.length} found` : tab }, { is: "chart", name: "All 25" }, { is: "who", name: "Best for" }]} />
          <div key={side === "list" ? (called ? "?" : tab) : side === "who" ? nature.id : side} className={page.scroll}>
            {side === "chart" ? <Chart now={nature} who={who} onPick={pick} />
              : side === "who" ? <section className={page.group}><h3>{nature.up ? `Best at ${nature.up}, worst at ${nature.down}` : "All five stats the same"} <small>{fits.length}</small></h3><ul className={page.them}>{fits.map((f) => <Tile key={f.look} look={f.look} p={f} />)}</ul></section>
              : called ? <>
                {called.length > 0 && <section className={page.group}><h3>Natures <small>{called.length}</small></h3><ul className={`${page.list} ${styles.list}`}>{called.map(key)}</ul></section>}
                {them.length > 0 && <section className={page.group}><h3>See it on <small>{them.length}</small></h3><ul className={page.them}>{them.slice(0, 60).map((f) => <li key={f.look}><button className={styles.guest} style={{ "--one": TYPE_COLOR[f.types[0]], "--two": TYPE_COLOR[f.types[1] ?? f.types[0]] } as CSSProperties} aria-pressed={f === mine} onClick={() => { setGuest(f.look); toTop(); }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={homePicture(f.look)} alt="" loading="lazy" onLoad={(e) => { e.currentTarget.dataset.here = ""; }} onError={(e) => { const img = e.currentTarget, next = menuIcon(f.id); if (img.src !== next) img.src = next; }} /><b>{f.name}</b>
                </button></li>)}</ul></section>}
                {!called.length && !them.length && <p className={page.nobody}>No nature or Pokémon is called that.</p>}
              </>
              : <>
                <section className={page.group}><h3>{tab === EVEN ? "Nothing goes up or down" : `${tab} goes up`}</h3><ul className={`${page.list} ${styles.list}`}>{NATURES.filter((x) => tabOf(x) === tab).map(key)}</ul></section>
                <section className={page.group}><h3>{nature.name} in the games</h3><ul className={styles.facts}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <li><img src={itemIconUrl(`${mint.id}-mint`)} alt="" /><p><b>{mint.name} Mint</b>{nature.up ? "Gives any Pokémon these stats. Its real nature stays." : "Takes away what a nature does to the stats."}</p></li>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <li><img data-dots src={itemIconUrl("everstone")} alt="" /><p><b>Everstone</b>A parent that holds it can hand its nature down to the Egg.</p></li>
                  {grown && <li><Link href={bookOf(grown)} prefetch={false}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={homePicture(TOXEL.id)} alt="" /><ArrowRight size={20} strokeWidth={4} aria-hidden /><img src={homePicture(grown.look)} alt="" />
                    <p><b>{grown.look === TOXEL.amped ? "Amped Form" : "Low Key Form"}</b>What a Toxel with this nature grows into.</p>
                  </Link></li>}
                </ul>
                {by && <p className={styles.by}>Portrait of {mine.name} by {by.length ? by.join(", ") : "the fans"} at <a href="https://sprites.pmdcollab.org/" target="_blank" rel="noreferrer">PMD Sprite Collab</a> (<a href="https://creativecommons.org/licenses/by-nc/4.0/" target="_blank" rel="noreferrer">CC BY-NC</a>)</p>}
                </section>
              </>}
          </div>
        </div>
      </main>
    </div>
  );
}

/** All of them, as players know the chart: across what goes up, down what goes down. */
function Chart({ now, who, onPick }: { now: Nature; who: Record<number, Fighter>; onPick: (id: string) => void }) {
  return (
    <table className={styles.chart}>
      <thead><tr><td />{STATS.map((s) => <th key={s} scope="col" data-way="down">{s}<ArrowDown size={14} strokeWidth={4} aria-label="goes down" /></th>)}</tr></thead>
      <tbody>{STATS.map((up) => (
        <tr key={up}>
          <th scope="row" data-way="up">{up}<ArrowUp size={14} strokeWidth={4} aria-label="goes up" /></th>
          {STATS.map((down) => { const x = natureOf(up, down), face = who[MANNERS[x.id].who]; return (
            <td key={down}><button aria-pressed={x === now} data-even={x.up ? undefined : ""} onClick={() => onPick(x.id)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {face && <img src={iconOfLook(face)} alt="" loading="lazy" />}<b>{x.name}</b>
            </button></td>); })}
        </tr>))}</tbody>
    </table>
  );
}
