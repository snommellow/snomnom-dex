/* eslint-disable @next/next/no-img-element */
// The pages only the Pokémon Sleep Dex has: how it sleeps, on which islands, and how it helps while you do.
import type { CSSProperties, ReactNode } from "react";
import { berriesPerHelp, berryStrength, helpsEvery, MAX_SLEEP_LEVEL, rankOf, sleepPicture, slots, type RankName, type SleepEntry, type SleepFile } from "@/lib/sleep";
import { TypeBar, TypeBlock } from "./TypeBar";
import styles from "./SleepPage.module.css";

// Kept while turning from one page to another. A look is a sleep style, or after those one in a costume.
export interface SleepPick { look: number; island: number | null; rank: number; level: number; rested: boolean; skill: number }
export const FIRST_SLEEP: SleepPick = { look: 0, island: null, rank: 35, level: 30, rested: true, skill: 1 };
interface Yours { entry: SleepEntry; file: SleepFile; pick: SleepPick; onPick: (pick: SleepPick) => void; image: string; name: string; twoPages: boolean }

const RANK_PICTURE: Record<RankName, string> = { Basic: "a/a8/Sprite_Rang_Basique_Sleep.png", Great: "6/6d/Sprite_Rang_Super_Sleep.png", Ultra: "4/42/Sprite_Rang_Hyper_Sleep.png", Master: "9/95/Sprite_Rang_Master_Sleep.png" };
const STAR = sleepPicture("6/6f/Miniature_%C3%89toile_Sleep.png");
const NIGHT = 8.5 * 3600;
const count = (n: number) => n.toLocaleString("en-US");
const Img = ({ src, className }: { src: string; className?: string }) => <img src={src} alt="" className={className} referrerPolicy="no-referrer" />;
const Stars = ({ n }: { n: number }) => <span className={styles.stars} role="img" aria-label={`${n} star${n > 1 ? "s" : ""}`}>{Array.from({ length: n }, (_, i) => <Img key={i} src={STAR} />)}</span>;
const Rank = ({ rank }: { rank: number }) => { const { name, step } = rankOf(rank); return <span className={styles.rank}><Img src={sleepPicture(RANK_PICTURE[name])} />{name} {step}</span>; };

/** Every way it can be seen asleep: its styles, then those in a costume. */
function looksOf(entry: SleepEntry) {
  return [
    ...entry.styles.map((s) => ({ ...s, costume: false })),
    ...(entry.costumes ?? []).flatMap((c) => c.styles.map((s) => ({ name: c.name, img: s.img, costume: true, stars: 0, from: {} as Record<number, number>, exp: 0, shards: 0, candy: 0 }))),
  ];
}
const homeIsland = (entry: SleepEntry) => Math.min(...entry.styles.flatMap((s) => Object.keys(s.from).map(Number)), 99);
const onIsland = ({ entry, pick }: Pick<Yours, "entry" | "pick">) => pick.island ?? (homeIsland(entry) === 99 ? 0 : homeIsland(entry));
const wrap = (twoPages: boolean) => (twoPages ? styles.left : styles.top);

const Dreams = () => <span className={styles.dreams} aria-hidden><i>z</i><i>z</i><i>z</i></span>;

/** It, fast asleep. */
export function SleepScene({ entry, file, pick, image, name, twoPages }: Yours) {
  const looks = looksOf(entry), look = looks[pick.look] ?? looks[0], places = Object.keys(look.from).map(Number);
  const island = file.islands[places[0] ?? onIsland({ entry, pick })];
  return (
    <div className={wrap(twoPages)}>
      <div className={styles.scene}>
        <Img src={sleepPicture(island.ground)} className={styles.ground} />
        <div className={styles.bed} key={pick.look}>
          <Img src={look.img ? sleepPicture(look.img) : image} className={styles.sleeper} />
          <Dreams />
        </div>
      </div>
      <div className={styles.plate}>
        <h3>{look.costume ? `${look.name} costume` : look.name}</h3>
        {look.costume ? <p>Only seen while its event is on.</p> : (
          <>
            <Stars n={look.stars} />
            {!look.img && <p>There is no picture of this one yet, so here is {name} awake.</p>}
            <dl><div><dt>Research EXP</dt><dd>{count(look.exp)}</dd></div><div><dt>Dream Shards</dt><dd>{count(look.shards)}</dd></div><div><dt>Candy</dt><dd>{look.candy}</dd></div></dl>
          </>
        )}
      </div>
    </div>
  );
}

export function SleepStyles({ entry, file, pick, onPick, image }: Yours) {
  const looks = looksOf(entry), costumes = looks.map((l, i) => [l, i] as const).filter(([l]) => l.costume);
  return (
    <div className={styles.page}>
      <p className={styles.kind} data-sleep={entry.sleep}><b>{entry.sleep}</b> is its sleep type, so it comes most when yours is too.</p>
      <ul className={styles.styles}>
        {entry.styles.map((s, i) => {
          const [first] = Object.entries(s.from).sort((a, b) => a[1] - b[1]);
          return (
            <li key={s.name}>
              <button aria-pressed={pick.look === i} onClick={() => onPick({ ...pick, look: i })}>
                <Img src={s.img ? sleepPicture(s.img, 300) : image} />
                <span><b>{s.name}</b><Stars n={s.stars} />{first ? <small>{file.islands[Number(first[0])].name}, from <Rank rank={first[1]} /></small> : <small>Not tied to an island</small>}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {costumes.length > 0 && (
        <section>
          <h3>In costume</h3>
          <ul className={styles.costumes}>
            {costumes.map(([c, i]) => <li key={i}><button aria-pressed={pick.look === i} onClick={() => onPick({ ...pick, look: i })}><Img src={sleepPicture(c.img!, 300)} />{c.name}</button></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}

/** An island at night, with its Snorlax. */
export function IslandScene({ entry, file, pick, image, twoPages }: Yours) {
  const at = onIsland({ entry, pick }), island = file.islands[at];
  const looks = looksOf(entry), here = entry.styles.filter((s) => s.from[at] && s.from[at] <= pick.rank);
  // The one picked, if it can be seen here; or else the rarest that can.
  const seen = here.find((s) => s === entry.styles[pick.look]) ?? here.at(-1);
  return (
    <div className={wrap(twoPages)}>
      <div className={styles.scene} data-island>
        <Img key={at} src={sleepPicture(island.scene, island.empty ? undefined : 1200)} className={styles.ground} />
        {island.empty && <Img key={`${at} snorlax`} src={sleepPicture(island.snorlax)} className={styles.snorlax} />}
        {seen && <div className={styles.visitor} key={`${at} ${seen.name}`}><Img src={seen.img ? sleepPicture(seen.img) : looks[0].img ? sleepPicture(looks[0].img) : image} className={styles.sleeper} /><Dreams /></div>}
      </div>
      <div className={styles.plate}>
        <h3>{island.name}</h3>
        {island.likes ? <p className={styles.likes}>Snorlax&apos;s favorite Berries are {island.likes.map((t) => <TypeBlock key={t} type={t} />)}</p> : <p>{island.main ? `Snorlax's main favorite Berry is one of ${island.main}'s three. The others change every week.` : "Snorlax's favorite Berries change every week."}</p>}
      </div>
    </div>
  );
}

const Slider = ({ label, value, max, onValue, says }: { label: string; value: number; max: number; onValue: (n: number) => void; says?: string }) => (
  <input type="range" className={styles.slider} aria-label={label} aria-valuetext={says} min={1} max={max} value={value} style={{ "--at": (value - 1) / (max - 1) } as CSSProperties} onChange={(e) => onValue(Number(e.target.value))} />
);

export function SleepIslands({ entry, file, pick, onPick, image, name }: Yours) {
  const at = onIsland({ entry, pick }), island = file.islands[at], { name: league, step } = rankOf(pick.rank);
  const comes = entry.styles.filter((s) => s.from[at]);
  return (
    <div className={styles.page}>
      <div className={styles.islands} role="group" aria-label="Island">
        {file.islands.map((isle, i) => (
          <button key={isle.name} aria-pressed={i === at} data-empty={!entry.styles.some((s) => s.from[i]) || undefined} onClick={() => onPick({ ...pick, island: i })}>
            <Img src={sleepPicture(isle.ground, 300)} /><span>{isle.expert ? <>{isle.name.replace(" (Expert)", "")} <em>Expert</em></> : isle.name}</span>
          </button>
        ))}
      </div>
      <section className={styles.meter}>
        <p><Rank rank={pick.rank} /><span><b>{count(island.ranks[pick.rank - 1])}</b> Strength</span></p>
        <Slider label="Snorlax's rank" value={pick.rank} max={35} onValue={(rank) => onPick({ ...pick, rank })} says={`${league} ${step}`} />
      </section>
      {comes.length ? (
        <ul className={styles.arrivals}>
          {comes.map((s) => {
            const there = s.from[at] <= pick.rank;
            return (
              <li key={s.name}>
                <button data-there={there || undefined} onClick={() => onPick({ ...pick, look: entry.styles.indexOf(s), rank: Math.max(pick.rank, s.from[at]) })}>
                  <Img src={s.img ? sleepPicture(s.img, 300) : image} /><span><b>{s.name}</b><Stars n={s.stars} /></span><small>{there ? "Can come" : <>From <Rank rank={s.from[at]} /></>}</small>
                </button>
              </li>
            );
          })}
        </ul>
      ) : <p className={styles.none}>{homeIsland(entry) === 99 ? `${name} isn't tied to any island or rank.` : `${name} doesn't sleep here.`}</p>}
    </div>
  );
}

const time = (s: number) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return [h && `${h} h`, `${m} min`, !h && `${s % 60} s`].filter(Boolean).join(" "); };

/** How often it helps, and with which Berries. */
export function SleepHelps({ entry, file, pick, onPick }: Yours) {
  const every = helpsEvery(entry, pick.level, pick.rested), berry = file.berries[entry.type], each = berryStrength(berry.strength, pick.level), many = berriesPerHelp(entry);
  return (
    <div className={styles.page}>
      <p className={styles.good} data-good={entry.good}>{entry.good === "All" ? <>Good at <b>everything</b></> : <>Best at <b>{entry.good}</b></>}</p>
      <section className={styles.meter}>
        <p><b>Level {pick.level}</b></p>
        <Slider label="Level" value={pick.level} max={MAX_SLEEP_LEVEL} onValue={(level) => onPick({ ...pick, level })} />
      </section>
      <div className={styles.energy} role="group" aria-label="Energy">
        <button aria-pressed={pick.rested} onClick={() => onPick({ ...pick, rested: true })}>Well rested</button>
        <button aria-pressed={!pick.rested} onClick={() => onPick({ ...pick, rested: false })}>Worn out</button>
      </div>
      <dl className={styles.pace}>
        <div><dt>Helps every</dt><dd>{time(every)}</dd></div>
        <div><dt>Over 8.5 hours at that pace</dt><dd>{Math.floor(NIGHT / every)} times</dd></div>
        <div><dt>Can carry</dt><dd>{entry.carry} things</dd></div>
      </dl>
      <section className={styles.berry}>
        <Img src={sleepPicture(berry.img)} />
        <div><h3>{many > 1 && `${many} `}{many > 1 ? berry.name.replace("Berry", "Berries") : berry.name}</h3><p>a help, worth <b>{count(each * many)}</b> Strength to Snorlax</p><TypeBar type={entry.type} /></div>
      </section>
    </div>
  );
}

/** What else it brings, and its main skill. */
export function SleepFinds({ entry, file, pick, onPick }: Yours) {
  const skill = file.skills[entry.skill], top = skill.levels?.length ?? 0, at = Math.min(pick.skill, top);
  const [before, after] = skill.says.split("{n}");
  return (
    <div className={styles.page}>
      <section>
        <h3>Ingredients it can bring</h3>
        <ul className={styles.slots}>
          {slots(entry).map(({ level, picks }) => (
            <li key={level} data-open={pick.level >= level || undefined}>
              <button onClick={() => onPick({ ...pick, level: Math.max(pick.level, level) })} aria-label={`Set the level to at least ${level}`}>Level {level}</button>
              <ul>{picks.map(({ item, count }) => <li key={item}><Img src={sleepPicture(file.items[item].img)} /><span>{file.items[item].name}<b>×{count}</b></span></li>)}</ul>
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.skill}>
        <h3>{skill.name}</h3>
        <p>{after === undefined ? skill.says : <>{before}<b>{count(skill.levels![at - 1])}</b>{after}</>}</p>
        {top > 1 && <label><span>Skill level {at}</span><Slider label="Skill level" value={at} max={top} onValue={(skill) => onPick({ ...pick, skill })} /></label>}
      </section>
      <dl className={styles.odds}>
        <div><dt>Brings ingredients</dt><dd>{entry.ingRate}%</dd></div>
        <div><dt>Uses its main skill</dt><dd>{entry.skillRate}%</dd></div>
      </dl>
      <p className={styles.credit}>Chances for each help. The game keeps them hidden, so these are players&apos; own counts.</p>
    </div>
  );
}

/** What goes on the left and on the right. `fills` is for a left page that is all picture. */
export function sleepPages(tab: "slStyles" | "slIslands" | "slHelping", yours: Yours): { left: ReactNode; right: ReactNode; fills: boolean } {
  if (tab === "slStyles") return { left: <SleepScene {...yours} />, right: <SleepStyles {...yours} />, fills: true };
  if (tab === "slIslands") return { left: <IslandScene {...yours} />, right: <SleepIslands {...yours} />, fills: true };
  return { left: <SleepHelps {...yours} />, right: <SleepFinds {...yours} />, fills: false };
}
