import { Fragment, useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import {
  alignmentName, boosted, BOOSTS, builds, give, left, MOST, NO_POINTS, POINTS, RIVALS, rivalSpeed, SIX, statOf,
  type Alignment, type BoostKey, type ChampFile, type RivalKey, type Six,
} from "@/lib/champions";
import { itemIconUrl, STAT_ITEM } from "@/lib/itemIcons";
import type { ChampRunner } from "@/lib/pokedexDetails";
import { formatTerm } from "@/lib/pokemonNames";
import { MoveCard, strongest, type KnownMove } from "./MovesPage";
import { MoveBar } from "./TypeBar";
import moveStyles from "./MovesPage.module.css";
import styles from "./ChampionsPage.module.css";

// Yours: kept while turning pages and switching forms, as it is when someone Mega Evolves.
export interface ChampPick {
  points: Six; alignment: Alignment | null;
  boosts: BoostKey[]; rivals: RivalKey;
  way: MoveWay; move: string | null;
}
type MoveWay = "attacks" | "status" | "changed";
export const FIRST_CHAMP: ChampPick = { points: NO_POINTS, alignment: null, boosts: [], rivals: "full", way: "attacks", move: null };

export type ChampOwn = ChampFile["entries"][string];
interface Yours { entry: ChampOwn; pick: ChampPick; onPick: (pick: ChampPick) => void }

const SHORT = ["HP", "Attack", "Defense", "Sp. Atk", "Sp. Def", "Speed"];
const both = (twoPages: boolean, a: ReactNode, b: ReactNode): [ReactNode, ReactNode] => (twoPages ? [a, b] : [null, <div key="both" className={styles.both}>{a}{b}</div>]);
// eslint-disable-next-line @next/next/no-img-element
const Icon = ({ name }: { name: string }) => <img src={itemIconUrl(name)} alt="" />;

/** The six stats with their points on the left; what that makes of it on the right. */
export function trainingPages(props: Yours & { twoPages: boolean }): [ReactNode, ReactNode] {
  return both(props.twoPages, <Points key="points" {...props} />, <Shape key="shape" {...props} />);
}

function Points({ entry, pick, onPick }: Yours) {
  const { points, alignment } = pick, spare = left(points);
  return (
    <section className={styles.points}>
      <div className={styles.spare} data-done={!spare || undefined}>
        <p><b>{spare}</b>{spare === 1 ? "point" : "points"} left</p>
        <span aria-hidden>{Array.from({ length: POINTS }, (_, i) => <i key={i} data-spent={i < POINTS - spare || undefined} />)}</span>
      </div>
      <ul>
        {SIX.map((name, i) => (
          <li key={name} data-goes={alignment?.up === i ? "up" : alignment?.down === i ? "down" : undefined}>
            <Icon name={STAT_ITEM[name]} />
            <b>{name}</b>
            <input
              data-holds type="range" min={0} max={MOST} value={points[i]} aria-label={`Points in ${name}`} style={{ "--at": points[i] / MOST } as CSSProperties}
              onChange={(e) => onPick({ ...pick, points: give(points, i, Number(e.target.value)) })}
            />
            <small>+{points[i]}</small>
            <strong>{statOf(entry.base, points, alignment, i)}</strong>
          </li>
        ))}
      </ul>
      <p>Everyone battles at Lv. 50. Each point adds one, up to {MOST}.</p>
    </section>
  );
}

// Clockwise from the top, as on the summary screen.
const ROUND = [0, 1, 2, 5, 4, 3];
const corner = (i: number, r: number) => { const a = (i * Math.PI) / 3 - Math.PI / 2; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; };
const line = (at: (i: number) => number) => ROUND.map((_, i) => corner(i, at(i)).map((n) => n.toFixed(2)).join()).join(" ");

function Shape({ entry, pick, onPick }: Yours) {
  const { points, alignment } = pick, ready = builds(entry.base);
  const now = SIX.map((_, i) => statOf(entry.base, points, alignment, i)), plain = SIX.map((_, i) => statOf(entry.base, NO_POINTS, null, i));
  // HP is counted higher than the rest, so it is drawn against a higher rim.
  const rims = SIX.map((_, i) => Math.max(i ? 200 : 230, statOf(entry.base, [32, 32, 32, 32, 32, 32], i ? { up: i, down: 0 } : null, i)));
  const rim = Math.max(...rims.slice(1)), reach = (from: number[]) => (i: number) => (from[ROUND[i]] / (ROUND[i] ? rim : rims[0])) * 48;
  const align = (way: "up" | "down", stat: number) => {
    if (alignment?.[way] === stat) return onPick({ ...pick, alignment: null });
    const other = way === "up" ? "down" : "up", kept = alignment?.[other];
    // One can't go both ways: the other takes its place.
    const rest = kept !== undefined && kept !== stat ? kept : alignment?.[way] ?? (stat === 1 ? 3 : 1);
    onPick({ ...pick, alignment: { [way]: stat, [other]: rest } as unknown as Alignment });
  };
  return (
    <section className={styles.shape}>
      <div className={styles.builds} role="group" aria-label="Ready-made training">
        {ready.map((b) => (
          <button key={b.name} aria-pressed={b.points.join() === points.join() && b.alignment.up === alignment?.up && b.alignment.down === alignment.down} onClick={() => onPick({ ...pick, points: b.points, alignment: b.alignment })}>{b.name}</button>
        ))}
        <button disabled={left(points) === POINTS && !alignment} onClick={() => onPick({ ...pick, points: NO_POINTS, alignment: null })}>Start over</button>
      </div>
      <div className={styles.hexagon}>
        <svg viewBox="0 0 100 100" role="img" aria-label={`Trained: ${SIX.map((s, i) => `${s} ${now[i]}`).join(", ")}`}>
          <polygon points={line(() => 48)} className={styles.back} />
          {[16, 32].map((r) => <polygon key={r} points={line(() => r)} className={styles.line} />)}
          {ROUND.map((_, i) => { const [x, y] = corner(i, 48); return <line key={i} x1="50" y1="50" x2={x} y2={y} className={styles.line} />; })}
          <polygon points={line(reach(now))} className={styles.own} />
          <polygon points={line(reach(plain))} className={styles.before} />
        </svg>
        {ROUND.map((stat, i) => { const [x, y] = corner(i, 1); return <p key={stat} style={{ "--x": x - 50, "--y": y - 50 } as CSSProperties}>{SHORT[stat]}<b>{now[stat]}</b></p>; })}
      </div>
      <div className={styles.alignment}>
        <p>Stat alignment <b>{alignmentName(alignment)}</b></p>
        {(["up", "down"] as const).map((way) => (
          <div key={way} role="group" aria-label={way === "up" ? "Raised by a tenth" : "Lowered by a tenth"}>
            <span>{way === "up" ? "+10%" : "−10%"}</span>
            {[1, 2, 3, 4, 5].map((stat) => <button key={stat} data-way={way} aria-pressed={alignment?.[way] === stat} onClick={() => align(way, stat)}>{SHORT[stat]}</button>)}
          </div>
        ))}
      </div>
      {entry.as && <p className={styles.stone}>Only <b>{entry.as}</b> Floette is in this game.</p>}
      {entry.stone && <p className={styles.stone}>Mega Evolves in battle while holding <b>{entry.stone}</b>. Its points and alignment stay the same.</p>}
    </section>
  );
}

/** How fast it is on the left; who that is faster than on the right. */
export function SpeedPage({ part, runners, id, slug, ...props }: Yours & { part?: "left" | "right"; id: number; slug: string; name: string; image: string; runners: ChampRunner[] | null; onOpen?: (id: number, slug?: string) => void }) {
  const { entry, pick } = props;
  const speed = boosted(statOf(entry.base, pick.points, pick.alignment, 5), pick.boosts);
  const field = (runners ?? []).filter((r) => r.id !== id || r.slug !== slug).map((r) => ({ ...r, speed: rivalSpeed(r.base, pick.rivals) })).sort((a, b) => b.speed - a.speed || a.id - b.id);
  const pace = <Pace {...props} speed={speed} field={field} />, race = <Race {...props} speed={speed} field={field} />;
  return part === "left" ? pace : part === "right" ? race : <div className={styles.both}>{pace}{race}</div>;
}
type Field = (ChampRunner & { speed: number })[];

function Pace({ entry, pick, onPick, speed, field, name }: Yours & { speed: number; field: Field; name: string }) {
  const behind = field.filter((r) => r.speed < speed).length, level = field.filter((r) => r.speed === speed).length;
  const on = (key: BoostKey) => pick.boosts.includes(key);
  return (
    <section className={styles.pace}>
      <div className={styles.clock}>
        <p>{name}&apos;s Speed<b key={speed}>{speed}</b></p>
        {field.length > 0 && <p>Faster than <b>{behind}</b> of {field.length}{level > 0 && <>, as fast as <b>{level}</b></>}</p>}
        <span aria-hidden><i style={{ width: `${(behind / Math.max(1, field.length)) * 100}%` }} /><i style={{ width: `${(level / Math.max(1, field.length)) * 100}%` }} /></span>
      </div>
      <h3>Its training</h3>
      <label className={styles.speedPoints}>
        <Icon name={STAT_ITEM.Speed} /><b>+{pick.points[5]}</b>
        <input data-holds type="range" min={0} max={MOST} value={pick.points[5]} aria-label="Points in Speed" style={{ "--at": pick.points[5] / MOST } as CSSProperties} onChange={(e) => onPick({ ...pick, points: give(pick.points, 5, Number(e.target.value)) })} />
      </label>
      <div className={styles.choices} role="group" aria-label="Its stat alignment">
        {([["down", "−10%"], [null, "Normal"], ["up", "+10%"]] as const).map(([way, label]) => {
          const now = pick.alignment?.up === 5 ? "up" : pick.alignment?.down === 5 ? "down" : null, weaker = entry.base[1] > entry.base[3] ? 3 : 1;
          return <button key={label} aria-pressed={now === way} onClick={() => now !== way && onPick({ ...pick, alignment: way === "up" ? { up: 5, down: weaker } : way === "down" ? { up: weaker === 1 ? 3 : 1, down: 5 } : null })}>{label}</button>;
        })}
      </div>
      <h3>In battle</h3>
      <div className={styles.choices} role="group" aria-label="What changes its Speed">
        {BOOSTS.map((b) => (
          <button key={b.key} aria-pressed={on(b.key)} onClick={() => onPick({ ...pick, boosts: on(b.key) ? pick.boosts.filter((k) => k !== b.key) : [...pick.boosts, b.key] })}>{b.name}<small>×{b.times === 0.5 ? "½" : b.times}</small></button>
        ))}
      </div>
      <h3>The others have</h3>
      <div className={styles.choices} role="group" aria-label="How the others are trained">
        {RIVALS.map((r) => <button key={r.key} aria-pressed={pick.rivals === r.key} onClick={() => onPick({ ...pick, rivals: r.key })}>{r.name}</button>)}
      </div>
    </section>
  );
}

function Race({ speed, field, name, image, onOpen }: { speed: number; field: Field; name: string; image: string; onOpen?: (id: number, slug?: string) => void }) {
  const list = useRef<HTMLOListElement>(null), first = useRef(true);
  const ahead = field.filter((r) => r.speed > speed).length;
  // It overtakes in view.
  useEffect(() => {
    const box = list.current, own = box?.querySelector<HTMLElement>("[data-own]");
    if (!box || !own || box.scrollHeight <= box.clientHeight) return;
    box.scrollTo({ top: own.offsetTop - (box.clientHeight - own.offsetHeight) / 2, behavior: first.current ? "instant" : "smooth" });
    first.current = false;
  }, [ahead, field.length]);
  if (!field.length) return <p className={styles.waiting}>Lining everyone up…</p>;
  const row = (r: Field[number]) => (
    <li key={`${r.id} ${r.slug}`}><button onClick={() => onOpen?.(r.id, r.slug || undefined)} aria-label={`${r.name}, ${r.speed}. Open its book`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={r.image} alt="" loading="lazy" /><b>{r.name}</b><strong data-level={r.speed === speed || undefined}>{r.speed}</strong>
    </button></li>
  );
  return (
    <ol className={styles.race} ref={list} data-scrolls>
      {field.slice(0, ahead).map(row)}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <li data-own aria-current><span><img src={image} alt="" /><b>{name}</b><strong>{speed}</strong></span></li>
      {field.slice(ahead).map(row)}
    </ol>
  );
}

/** Everything it can choose from there, and the one picked up close, with what Champions changed about it. */
export function champMovePages({ entry, file, pick, onPick, name, saysOf, twoPages }: Yours & { file: ChampFile; name: string; saysOf: (move: string) => string | undefined; twoPages: boolean }): [ReactNode, ReactNode] {
  const known = champMoves(entry, file), changed = (m: KnownMove) => !!file.moves[m.name].was || !!file.moves[m.name].says;
  const ways = ([
    { key: "attacks", label: "Attacks", item: "muscle-band", moves: known.filter((m) => m.info![1] !== "status") }, { key: "status", label: "Status", item: "mental-herb", moves: known.filter((m) => m.info![1] === "status") },
    { key: "changed", label: "Changed", item: "metronome", moves: known.filter(changed) },
  ] as const).filter((w) => w.moves.length);
  const way = ways.find((w) => w.key === pick.way) ?? ways[0];
  if (!way) return [null, null];
  const shown = way.moves.find((m) => m.name === pick.move) ?? (twoPages ? strongest([...way.moves], entry.types) : undefined);
  const card = shown && <MoveCard key={shown.name} move={shown} types={entry.types} gen={9} name={name} says={file.moves[shown.name].says ?? saysOf(shown.name)} timed note={changeOf(file.moves[shown.name])} />;
  const list = (
    <div className={moveStyles.learned}>
      <div className={moveStyles.ways} role="group" aria-label="Kinds of moves">
        {ways.map((w) => <button key={w.key} aria-pressed={w === way} onClick={() => onPick({ ...pick, way: w.key, move: null })}><Icon name={w.item} />{w.label}</button>)}
      </div>
      <p>{way.key === "changed" ? "Different here than in Scarlet & Violet" : `${way.moves.length} to choose from. It takes four into battle.`}</p>
      <ul key={way.key} data-scrolls>
        {way.moves.map((m, i) => (
          <Fragment key={m.name}>
            <li style={{ "--i": Math.min(i, 16) } as CSSProperties}><button aria-pressed={m.name === shown?.name} onClick={() => onPick({ ...pick, way: way.key, move: !twoPages && m.name === shown?.name ? null : m.name })}><MoveBar {...m} /></button></li>
            {!twoPages && m.name === shown?.name && <li className={moveStyles.unfolded}>{card}</li>}
          </Fragment>
        ))}
      </ul>
    </div>
  );
  return twoPages ? [list, card] : [null, list];
}

/** Its own types first, then type by type, the strongest of each on top. */
export const champMoves = (entry: ChampOwn, file: ChampFile): KnownMove[] =>
  entry.moves.map((name): KnownMove => ({ name, info: file.moves[name].info })).sort((a, b) => {
    const [x, y] = [a.info!, b.info!], own = (t: string) => (entry.types.includes(t) ? entry.types.indexOf(t) : 9);
    return own(x[0]) - own(y[0]) || x[0].localeCompare(y[0]) || (y[2] ?? 0) - (x[2] ?? 0) || a.name.localeCompare(b.name);
  });

function changeOf({ info, was, says }: ChampFile["moves"][string]): string | undefined {
  const sure = (n: number | null | undefined) => (n ? `${n}%` : "never missing");
  const told = [
    was?.type && `${formatTerm(was.type)} type`, was?.power !== undefined && (was.power ? `${was.power} power` : "no set power"), was?.accuracy !== undefined && `${sure(was.accuracy)}${was.accuracy ? " accuracy" : ""}`,
  ].filter(Boolean);
  return told.length ? `In Scarlet & Violet it has ${told.join(" and ")}.` : says && info ? "It works a little differently in Scarlet & Violet." : undefined;
}
