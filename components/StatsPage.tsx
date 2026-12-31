import type { CSSProperties, ReactNode } from "react";
import type { Game } from "@/lib/games";
import { itemIconUrl, STAT_ITEM } from "@/lib/itemIcons";
import { ordinal, rangeAt, totalOf, type Standing, type Stats } from "@/lib/standings";
import styles from "./StatsPage.module.css";

// Clockwise from the top, as on the games' summary screen.
const SIX = ["HP", "Attack", "Defense", "Speed", "Sp. Def", "Sp. Atk"];
// Red and Blue had one Special instead of two.
const FIVE = ["HP", "Attack", "Defense", "Speed", "Special"];
// Reaches the rim at 160, or at the best stat shown when that is higher.
const RIM = 160;
// Their stats grow by rules of their own.
const OWN_RULES = new Set(["PLA", "LGPE"]);

// The level the slider is at, and whether the page shows that or the base stats.
export interface StatPick { level: number; grown: boolean; versus: string }
export const FIRST_STATS: StatPick = { level: 50, grown: false, versus: "average" };
/** Someone to compare with; without stats it is still being looked up. */
export interface Rival { key: string; name: string; image: string; stats?: Stats }

interface Props {
  stats: Stats;
  standing?: Standing;
  game?: Game;
  rivals: Rival[];
  pick: StatPick;
  onPick: (pick: StatPick) => void;
  twoPages: boolean;
}

// eslint-disable-next-line @next/next/no-img-element
const Vitamin = ({ stat }: { stat: string }) => <img src={itemIconUrl(STAT_ITEM[stat])} alt="" className={styles.item} />;

/** Next to someone else on the left page; among everyone, or at a level, on the right. */
export function statPages(props: Props): [ReactNode, ReactNode] {
  const { standing, rivals, pick, stats, twoPages } = props;
  const all: Rival[] = [
    ...(standing ? [{ key: "average", name: "average", image: itemIconUrl("poke-ball"), stats: stats.map((s, i) => ({ name: s.name, value: standing.average[i] })) }] : []),
    ...rivals,
  ];
  const rival = all.find((r) => r.key === pick.versus) ?? all[0];
  const left = <Beside key="beside" {...props} rivals={all} rival={rival} />, right = <Numbers key="numbers" {...props} />;
  return twoPages ? [left, right] : [null, <div key="both" className={styles.both}>{left}{right}</div>];
}

const point = (i: number, r: number, of = 6) => {
  const a = (i * Math.PI * 2) / of - Math.PI / 2;
  return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
};

function Beside({ stats, rivals, rival, pick, onPick }: Props & { rival?: Rival }) {
  const order = stats.length === 5 ? FIVE : SIX;
  const valueIn = (from: Stats | undefined, name: string) => from?.find((s) => s.name === name)?.value ?? 0;
  const theirs = rival?.stats;
  const rim = Math.max(RIM, ...stats.map((s) => s.value), ...(theirs ?? []).map((s) => s.value));
  const ring = (r: number) => order.map((_, i) => point(i, r, order.length).map((n) => n.toFixed(2)).join()).join(" ");
  const shape = (from: Stats) => order.map((name, i) => point(i, (valueIn(from, name) / rim) * 48, order.length).map((n) => n.toFixed(2)).join()).join(" ");
  const off = theirs && totalOf(stats) - totalOf(theirs);
  return (
    <section className={styles.beside}>
      <div className={styles.hexagon}>
        <svg viewBox="0 0 100 100" aria-hidden>
          <polygon points={ring(48)} className={styles.back} />
          {[16, 32].map((r) => <polygon key={r} points={ring(r)} className={styles.line} />)}
          {order.map((name, i) => { const [x, y] = point(i, 48, order.length); return <line key={name} x1="50" y1="50" x2={x} y2={y} className={styles.line} />; })}
          <polygon points={shape(stats)} className={styles.own} />
          {theirs && <polygon key={rival.key} points={shape(theirs)} className={styles.theirs} />}
        </svg>
        <dl>
          {order.map((name, i) => {
            const [x, y] = point(i, 1, order.length), more = valueIn(stats, name) - valueIn(theirs, name);
            return (
              <div key={name} style={{ "--x": x - 50, "--y": y - 50 } as CSSProperties}>
                <Vitamin stat={name} /><dt>{name}</dt>
                <dd>{theirs ? <More by={more} /> : "–"}</dd>
              </div>
            );
          })}
        </dl>
      </div>
      {rival && (
        <div className={styles.versus}>
          <p><i aria-hidden />Next to {rival.key === "average" ? "the average" : rival.name}{off !== undefined && <b><More by={off} /> in total</b>}</p>
          {rivals.length > 1 && (
            <div role="group" aria-label="Compare with">
              {rivals.map((r) => (
                <button key={r.key} aria-pressed={r === rival} aria-label={r.name} title={r.key === "average" ? "Average" : r.name} onClick={() => onPick({ ...pick, versus: r.key })}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.image} alt="" data-small={r.key === "average" || undefined} />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

const More = ({ by }: { by: number }) => <span className={styles.more} data-by={by > 0 ? "more" : by < 0 ? "less" : undefined}>{by > 0 ? `+${by}` : by < 0 ? `−${-by}` : "Same"}</span>;

function Numbers({ stats, standing, game, pick, onPick }: Props) {
  const levels = game && !OWN_RULES.has(game.code), level = levels && pick.grown ? pick.level : 0;
  const best = Math.max(...stats.map((s) => s.value)), top = Math.max(RIM, best);
  const ranges = stats.map((s): [number, number] => (level ? rangeAt(s.name, s.value, level, game!.gen) : [s.value, s.value]));
  // Measured against level 100, so they grow along with it.
  const rim = level ? Math.max(rangeAt("Attack", RIM, 100, game!.gen)[1], ...stats.map((s) => rangeAt(s.name, s.value, 100, game!.gen)[1])) : top;
  const last = standing && standing.places[stats.length];
  return (
    <section className={styles.numbers}>
      {levels && (
        <div className={styles.levels}>
          <button aria-pressed={!level} onClick={() => onPick({ ...pick, grown: false })}>Base</button>
          <label data-holds data-on={level > 0 || undefined}>
            <b>Lv. {pick.level}</b>
            <input
              type="range" min={1} max={100} value={pick.level} aria-label="Level" style={{ "--at": (pick.level - 1) / 99 } as CSSProperties}
              onPointerDown={() => onPick({ ...pick, grown: true })} onClick={() => onPick({ ...pick, grown: true })} onChange={(e) => onPick({ ...pick, level: Number(e.target.value), grown: true })}
            />
          </label>
        </div>
      )}
      <p>{level ? `The lowest and highest it can have at Lv. ${level}` : standing ? `Its place out of ${standing.of} in ${game?.name}` : "Its base stats"}</p>
      <ul data-level={level || undefined}>
        {stats.map((s, i) => {
          const [low, high] = ranges[i], place = standing?.places[i];
          return (
            <li key={s.name} style={{ "--i": i } as CSSProperties} data-best={s.value === best || undefined}>
              <Vitamin stat={s.name} />
              <b>{s.name}</b>
              <span><i key={level ? "grown" : "base"} style={{ width: `${(high / rim) * 100}%` }}>{level > 0 && <em style={{ width: `${(low / high) * 100}%` }} />}</i></span>
              {!level && place && <small data-top={place <= 10 || undefined}>{ordinal(place)}</small>}
              <strong>{level && low !== high ? `${low}–${high}` : low}</strong>
            </li>
          );
        })}
      </ul>
      <div className={styles.total}>
        <p>Total <b>{totalOf(stats)}</b></p>
        <p>{last ? <>Overall <b>{ordinal(last)}</b></> : <>Best stat <b>{stats.find((s) => s.value === best)!.name}</b></>}</p>
      </div>
    </section>
  );
}
