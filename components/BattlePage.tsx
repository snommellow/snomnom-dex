import { useState, type CSSProperties } from "react";
import { formatTerm } from "@/lib/pokemonNames";
import { guards, reachOf, typesIn, weaknesses } from "@/lib/typeChart";
import type { KnownMove } from "./MovesPage";
import { MoveBar, TypeBar, TypeBlock } from "./TypeBar";
import styles from "./BattlePage.module.css";

const TIMES: Record<string, string> = { 0.5: "½", 0.25: "¼", 0.125: "⅛" };
// Everything on a page shares its height, so few types get tall bars and many still fit.
const shares = (rows: number, titles: number) => ({ "--rows": rows, "--titles": titles }) as CSSProperties;

/** What every type does to it. */
export function BattleGuard({ types, abilities, gen, game }: { types: string[]; abilities: string[]; gen: number; game?: string }) {
  const matter = abilities.some((a) => guards(a, types, gen));
  const [picked, setPicked] = useState(abilities[0]);
  const hits = weaknesses(types, gen, picked, game).sort((a, b) => b.times - a.times);
  const groups = ([
    ["Weak to", hits.filter((h) => h.times > 1)], ["Resists", hits.filter((h) => h.times < 1 && h.times > 0).reverse()], ["Not hurt by", hits.filter((h) => h.times === 0)],
  ] as const).filter(([, own]) => own.length);
  const plain = hits.filter((h) => h.times === 1);
  return (
    <section className={styles.half} style={shares(groups.reduce((n, [, own]) => n + Math.ceil(own.length / 2), 0), groups.length + (matter ? 1.5 : 0) + (plain.length > 10 ? 2.9 : 2))}>
      {matter && (
        <div className={styles.abilities} role="group" aria-label="With the ability">
          {abilities.map((a) => <button key={a} aria-pressed={a === picked} onClick={() => setPicked(a)}>{formatTerm(a)}</button>)}
        </div>
      )}
      {groups.map(([title, own]) => (
        <div key={title}>
          <h3>{title}</h3>
          <ul className={styles.two}>{own.map((h) => <li key={h.type}><TypeBar type={h.type} end={`×${TIMES[h.times] ?? h.times}`} /></li>)}</ul>
        </div>
      ))}
      {plain.length > 0 && <div><h3>Normal damage</h3><p className={styles.plain}>{plain.map((h) => <TypeBlock key={h.type} type={h.type} />)}</p></div>}
    </section>
  );
}

/** Its best attack of each type that is super effective on anyone. */
function bestOf(moves: KnownMove[], gen: number) {
  const best = new Map<string, KnownMove>();
  for (const m of moves) {
    if (!m.info || m.info[1] === "status" || !reachOf(m.name, m.info[0], gen).strong.length) continue;
    const other = best.get(m.info[0]);
    if (!other || (m.info[2] ?? 0) > (other.info![2] ?? 0)) best.set(m.info[0], m);
  }
  return [...best].map(([type, m]) => ({ type, m, strong: reachOf(m.name, type, gen).strong })).sort((a, b) => b.strong.length - a.strong.length || (b.m.info![2] ?? 0) - (a.m.info![2] ?? 0));
}

/** What it is good against: with what it learns by itself, and then the fewest TMs that reach the rest. */
export function BattleAttacks({ moves, machines, gen, name, rest: others = "TMs", none = `Nothing ${name} learns by leveling up` }: {
  moves: KnownMove[]; machines: KnownMove[]; gen: number; name: string;
  // What the second list is, and who has nothing for the first.
  rest?: string; none?: string;
}) {
  const own = bestOf(moves, gen), taught: typeof own = [];
  const left = new Set(typesIn(gen));
  own.forEach((r) => r.strong.forEach((t) => left.delete(t)));
  const news = (r: (typeof own)[number]) => r.strong.filter((t) => left.has(t)).length;
  for (let rest = bestOf(machines, gen); (rest = rest.filter(news)).length;) {
    const next = rest.reduce((a, b) => (news(b) > news(a) ? b : a));
    taught.push(next);
    next.strong.forEach((t) => left.delete(t));
  }
  const list = (rows: typeof own) => (
    <ul className={styles.attacks}>
      {rows.map(({ type, m, strong }) => (
        <li key={type}><MoveBar {...m} /><p aria-label="Super effective on">{strong.map((t) => <TypeBlock key={t} type={t} />)}</p></li>
      ))}
    </ul>
  );
  return (
    <section className={styles.half} style={shares((own.length + taught.length) * 1.3 + Math.ceil(left.size / 3), 1 + (taught.length ? 1 : 0) + (left.size ? 1 : 0))}>
      <div>
        <h3>Strong against</h3>
        {own.length ? list(own) : <p className={styles.nothing}>{none} is super effective on anyone.</p>}
      </div>
      {taught.length > 0 && <div><h3>And with {others}</h3>{list(taught)}</div>}
      {left.size > 0 && <div><h3>No strong move for</h3><ul className={styles.three}>{[...left].map((t) => <li key={t}><TypeBar type={t} /></li>)}</ul></div>}
    </section>
  );
}
