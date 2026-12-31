"use client";

// The pages of a trainer's book.
import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { stillUrl } from "@/lib/adventures";
import { GAME_DEXES } from "@/lib/gameDexes";
import { gameOf } from "@/lib/games";
import { menuIcon } from "@/lib/menuIcons";
import { formatTerm } from "@/lib/pokemonNames";
import { pictureUrl, type Battle, type Member, type TrainerSprite } from "@/lib/trainerBooks";
import { fighterKey, gamesOf, moveSlug, shelfOf, type ShelfTrainer, type TrainerFile } from "@/lib/trainerShelf";
import { TypeBar, TypeBlock } from "./TypeBar";
import styles from "./TrainerPages.module.css";

interface Shared { file: TrainerFile; trainer: ShelfTrainer; twoPages: boolean }
const both = (twoPages: boolean, left: ReactNode, right: ReactNode): [ReactNode, ReactNode] => (twoPages ? [left, right] : [null, <div key="both" className={styles.both}>{left}{right}</div>]);
const top = (b: Battle) => Math.max(...b.team.map((m) => m.level));
const gameColor = (code: string) => GAME_DEXES.find((d) => d.code === code)?.color;
const GameTag = ({ code }: { code: string }) => <span className={styles.tag} style={{ "--g": gameColor(code) } as CSSProperties}>{gameOf(code)!.name}</span>;

/** The game whose teams are shown: the one asked for, or the newest they battle in. */
export const lastTeamGame = (file: TrainerFile, asked?: string) => (asked && file.battles.some((b) => b.game === asked) ? asked : file.battles[file.battles.length - 1]?.game);
const strongest = (battles: Battle[]) => battles.reduce<Battle | undefined>((best, b) => (!best || top(b) > top(best) || (top(b) === top(best) && b.team.length > best.team.length) ? b : best), undefined);
const Icons = ({ team, file }: { team: Member[]; file: TrainerFile }) => (
  <span className={styles.icons}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {team.map((m, i) => <img key={i} src={file.who[fighterKey(m)].image} alt={file.who[fighterKey(m)].name} loading="lazy" />)}
  </span>
);

export function bioPage({ trainer, file, game, portrait, status, onTeams }: { trainer: ShelfTrainer; file: TrainerFile | null; game?: string; portrait: ReactNode; status: ReactNode; onTeams: () => void }) {
  const { name, region, type } = trainer, some = file?.jobs.filter((j) => !game || !j.games || gamesOf(j)!.includes(game)) ?? [], jobs = some.length ? some : file?.jobs ?? [];
  const best = file && strongest(game && file.battles.some((b) => b.game === game) ? file.battles.filter((b) => b.game === game) : file.battles), first = gameOf(trainer.games[0]);
  const looks = file && !portrait ? file.games.flatMap((g) => file.sprites.find((s) => s.game === g && s.kind === "battle") ?? []) : [];
  const facts: [string, ReactNode][] = file ? [
    ...(file.from ? [["Comes from", file.from] as [string, ReactNode]] : []),
    ...(first ? [["First seen in", first.name] as [string, ReactNode]] : []),
    ...(file.ja ? [["In Japanese", <span key="ja" lang="ja">{file.ja}</span>] as [string, ReactNode]] : []),
  ] : [];
  return (
    <div className={styles.bio}>
      {portrait && <div className={styles.window}>{portrait}</div>}
      <div className={styles.plate} style={{ "--len": Math.max(7, name.length) } as CSSProperties}>
        <p>{region === "Universal" ? "Trainer class" : shelfOf(region).title}</p>
        <h2 aria-label={name}>{name.split(" ").map((word, w) => <span key={w} aria-hidden>{[...word].map((letter, i) => <i key={i} style={{ "--i": i + w * 3 } as CSSProperties}>{letter}</i>)}</span>)}</h2>
        {type && <TypeBar type={type} />}
      </div>
      <div className={styles.about}>
        {status}
        {file && jobs.length > 0 && (
          <ul className={styles.jobs}>
            {jobs.map((job, i) => (
              <li key={i} style={{ "--i": i } as CSSProperties}>
                <b>{job.title}</b>{job.at && <span>{job.at}</span>}
                {job.games && jobs.length > 1 && <p>{gamesOf(job)!.map((g) => <GameTag key={g} code={g} />)}</p>}
              </li>
            ))}
          </ul>
        )}
        {facts.length > 0 && <dl className={styles.facts}>{facts.map(([what, is]) => <div key={what}><dt>{what}</dt><dd>{is}</dd></div>)}</dl>}
        {looks.length > 1 && <div className={styles.years} data-roomy={(!best && !jobs.length) || undefined} title="Through the years">{looks.slice(-6).map((s) => <Drawn key={s.file[0]} sprite={s} />)}</div>}
        {file && best && (
          <button className={styles.best} data-roomy={(!portrait && looks.length < 2 && jobs.length < 3) || undefined} onClick={onTeams}>
            <b>Strongest team</b><small>Lv. {top(best)}, {gameOf(best.game)!.name}</small>
            <Icons team={best.team} file={file} />
          </button>
        )}
        {file && !jobs.length && <p className={styles.plain}>Not one person but many: you meet a {name} again and again, each with a team of their own.</p>}
        {file?.credit && <p className={styles.credit}>Sprite by {file.credit}, on Pokémon Showdown</p>}
      </div>
    </div>
  );
}

/** Which battle, and what you started with where that changes the team. */
export interface TeamPick { battle?: number; starter?: string }

export function teamPages({ file, trainer, twoPages, game, pick, onPick, ground }: Shared & { game: string; pick: TeamPick; onPick: (pick: TeamPick) => void; ground: ReactNode }): [ReactNode, ReactNode] {
  const all = file.battles.filter((b) => b.game === game);
  // Your three, and in Yellow what his Eevee grew into.
  const starters = [...new Set(all.flatMap((b) => b.starter ?? []))].sort((a, b) => Number(a) - Number(b)), starter = starters.includes(pick.starter ?? "") ? pick.starter! : starters[0];
  const eevee = (s?: string) => Number(s) > 133 && Number(s) < 137, yellow = starters.some(eevee);
  const shown = all.filter((b) => (b.starter ? b.starter === starter : !yellow || !starter || b.team.some((m) => m.id === "133") === eevee(starter)));
  const at = Math.min(pick.battle ?? shown.length - 1, shown.length - 1), battle = shown[at], key = `${game} ${starter} ${at}`;
  const nameOf = (m: Member) => file.who[fighterKey(m)].name;

  const left = (
    <section key="left" className={styles.battles}>
      <div className={styles.arena}>
        <div className={styles.ground}>{ground}</div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {trainer.art && <img src={pictureUrl(trainer.art, 400)} alt="" referrerPolicy="no-referrer" className={styles.caller} />}
        <div key={key} className={styles.lineup} data-n={battle.team.length} data-alone={!trainer.art || undefined}>
          {battle.team.map((m, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={file.who[fighterKey(m)].image} alt={nameOf(m)} style={{ "--i": i } as CSSProperties} />
          ))}
        </div>
      </div>
      {starters.length > 1 && (
        <div className={styles.starters} role="group" aria-label="What changes the team">
          {[["You chose", starters.filter((s) => !eevee(s))], ["Eevee became", starters.filter(eevee)]].map(([label, list]) => list.length > 0 && (
            <span key={label as string}>
              <b>{label}</b>
              {(list as string[]).map((s) => (
                <button key={s} aria-pressed={s === starter} onClick={() => onPick({ starter: s, battle: eevee(s) === eevee(starter) ? pick.battle : undefined })} aria-label={`Number ${s}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={menuIcon(Number(s))} alt="" />
                </button>
              ))}
            </span>
          ))}
        </div>
      )}
      <ol className={styles.list} data-n={shown.length > 1 ? undefined : 1}>
        {shown.map((b, i) => (
          <li key={i}>
            <button aria-pressed={i === at} onClick={() => onPick({ ...pick, starter, battle: i })}>
              <b>Lv. {top(b)}</b>{b.at && <span>{b.at}</span>}<Icons team={b.team} file={file} />
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
  const right = (
    <ul key={`right ${key}`} className={styles.team} data-n={battle.team.length}>
      {battle.team.map((m, i) => {
        const who = file.who[fighterKey(m)], tera = m.extra?.startsWith("tera ") && m.extra.slice(5);
        return (
          <li key={i} style={{ "--i": i } as CSSProperties}>
            <Link href={`/pokedex#${encodeURIComponent(who.to)}`} className={styles.who} title={`Open ${who.name} in the Pokédex`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={who.image} alt="" />
              <span><b data-long={who.name.length > 12 || undefined}>{who.name}</b><em>Lv. {m.level}{who.types.map((t) => <TypeBlock key={t} type={t} />)}</em></span>
            </Link>
            <div className={styles.kit}>
              {(tera || m.item) && <p>{tera && <span className={styles.tera}>Tera <TypeBlock type={tera} /></span>}{m.item && <span className={styles.item}>Holds {m.item}</span>}</p>}
              {m.moves
                ? <div className={styles.moves}>{m.moves.map((move) => { const slug = moveSlug(move); return <span key={move} style={{ "--len": Math.max(9, move.length) } as CSSProperties}><TypeBar type={(file.past[game]?.[slug] ?? file.moves[slug])?.[0] ?? "normal"}>{move}</TypeBar></span>; })}</div>
                : <p className={styles.untold}>The wikis don&apos;t list its moves.</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
  return both(twoPages, left, right);
}

const LOOKS = { battle: "In battle", map: "On the map", face: "Close up" };
const bestSprite = (sprites: TrainerSprite[], game: string) => ["battle", "face", "map"].flatMap((kind) => sprites.filter((s) => s.game === game && s.kind === kind))[0];
const Drawn = ({ sprite, className }: { sprite: TrainerSprite; className?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={pictureUrl(sprite.file, sprite.file[1] <= 640 ? "whole" : 300)} alt="" loading="lazy" referrerPolicy="no-referrer" className={className} onError={(e) => { const whole = pictureUrl(sprite.file, "whole"); if (e.currentTarget.src !== whole) e.currentTarget.src = whole; }} data-pixels={Math.max(sprite.file[1], sprite.file[2]) <= 160 || undefined} />
);

/** Game by game: how they looked, what they did there and how strong they got. */
export function gamePages({ file, trainer, twoPages, game, onOpen }: Shared & { game?: string; onOpen?: (code: string) => void }): [ReactNode, ReactNode] {
  const stops = file.games.map((code) => {
    const battles = file.battles.filter((b) => b.game === code), best = strongest(battles), sprite = bestSprite(file.sprites, code);
    const jobs = file.jobs.filter((j) => !j.games || gamesOf(j)!.includes(code)), inside = (
      <>
        <span className={styles.look}>{sprite ? <Drawn sprite={sprite} /> : trainer.art && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={pictureUrl(trainer.art, 300)} alt="" loading="lazy" referrerPolicy="no-referrer" />
        )}</span>
        <span className={styles.what}>
          <b>{gameOf(code)!.name}</b>
          <span>{jobs.length ? jobs.map((j) => (j.at ? `${j.title}, ${j.at}` : j.title)).join("; ") : best ? "Here for a battle" : "Makes an appearance"}</span>
          {best && <small>Up to Lv. {top(best)}</small>}
        </span>
        {best && <Icons team={best.team} file={file} />}
      </>
    ), style = { "--g": gameColor(code) } as CSSProperties;
    return <li key={code} style={style} data-here={code === game || undefined}>{best && onOpen ? <button onClick={() => onOpen(code)} aria-label={`${gameOf(code)!.name}: see the team`}>{inside}</button> : <div>{inside}</div>}</li>;
  });
  const half = Math.ceil(stops.length / 2);
  if (!twoPages) return [null, <ol key="all" className={styles.stops}>{stops}</ol>];
  const page = (list: ReactNode[], key: string) => <ol key={key} className={styles.stops} data-few={half < 3 || undefined}>{list}</ol>;
  return stops.length > 1 ? [page(stops.slice(0, half), "left"), page(stops.slice(half), "right")] : [page(stops, "left"), <Beside key="beside" file={file} />];
}
/** With a single game to tell about, the page beside it says who is on their side. */
const Beside = ({ file }: { file: TrainerFile }) => {
  const ids = [...new Map(file.battles.flatMap((b) => b.team).map((m) => [fighterKey(m), m])).values()];
  return ids.length ? <div className={styles.beside}><h4>Pokémon they battle with</h4><Icons team={ids} file={file} /></div> : <p className={styles.plain}>{file.jobs.length ? "No battle with them is known: this is all the games show." : "Every one of them brings a team of their own."}</p>;
};

export function spritePages({ file, twoPages, game, pick, onPick, ground }: Shared & { game?: string; pick: string | null; onPick: (path: string) => void; ground: ReactNode }): [ReactNode, ReactNode] {
  const inGame = file.sprites.filter((s) => !game || s.game === game), list = inGame.length ? inGame : file.sprites;
  const shown = list.find((s) => s.file[0] === pick) ?? bestSprite(list, list[list.length - 1].game);
  const left = (
    <section key="left" className={styles.screen}>
      <div><div className={styles.ground}>{ground}</div><Drawn key={shown.file[0]} sprite={shown} className={styles.star} /></div>
      <p><GameTag code={shown.game} />{LOOKS[shown.kind]}</p>
    </section>
  );
  const right = (
    <ul key="right" className={styles.album}>
      {list.map((s) => <li key={s.file[0]}><button aria-pressed={s === shown} onClick={() => onPick(s.file[0])} aria-label={`${gameOf(s.game)!.name}, ${LOOKS[s.kind].toLowerCase()}`}><Drawn sprite={s} /><span>{gameOf(s.game)!.name}</span></button></li>)}
    </ul>
  );
  return both(twoPages, left, right);
}

/** What they were like on television, one picture for each Pokémon of theirs. */
export function animePages({ file, trainer, twoPages, pick, onPick }: Shared & { pick: number | null; onPick: (id: number) => void }): [ReactNode, ReactNode] {
  const shown = file.anime.find((a) => a.id === pick) ?? file.anime[0];
  const left = (
    <section key="left" className={styles.screen} data-film>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div><img key={shown.id} src={stillUrl(shown.still)} alt={`${trainer.name}'s ${shown.name}`} referrerPolicy="no-referrer" className={styles.still} /></div>
      <p><b>{shown.name}</b>in the anime</p>
    </section>
  );
  const right = (
    <ul key="right" className={styles.partners} data-few={file.anime.length < 5 || undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {file.anime.map((a) => <li key={a.id}><button aria-pressed={a === shown} onClick={() => onPick(a.id)}><img src={stillUrl(a.still)} alt="" loading="lazy" referrerPolicy="no-referrer" /><b>{formatTerm(a.name)}</b></button></li>)}
    </ul>
  );
  return both(twoPages, left, right);
}
