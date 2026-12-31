"use client";

import { useEffect, useId, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { Flag, Pencil, X } from "lucide-react";
import { GAMES, gameOf } from "@/lib/games";
import { homePicture, menuIcon } from "@/lib/menuIcons";
import { longest, MEMORY, namesOf, nicknames, roadOf, type Famous, type Nickname } from "@/lib/nicknames";
import type { EvolutionStep } from "@/lib/pokeapi";
import { formatName } from "@/lib/pokemonNames";
import { loadShared, reportName, shareName, SHARING, takeBack, type SharedName, type Trouble } from "@/lib/sharedNames";
import styles from "./NicknamePage.module.css";

/** What is being written, for whom; `gone` is the one just let go of, which can still come back. */
export interface NamePick { id?: number; name?: string; game?: string; memory?: string; editing?: string; just?: string; gone?: Nickname; share?: boolean; failed?: boolean }
export const FIRST_NAME: NamePick = {};
const NOT_SHARED: Record<Trouble, (name: string) => string> = {
  word: (n) => `${n} is saved for you, but that name can't be shared.`,
  letters: (n) => `${n} is saved for you. Names with those signs can't be shared.`,
  contact: (n) => `${n} is saved for you. It looks like a number or an address, so it isn't shared.`,
  offline: (n) => `${n} is saved for you, but sharing didn't work. Change it to try again.`,
};

interface Props {
  id: number;
  name: string;
  picture: string;
  steps: Pick<EvolutionStep, "id" | "name" | "fromId">[];
  famous: Famous[];
  // The games it is in, and the one the book is open at.
  available: string[];
  game?: string;
  ground: ReactNode;
  pick: NamePick;
  onPick: (pick: NamePick) => void;
  onOpen: (id: number) => void;
  twoPages: boolean;
}

export default function NicknamePage({ side, ...props }: Props & { side: "left" | "right" | "both" }) {
  const all = useSyncExternalStore(nicknames.subscribe, nicknames.get, nicknames.none);
  // What was being written about someone else stays with them.
  const pick = props.pick.id === props.id ? props.pick : FIRST_NAME;
  const onPick = (next: NamePick) => props.onPick({ ...next, id: props.id });
  const steps = props.steps.length ? props.steps : [{ id: props.id, name: props.name.toLowerCase(), fromId: null }];
  const shared = { ...props, steps, pick, onPick, all, road: roadOf(props.id, steps) };
  if (side === "left") return <NameRater {...shared} />;
  if (side === "right") return <Names {...shared} />;
  return <div className={styles.both}><NameRater {...shared} /><Names {...shared} /></div>;
}

type Shared = Props & { all: Nickname[]; road: number[] };
const called = (steps: Props["steps"], id: number) => formatName(steps.find((s) => s.id === id)?.name ?? "");

/** The screen of the games: a line for each letter. */
function NameRater({ id, name, picture, steps, road, available, game, ground, pick, onPick, onOpen, all }: Shared) {
  const field = useId();
  const chosen = pick.game ?? game ?? available[available.length - 1];
  const room = longest(chosen), text = [...(pick.name ?? "")].slice(0, room).join(""), letters = [...text], memory = pick.memory ?? "";
  const mine = all.find((n) => n.key === pick.editing), just = all.find((n) => n.key === pick.just);
  const whose = mine?.id ?? id, carried = pick.gone ? undefined : namesOf(all, road)[0], tag = text.trim() || (just ?? carried)?.name;
  const road2 = mine ? roadOf(mine.id, steps) : road;
  const [busy, setBusy] = useState(false);
  // What came of sharing, for the name it was about.
  const [news, setNews] = useState<{ key: string; says: string } | null>(null);
  const share = pick.share ?? !!mine?.shared;
  const save = async () => {
    const clean = text.trim();
    if (!clean || busy) return;
    const key = mine?.key ?? crypto.randomUUID(), stays = !!mine?.shared && share && mine.name === clean;
    setNews(null);
    if (mine?.shared && !stays) {
      setBusy(true);
      const trouble = await takeBack(mine.id, mine.name);
      setBusy(false);
      if (trouble) return setNews({ key, says: `We couldn't take ${mine.name} back from the shared names, so nothing has changed. Try again in a moment.` });
    }
    const next: Nickname = { key, id: whose, name: clean, ...(chosen ? { game: chosen } : {}), ...(memory.trim() ? { memory: memory.trim() } : {}), ...(stays ? { shared: true } : {}) };
    const before = nicknames.get();
    const kept = nicknames.set(before.some((n) => n.key === key) ? before.map((n) => (n.key === key ? next : n)) : [next, ...before]);
    onPick({ just: key, game: chosen, share, failed: !kept });
    if (!SHARING || !share || stays) return;
    const trouble = await shareName(whose, clean);
    if (!trouble) nicknames.set(nicknames.get().map((n) => (n.key === key ? { ...n, shared: true } : n)));
    setNews({ key, says: trouble ? NOT_SHARED[trouble](clean) : `${clean} it is! Others see it once it has been checked.` });
  };
  const told = news && (news.key === pick.just || news.key === pick.editing) ? news.says : null;
  return (
    <form className={styles.rater} onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <div className={styles.stage}>
        <div className={styles.ground}>{ground}</div>
        <i aria-hidden />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={just?.key} src={mine && whose !== id ? homePicture(whose) : picture} alt="" data-hop={just ? "" : undefined} />
      </div>
      <p className={styles.says} aria-live="polite">
        {told ?? (just ? <>{pick.failed ? `Your browser didn't let us save ${just.name}. It's gone once you leave this page.` : road.length > 1 ? `${just.name} it is! The name stays, whatever it evolves into.` : `${just.name} it is! What a great nickname.`}</>
          : mine ? `Let's find a better name for ${mine.name}!` : carried && carried.id !== id ? `${carried.name} the ${name}! Is there another one to name?` : `Give a nickname to your ${name}?`)}
      </p>
      <div className={styles.fields}>
        <label htmlFor={field}>Nickname</label>
        <div className={styles.letters} style={{ "--room": room } as CSSProperties}>
          {Array.from({ length: room }, (_, i) => <span key={i} data-next={i === letters.length || undefined} aria-hidden>{letters[i]}</span>)}
          <input id={field} value={text} onChange={(e) => onPick({ ...pick, just: undefined, name: [...e.target.value].slice(0, room).join("") })} autoComplete="off" autoCapitalize="words" spellCheck={false} enterKeyHint="done" />
        </div>
        <div className={styles.two}>
          <label>Played in
            <select value={chosen} onChange={(e) => onPick({ ...pick, game: e.target.value })}>
              {GAMES.filter((g) => available.includes(g.code) || g.code === chosen).map((g) => <option key={g.code} value={g.code}>{g.name}</option>)}
              {(available.includes("GO") || chosen === "GO") && <option value="GO">Pokémon GO</option>}
            </select>
          </label>
          <label>A memory
            <input value={memory} maxLength={MEMORY} placeholder="Beat the Champion with me" onChange={(e) => onPick({ ...pick, just: undefined, memory: e.target.value })} autoComplete="off" />
          </label>
        </div>
        {SHARING && (
          <label className={styles.share}>
            <input type="checkbox" checked={share} onChange={(e) => onPick({ ...pick, share: e.target.checked })} />
            <span>Share it with other players<small>Sends the name and &ldquo;{called(steps, whose)}&rdquo;, never your memory.</small></span>
          </label>
        )}
        <div className={styles.act}>
          <button type="submit" disabled={!text.trim() || busy}>{mine ? "Change the name" : "Name it"}</button>
          {mine && <button type="button" onClick={() => onPick({})}>Never mind</button>}
        </div>
      </div>
      {road2.length > 1 && (
        <ul className={styles.road} aria-label="Everyone who has this name" data-many={road2.length > 5 || undefined}>
          {road2.map((at) => (
            <li key={at} data-here={at === id || undefined}>
              <button type="button" disabled={at === id} onClick={() => onOpen(at)} title={called(steps, at)} aria-label={at === id ? called(steps, at) : `Open ${called(steps, at)}'s book`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={menuIcon(at)} alt="" />
                <b>{tag ?? called(steps, at)}</b>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}

const FROM: [Famous["from"], string][] = [["games", "In the games"], ["anime", "In the anime"], ["manga", "In the Adventures manga"]];
const gameName = (code: string) => gameOf(code)?.name ?? (code === "GO" ? "Pokémon GO" : null);

/** The reader's own, and those that are famous. */
function Names({ id, name, steps, road, famous, pick, onPick, all }: Shared) {
  const own = namesOf(all, road);
  const [stuck, setStuck] = useState<string | null>(null);
  const letGo = async (n: Nickname) => {
    setStuck(null);
    if (n.shared && await takeBack(n.id, n.name)) return setStuck(`We couldn't take ${n.name} back from the shared names, so it's still here. Try again in a moment.`);
    nicknames.set(nicknames.get().filter((o) => o.key !== n.key));
    // Brought back, it is the reader's alone again.
    onPick({ gone: { ...n, shared: undefined } });
  };
  const ends = steps.filter((s) => road.includes(s.id) && !steps.some((o) => o.fromId === s.id));
  return (
    <section className={styles.names}>
      <div>
        <h4>Your nicknames</h4>
        {own.length > 0 && (
          <ul className={styles.own}>
            {own.map((n) => (
              <li key={n.key} data-new={n.key === pick.just || undefined} data-editing={n.key === pick.editing || undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={homePicture(n.id)} alt={called(steps, n.id)} title={called(steps, n.id)} loading="lazy" />
                <div>
                  <b>{n.name}</b>
                  {n.game && gameName(n.game) && <span>{gameName(n.game)}</span>}
                  {n.memory && <p>{n.memory}</p>}
                  {SHARING && n.shared && <em>Shared</em>}
                </div>
                <button aria-label={`Change ${n.name}`} title="Change" onClick={() => onPick({ editing: n.key, name: n.name, game: n.game, memory: n.memory })}><Pencil size={18} aria-hidden /></button>
                <button aria-label={`Remove ${n.name}`} title="Remove" onClick={() => void letGo(n)}><X size={20} aria-hidden /></button>
              </li>
            ))}
          </ul>
        )}
        {pick.gone && !all.some((n) => n.key === pick.gone!.key) && (
          <p className={styles.gone} role="status">{pick.gone.name} is gone. <button onClick={() => { nicknames.set([pick.gone!, ...all]); onPick({ just: pick.gone!.key }); }}>Bring it back</button></p>
        )}
        {stuck && <p className={styles.gone} role="status">{stuck}</p>}
        {!own.length && !pick.gone && (
          <p className={styles.none}>{ends.some((s) => s.id !== id) ? `Name it once and it keeps that name ${ends.length > 1 ? "whatever it becomes" : `all the way to ${called(steps, ends[0].id)}`}.` : `The names you give ${name} are kept here.`} {SHARING ? "They stay in this browser, unless you share them." : "Only you can see them: they stay in this browser."}</p>
        )}
      </div>
      {SHARING && <Others key={`${road.join()} ${own.filter((n) => n.shared).map((n) => n.key).join()}`} road={road} steps={steps} />}
      {FROM.map(([from, heading]) => {
        const some = famous.filter((f) => f.from === from);
        return some.length > 0 && (
          <div key={from}>
            <h4>{heading}</h4>
            <ul className={styles.famous}>
              {some.map((f) => (
                <li key={`${f.id} ${f.name} ${f.owner}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={menuIcon(f.id)} alt="" loading="lazy" />
                  <p><b>{f.name}</b><span>{f.owner ? `${f.owner}${/s$/.test(f.owner) ? "'" : "'s"} ` : ""}{called(steps, f.id) || name}</span>{f.game && <span>{f.game}</span>}</p>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}

/** What other players call it. */
function Others({ road, steps }: Pick<Shared, "road" | "steps">) {
  const [names, setNames] = useState<SharedName[] | "failed" | null>(null);
  const [told, setTold] = useState<Record<number, "yes" | "no">>({});
  const ids = road.join();
  useEffect(() => {
    let closed = false;
    loadShared(ids.split(",").map(Number)).then((n) => { if (!closed) setNames(n); }, () => { if (!closed) setNames("failed"); });
    return () => { closed = true; };
  }, [ids]);
  const report = async (id: number) => { const trouble = await reportName(id); setTold((all) => ({ ...all, [id]: trouble ? "no" : "yes" })); };
  return (
    <div>
      <h4>From other players</h4>
      {names === null ? <p className={styles.none} role="status">Looking for names&hellip;</p>
        : names === "failed" ? <p className={styles.none}>The shared names can&apos;t be reached right now.</p>
        : !names.length ? <p className={styles.none}>Nobody has shared one yet. Yours could be the first.</p> : (
          <ul className={styles.famous}>
            {names.map((n) => (
              <li key={n.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={menuIcon(n.pokemon)} alt="" loading="lazy" />
                <p><b>{n.name}</b><span role="status">{told[n.id] === "yes" ? "Reported, thank you" : told[n.id] === "no" ? "Couldn't report it, try again" : `${called(steps, n.pokemon)}, ${n.givers === 1 ? "1 player" : `${n.givers} players`}`}</span></p>
                <button aria-label={`Report ${n.name}`} title="Report this name" disabled={told[n.id] === "yes"} onClick={() => void report(n.id)}><Flag size={17} aria-hidden /></button>
              </li>
            ))}
          </ul>
        )}
    </div>
  );
}
