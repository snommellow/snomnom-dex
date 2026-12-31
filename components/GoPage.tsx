import { useMemo, useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { Sparkles, Star } from "lucide-react";
import { cp, fits, hp, LEAGUES, MAX_LEVEL, raidMoves, stars, type GoEntry, type GoFile, type Ivs, type League } from "@/lib/go";
import { homePicture, menuIcon } from "@/lib/menuIcons";
import { goWeaknesses, goWeather } from "@/lib/typeChart";
import { TYPE_COLOR, typeIconUrl } from "@/lib/typeColors";
import { worldOf } from "@/lib/typeWorlds";
import { TypeBar } from "./TypeBar";
import styles from "./GoPage.module.css";

const STATS: [keyof Ivs, string][] = [["atk", "Attack"], ["def", "Defense"], ["hp", "HP"]];
const VERDICT = ["Has room to grow", "Decent", "Strong", "Amazing", "Perfect!"];
const MODES: ["raids" | League, string][] = [["raids", "Raids"], ["great", "Great"], ["ultra", "Ultra"], ["master", "Master"]];
const BEST: Ivs = { atk: 15, def: 15, hp: 15 };
const count = (n: number) => n.toLocaleString("en-US");

// The arc over the Pokémon, as wide as its picture: level 1 at the left end, 50 at the right.
const ARC = { r: 92, x: 100, y: 100 };
const spot = (level: number) => {
  const turn = Math.PI * (1 - (level - 1) / (MAX_LEVEL - 1));
  return [ARC.x + ARC.r * Math.cos(turn), ARC.y - ARC.r * Math.sin(turn)];
};

function LevelArc({ level, onLevel }: { level: number; onLevel: (level: number) => void }) {
  const held = useRef(false);
  const [x, y] = spot(level);
  function follow(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect(), unit = box.width / 200;
    const turn = Math.atan2(ARC.y * unit - (e.clientY - box.top), e.clientX - box.left - ARC.x * unit);
    // Just under either end still counts as that end.
    const t = turn < -Math.PI / 2 ? 0 : turn < 0 ? 1 : 1 - turn / Math.PI;
    onLevel(Math.round((1 + t * (MAX_LEVEL - 1)) * 2) / 2);
  }
  return (
    <div className={styles.arc}>
      <input type="range" className="sr-only" aria-label="Level" min={1} max={MAX_LEVEL} step={0.5} value={level} onChange={(e) => onLevel(Number(e.target.value))} />
      <svg viewBox="0 0 200 108" aria-hidden data-holds
        onPointerDown={(e) => { held.current = true; e.currentTarget.setPointerCapture(e.pointerId); follow(e); }}
        onPointerMove={(e) => { if (held.current) follow(e); }}
        onPointerUp={() => { held.current = false; }} onPointerCancel={() => { held.current = false; }}
      >
        <path className={styles.reach} d={`M8 100A92 92 0 0 1 192 100`} />
        <path className={styles.edge} d={`M8 100A92 92 0 0 1 192 100`} />
        <path className={styles.track} d={`M8 100A92 92 0 0 1 192 100`} />
        <path className={styles.done} d={`M8 100A92 92 0 0 1 ${x} ${y}`} />
        <circle className={styles.knob} cx={x} cy={y} r="6.5" />
      </svg>
    </div>
  );
}


// Yours: kept while turning from one page to another.
export interface GoPick { level: number; ivs: Ivs; mode: "raids" | League; shiny?: boolean }
export const FIRST_PICK: GoPick = { level: 40, ivs: BEST, mode: "raids" };
interface Yours { entry: GoEntry; pick: GoPick; onPick: (pick: GoPick) => void }

/** The catch screen: its CP at a level, and the appraisal. */
export function GoCatch({ entry, pick, onPick, image: usual, ground, fills }: Yours & {
  image: string;
  ground: ReactNode;
  // In an open book it has the left page to itself.
  fills: boolean;
}) {
  const { level, ivs, shiny } = pick;
  const setLevel = (level: number) => onPick({ ...pick, level }), setIvs = (ivs: Ivs) => onPick({ ...pick, ivs }), setShiny = (shiny: boolean) => onPick({ ...pick, shiny });
  const rated = stars(ivs);
  const image = shiny ? usual.replace("/other/home/", "/other/home/shiny/") : usual;
  return (
    <div className={fills ? styles.left : styles.top}>
      <div className={styles.scene}>
        <div className={styles.ground}>{ground}</div>
        <div className={styles.view}>
          <p className={styles.cp}><small>CP</small>{cp(entry, ivs, level)}</p>
          <LevelArc level={level} onLevel={setLevel} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={image} src={image} alt="" className={styles.pokemon} />
        </div>
        <p className={styles.level}>Level <b>{level}</b></p>
        {entry.shiny && image.includes("/home/") && (
          <button className={styles.shiny} aria-pressed={shiny} onClick={() => setShiny(!shiny)}><Sparkles size={18} aria-hidden />Shiny</button>
        )}
      </div>
      <div className={styles.appraisal}>
        <div className={styles.badge} data-perfect={rated === 4 || undefined}>
          <span aria-hidden>{[1, 0, 2].map((i) => <Star key={i} size={i === 1 ? 24 : i === 0 ? 34 : 24} data-on={Math.min(rated, 3) > [1, 0, 2].indexOf(i) || undefined} />)}</span>
          <b>{VERDICT[rated]}</b>
          <small>{hp(entry, ivs, level)} HP</small>
        </div>
        <div className={styles.bars}>
          {STATS.map(([stat, label]) => (
            <label key={stat} data-full={ivs[stat] === 15 || undefined}>
              <span>{label}<b>{ivs[stat]}</b></span>
              <i style={{ "--full": `${(ivs[stat] / 15) * 100}%` } as CSSProperties} />
              <input type="range" min={0} max={15} value={ivs[stat]} onChange={(e) => setIvs({ ...ivs, [stat]: Number(e.target.value) })} />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

// Where a Pokémon of each level comes from.
const MET: [level: number, from: string][] = [[15, "Field Research"], [20, "Raids and Eggs"], [25, "Raids in its weather"], [30, "The wild, at most"], [35, "The wild in its weather, at most"], [40, "Powered up"], [50, "Powered up with Candy XL"]];
const FULL = 350;

/** Its stats there, and its CP wherever it comes from. */
export function GoPower({ entry, pick, onPick }: Yours) {
  const weather = goWeather(entry.types);
  return (
    <div className={styles.page}>
      <dl className={styles.stats}>
        {STATS.map(([stat, label]) => (
          <div key={stat}><dt>{label}</dt><dd><i style={{ width: `${Math.min(100, (entry[stat] / FULL) * 100)}%` }} /></dd><dd>{entry[stat]}</dd></div>
        ))}
      </dl>
      <section>
        <h3>CP with these IVs</h3>
        <ul className={styles.levels}>
          {MET.map(([level, from]) => (
            <li key={level}><button aria-pressed={level === pick.level} onClick={() => onPick({ ...pick, level })}><b>Level {level}</b><span>{from}</span><strong>{count(cp(entry, pick.ivs, level))}</strong></button></li>
          ))}
        </ul>
      </section>
      <p className={styles.weather}><b>Stronger when it is</b>{weather.join(" or ").toLowerCase()}</p>
    </div>
  );
}

const MODE_NAME = { raids: "raids", great: "Great League", ultra: "Ultra League", master: "Master League" };
export function GoModes({ pick, onPick }: Omit<Yours, "entry">) {
  return (
    <div className={styles.modes} role="group" aria-label="Attacks in">
      {MODES.map(([key, label]) => <button key={key} aria-pressed={pick.mode === key} onClick={() => onPick({ ...pick, mode: key })}>{label}</button>)}
    </div>
  );
}

/** Its fast or charged attacks, with their numbers in raids or against trainers. */
export function GoAttacks({ entry, moves, mode, kind }: { entry: GoEntry; moves: GoFile["moves"]; mode: GoPick["mode"]; kind: "fast" | "charged" }) {
  const raids = mode === "raids", picks = raids ? raidMoves(entry, moves) : entry.ranks[mode]?.moves ?? [];
  // The picks first, everything else as the game lists it.
  const ids = [...entry[kind]].sort((a, b) => Number(picks.includes(b)) - Number(picks.includes(a)));
  return (
    <section className={styles.attacks}>
      <h3>{kind === "fast" ? "Fast attacks" : "Charged attacks"}</h3>
      <ul>
        {ids.map((id) => {
          const m = moves[id], n = raids ? m.raid : m.pvp;
          const time = raids ? m.raid && `${+(m.raid.ms / 1000).toFixed(2)} s` : m.pvp.turns ? `${m.pvp.turns} turn${m.pvp.turns > 1 ? "s" : ""}` : null;
          return (
            <li key={id} style={{ "--type": TYPE_COLOR[m.type], "--type-deep": worldOf(m.type).deep } as CSSProperties}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={typeIconUrl(m.type)} alt={m.type} />
              <div>
                <p><b>{m.name.replace(/ \(.*\)$/, "")}</b>{picks.includes(id) && <em>Best for {MODE_NAME[mode]}</em>}{entry.elite?.includes(id) && <small>Elite TM</small>}</p>
                {n && <dl><div><dt>Power</dt><dd>{n.power}</dd></div><div><dt>Energy</dt><dd>{n.energy > 0 ? `+${n.energy}` : n.energy}</dd></div>{time && <div><dt>Time</dt><dd>{time}</dd></div>}</dl>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** What to bring against it, and what to have it do. */
export function GoRaids({ entry, moves }: { entry: GoEntry; moves: GoFile["moves"] }) {
  const best = raidMoves(entry, moves);
  return (
    <div className={styles.page}>
      <section className={styles.card}>
        <h3>To beat it</h3>
        <p>It takes the most damage from:</p>
        <ul className={styles.weak}>
          {goWeaknesses(entry.types).map(({ type, times }) => <li key={type}><TypeBar type={type} end={`×${+times.toFixed(2)}`} /></li>)}
        </ul>
      </section>
      {best.length > 0 && (
        <section className={styles.card}>
          <h3>To fight with it</h3>
          <p>Its best attacks in raids:</p>
          <ul className={styles.pair}>{best.map((id) => <li key={id}><TypeBar type={moves[id].type}>{moves[id].name}</TypeBar></li>)}</ul>
        </section>
      )}
    </div>
  );
}

/** How it does in each league, and the IVs to look for. */
export function GoLeagues({ entry, moves, pick, onPick }: Yours & { moves: GoFile["moves"] }) {
  const all = useMemo(() => Object.fromEntries((Object.keys(LEAGUES) as League[]).map((l) => [l, fits(entry, LEAGUES[l].cap)])) as Record<League, ReturnType<typeof fits>>, [entry]);
  return (
    <div className={styles.page}>
      {(Object.keys(LEAGUES) as League[]).map((league) => {
        const best = all[league][0], rank = entry.ranks[league];
        const place = all[league].findIndex((f) => STATS.every(([s]) => f.ivs[s] === pick.ivs[s])) + 1;
        if (!best) return null;
        return (
          <section key={league} className={styles.card} data-league={league}>
            <header>
              <div><h3>{LEAGUES[league].name}</h3><p>{rank ? <>Ranked <b>#{count(rank.rank)}</b> of {count(rank.of)}</> : "Not ranked"}</p></div>
              <button onClick={() => onPick({ ...pick, ivs: best.ivs, level: best.level })} title="Set these IVs and level on the CP page">Use these</button>
            </header>
            <dl className={styles.best}>
              {STATS.map(([stat, label]) => <div key={stat}><dt>{label}</dt><dd>{best.ivs[stat]}</dd></div>)}
              <div><dt>Level</dt><dd>{best.level}</dd></div>
              <div><dt>CP</dt><dd>{count(best.cp)}</dd></div>
              <div><dt>Yours</dt><dd>{place ? `#${count(place)}` : "Too strong"}</dd></div>
            </dl>
            {rank && <ul className={styles.pair}>{rank.moves.map((id) => <li key={id}><TypeBar type={moves[id].type}>{moves[id].name.replace(/ \(.*\)$/, "")}</TypeBar></li>)}</ul>}
          </section>
        );
      })}
    </div>
  );
}

/** Everything it costs. */
export function GoCandy({ entry, nameOf, part }: { entry: GoEntry; nameOf: (id: number) => string; part: "costs" | "evolves" }) {
  const facts: [string, ReactNode][] = [
    ...(entry.buddyKm ? [["As a buddy", `1 Candy every ${entry.buddyKm} km`] as [string, string]] : []),
    ...(entry.second ? [["Second charged attack", `${count(entry.second.dust)} Stardust and ${entry.second.candy} Candy`] as [string, string]] : []),
    ...(entry.megaEnergy ? [["First Mega Evolution", `${entry.megaEnergy} Mega Energy`] as [string, string]] : []),
    ["Shiny", entry.shiny ? "Yes" : "Not so far"],
    ["Shadow", entry.shadow ? "Yes" : "Not so far"],
  ];
  if (part === "costs") return <dl className={styles.facts}>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
  return (
    <ul className={styles.evolves}>
      {entry.evolves!.map((e, i) => (
        <li key={i}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={menuIcon(e.to)} alt="" onError={(ev) => { if (ev.currentTarget.src !== homePicture(e.to)) ev.currentTarget.src = homePicture(e.to); }} />
          <p><b>{nameOf(e.to)}</b>{[e.candy && `${e.candy} Candy`, e.how].filter(Boolean).join(". ")}</p>
        </li>
      ))}
    </ul>
  );
}

export const GoCredit = () => <p className={styles.credit}>League rankings and moves by PvPoke. Raid moves are worked out from their power and speed.</p>;
