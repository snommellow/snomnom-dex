import { Fragment, type CSSProperties, type ReactNode } from "react";
import type { GameFacts, MoveBook, MoreMoves } from "@/lib/gameFacts";
import type { Game } from "@/lib/games";
import { itemIconUrl } from "@/lib/itemIcons";
import type { DetailsFile } from "@/lib/pokedexDetails";
import { textIn, type MoveInfo } from "@/lib/moves";
import type { PokemonDetails } from "@/lib/pokeapi";
import { formatTerm } from "@/lib/pokemonNames";
import { reachOf } from "@/lib/typeChart";
import { typeIconUrl } from "@/lib/typeColors";
import MoveCategoryIcon, { CATEGORY_LABEL } from "./MoveCategoryIcon";
import { GAMES } from "@/lib/games";
import { MoveBar, TypeBlock, colorsOf } from "./TypeBar";
import styles from "./MovesPage.module.css";

export interface KnownMove { name: string; how?: string; info?: MoveInfo }

const levelOf = (level: number) => (level === 0 ? "Evo." : `Lv. ${level}`);

/** The moves with what they were in that game. */
export const learned = (moves: NonNullable<PokemonDetails["levelUpMoves"]>, file: DetailsFile, game?: string): KnownMove[] =>
  moves.map((m) => ({ name: m.name, how: levelOf(m.level), info: file.past[game ?? ""]?.[m.name] ?? file.moves[m.name] }));

/** The one to show first, out of those in sight: what hits hardest, counting that its own types hit harder. */
export function strongest(moves: KnownMove[], types: string[]): KnownMove | undefined {
  const force = ({ info }: KnownMove) => (info?.[2] ?? 0) * (types.includes(info?.[0] ?? "") ? 1.5 : 1);
  return moves.reduce<KnownMove | undefined>((best, m) => (!best || force(m) > force(best) ? m : best), undefined);
}

export type Way = "level" | Exclude<keyof MoreMoves, "from">;
const WAYS: { key: Way; label: string; item: string }[] = [
  { key: "level", label: "Level up", item: "rare-candy" }, { key: "tm", label: "TMs", item: "tm-normal" }, { key: "egg", label: "Eggs", item: "mystery-egg" },
  { key: "tutor", label: "Tutor", item: "heart-scale" }, { key: "again", label: "Reminder", item: "big-mushroom" },
];
// Only the later one of these pairs had Move Tutors for all.
const TUTORS_IN: Record<string, string> = { GS: "Crystal", RS: "Emerald" };

/** The same for what it doesn't learn by itself. */
export const taught = (way: Exclude<Way, "level">, facts: GameFacts | undefined, book: MoveBook | null, game?: Game): KnownMove[] =>
  facts?.[way] && book ? facts[way].split(" ").map((n) => {
    const name = book.names[Number(n)], code = game?.code ?? "";
    return { name, how: way === "tm" ? book.machines[code]?.[Number(n)] : undefined, info: book.past[code]?.[name] ?? book.moves[name] };
  }) : [];

export interface MovePick { way: Way; move: string | null }

/** Every way it learns moves for the left page, and the chosen move for the right. On a phone the move unfolds in the list. */
export function movePages({ level, facts, book, game, types, name, nameOf, twoPages, pick, onPick }: {
  level: KnownMove[]; facts?: GameFacts; book: MoveBook | null; game?: Game; types: string[]; name: string;
  nameOf: (id: number) => string;
  twoPages: boolean;
  pick: MovePick;
  onPick: (pick: MovePick) => void;
}): [list: ReactNode, card: ReactNode] {
  const ways = WAYS.map((w) => ({ ...w, moves: w.key === "level" ? level : taught(w.key, facts, book, game) })).filter((w) => w.moves.length);
  const way = ways.find((w) => w.key === pick.way) ?? ways[0];
  if (!way) return [null, null];
  const { key, moves } = way, where = game ? ` in ${key === "tutor" && TUTORS_IN[game.code] || game.name}` : "";
  const kinds = [["TM", "TMs"], ["TR", "TRs"], ["HM", "HMs"]].filter(([start]) => moves.some((m) => m.how?.startsWith(start))).map(([, many]) => many).join(" and ");
  const note = {
    level: "Learned by leveling up", tm: `Taught with ${kinds}`, tutor: "Taught by Move Tutors", again: "Taught by the Move Reminder",
    egg: `${facts?.from ? nameOf(facts.from) : name} can hatch knowing these`,
  }[key] + where;

  const shown = moves.find((m) => m.name === pick.move) ?? (twoPages ? strongest(moves.slice(0, 8), types) : undefined);
  const at = game ? GAMES.indexOf(game) : GAMES.length - 1, says = shown && textIn(book?.says[shown.name], at);
  const card = shown && (
    <MoveCard
      key={shown.name} move={shown} types={types} gen={game?.gen ?? 9} name={name} says={says?.text}
      quotes={says && says.from > at ? GAMES[says.from].name : undefined} timed={game?.code !== "PLA" && game?.code !== "ZA"}
    />
  );
  const list = (
    <div className={styles.learned}>
      {ways.length > 1 && (
        <div className={styles.ways} role="group" aria-label="How it learns them">
          {ways.map((w) => (
            <button key={w.key} aria-pressed={w === way} onClick={() => onPick({ way: w.key, move: null })}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={itemIconUrl(w.item)} alt="" />{w.label}
            </button>
          ))}
        </div>
      )}
      <p>{note}</p>
      <ul key={key} data-scrolls>
        {moves.map((m, i) => (
          <Fragment key={m.name}>
            <li style={{ "--i": Math.min(i, 16) } as CSSProperties}>
              {/* On a phone a second tap folds it up again. */}
              <button aria-pressed={m.name === shown?.name} onClick={() => onPick({ way: key, move: !twoPages && m.name === shown?.name ? null : m.name })}><MoveBar {...m} /></button>
            </li>
            {!twoPages && m.name === shown?.name && <li className={styles.unfolded}>{card}</li>}
          </Fragment>
        ))}
      </ul>
    </div>
  );
  return twoPages ? [list, card] : [null, list];
}

/** One move up close: its bar, grown to fill the page. */
export function MoveCard({ move, types, gen, says, quotes, name, timed, note }: {
  move: KnownMove; types: string[]; gen: number; name: string;
  says?: string;
  // The game that wrote it, if this one had no words for its moves yet.
  quotes?: string;
  // Whether accuracy and PP count in this game.
  timed: boolean;
  // What else there is to know about it.
  note?: string;
}) {
  if (!move.info) return null;
  const [type, category, power, accuracy, pp] = move.info, attack = category !== "status";
  const reach = attack ? reachOf(move.name, type, gen) : { strong: [], weak: [], none: [] };
  const boosted = attack && !!power && types.includes(type);
  const numbers: [string, string][] = [
    ...(attack && (power || timed) ? [["Power", power ? String(power) : "Varies"] as [string, string]] : []),
    ...(timed && pp ? [["Accuracy", accuracy ? `${accuracy}%` : attack ? "Sure hit" : "–"], ["PP", String(pp)]] as [string, string][] : []),
  ];
  return (
    <article className={styles.card} style={colorsOf(type)}>
      <header>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={typeIconUrl(type)} alt="" />
        <div>
          <h3 style={{ "--len": Math.max(8, formatTerm(move.name).length) } as CSSProperties}>{formatTerm(move.name)}</h3>
          <p>{formatTerm(type)}<span><MoveCategoryIcon category={category} />{CATEGORY_LABEL[category]}</span></p>
        </div>
      </header>
      {numbers.length > 0 && <dl>{numbers.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
      <div className={styles.about}>
        {says && <p className={styles.says}>{says}{quotes && <small>From {quotes}</small>}</p>}
        {note && <p className={styles.boost}>{note}</p>}
        {boosted && <p className={styles.boost}>{name} is {formatTerm(type)} type too, so it hits like <b>{Math.floor(power * 1.5)}</b></p>}
        {([["Super effective", reach.strong], ["Not very effective", reach.weak], ["No effect", reach.none]] as const).map(([label, hit]) => hit.length > 0 && (
          <section key={label}><h4>{label}</h4><p>{hit.map((t) => <TypeBlock key={t} type={t} />)}</p></section>
        ))}
      </div>
    </article>
  );
}
