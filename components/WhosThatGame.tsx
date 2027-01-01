"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Check, ChevronDown, Eye, Music, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { playBook, soundSwitch } from "@/lib/bookSounds";
import { caughtIn } from "@/lib/caught";
import { DEX_REGIONS, dexRegionOf } from "@/lib/dexRegions";
import { GAME_DEXES, dexFrom } from "@/lib/gameDexes";
import { homePicture, menuIcon } from "@/lib/menuIcons";
import { TYPE_COLOR, typeIconUrl } from "@/lib/typeColors";
import { cryUrl } from "@/lib/typeWorlds";
import { isName, newRound, playersFrom, scoreOf, TRIES, type Clue, type Player, type Round, type Way } from "@/lib/whosThat";
import { game } from "@/lib/whosThatGame";
import { goodbye, goOff } from "./leave";
import { Ball, useCaught } from "./Caught";
import RegionWall from "./RegionWall";
import shelf from "./Shelf.module.css";
import bar from "./CardBar.module.css";
import { MusicButton } from "./Music";
import styles from "./WhosThatGame.module.css";

const SPLASH = ["M52.3 3.6L57.7 18.0L66.3 13.5L69.9 21.2L85.5 14.8L80.7 29.1L89.4 32.8L83.1 42.4L98.5 47.9L85.7 55.1L86.9 62.5L78.7 66.1L84.5 78.9L72.3 77.0L74.2 93.8L61.7 85.2L55.6 91.6L48.3 83.9L38.9 96.2L35.3 82.9L27.3 82.9L26.6 73.2L9.1 77.8L17.9 64.0L7.1 59.9L12.9 51.6L10.9 44.4L17.9 39.1L8.2 26.5L22.4 26.9L23.0 17.2L34.1 21.2L34.3 2.5L45.3 15.3z", "M52.0 9.1L56.7 21.8L64.3 17.9L67.5 24.7L81.2 19.0L77.0 31.7L84.7 34.8L79.1 43.3L92.6 48.2L81.4 54.5L82.5 61.0L75.2 64.2L80.4 75.4L69.6 73.8L71.3 88.5L60.3 81.0L55.0 86.6L48.5 79.8L40.3 90.7L37.1 79.0L30.0 79.0L29.5 70.4L14.0 74.5L21.8 62.3L12.3 58.7L17.4 51.4L15.6 45.1L21.7 40.4L13.2 29.3L25.7 29.6L26.2 21.1L36.0 24.7L36.2 8.2L45.9 19.5z"];
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

let voice: HTMLAudioElement | undefined;
function call(id: number) {
  voice?.pause();
  voice = new Audio(cryUrl(null, id));
  voice.volume = 0.4;
  voice.play().catch(() => {});
}

export default function WhosThatGame({ players: all }: { players: Player[] }) {
  const { round, best, settings } = useSyncExternalStore(game.subscribe, game.get, game.none);
  const caughtList = useCaught(), caught = useMemo(() => caughtIn(caughtList, ""), [caughtList]);
  const names = useMemo(() => new Map(all.map((p) => [p.id, p.name])), [all]);
  const sounds = useSyncExternalStore(soundSwitch.subscribe, soundSwitch.on, () => true);
  // Shown until "Next": the question just answered.
  const [at, setAt] = useState(() => 0);
  const here = round ? Math.min(at, round.questions.length) : 0;

  const start = (next: Partial<Pick<Round, "from" | "clue" | "way">> = {}) => {
    const want = { ...settings, ...next };
    let players = playersFrom(all, want.from, caught);
    if (!players.length) players = playersFrom(all, want.from = "", caught);
    game.start(newRound(all, players, want, Math.random, round?.questions.map((q) => q.id)));
    setAt(0);
    const first = game.get().round?.questions[0];
    if (want.clue === "cry" && first) call(first.id);
  };
  // The first round, or the one that was left to look into a book.
  const begun = useRef(false);
  useEffect(() => {
    if (begun.current) return;
    begun.current = true;
    const left = game.get().round;
    if (left && left.answers.length < left.questions.length) {
      // Back at the one that was just looked up.
      setTimeout(() => setAt(Math.max(0, left.answers.length - 1)), 0);
      return;
    }
    if (left) return void setTimeout(() => setAt(left.questions.length), 0);
    const want = game.get().settings, players = playersFrom(all, want.from, caught);
    game.start(newRound(all, players.length ? players : all, { ...want, from: players.length ? want.from : "" }));
  }, [all, caught]);

  const question = round?.questions[here], answer = round?.answers[here], who = question && all.find((p) => p.id === question.id);
  const over = !!round && here >= round.questions.length;
  const region = DEX_REGIONS.find((r) => r.name === settings.from), dex = region ? null : dexFrom(settings.from);
  const land = answer && who ? dexRegionOf(who.id).name : region?.name ?? dex?.part.map ?? "Kanto";

  function say(right: boolean, picked?: number) {
    if (!round || !who || answer) return;
    game.answer({ right, picked });
    playBook(right ? "right" : "wrong");
    if (sounds) setTimeout(() => call(who.id), right ? 650 : 350);
  }
  function next() {
    if (!round) return;
    const following = round.questions[here + 1];
    setAt(here + 1);
    playBook("page");
    if (following && round.clue === "cry") call(following.id);
  }
  // 1 to 4 pick a name; Enter is on "Next" already.
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest("input")) return;
      document.querySelector<HTMLElement>(`[data-key="${CSS.escape(e.key)}"]`)?.click();
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, []);

  return (
    <div className={`${shelf.room} ${styles.room}`} style={{ "--wall": (region ?? dex?.dex ?? DEX_REGIONS[0]).color } as CSSProperties}>
      <RegionWall region={land} />
      <header className={`${shelf.bar} ${bar.bar}`}>
        <div data-keys className={`${shelf.row} ${styles.row}`}>
          <Link href="/" className={shelf.back} title="Back to menu" aria-label="Back to menu"><ArrowLeft size={22} aria-hidden /></Link>
          <h1 aria-label="Who's That Pokémon?">Who&apos;s That<span> Pokémon</span>?</h1>
          <FromMenu from={settings.from} caught={caught.size} total={all.length} onPick={(from) => start({ from })} />
          <Switch<Clue> label="Clue" value={settings.clue} options={[["shape", "Shape"], ["cry", "Cry"]]} onPick={(clue) => goOff(document.querySelector("main"), () => start({ clue }))} />
          <Switch<Way> label="How to answer" value={settings.way} options={[["pick", "Four names"], ["type", "Type it"]]} onPick={(way) => goOff(document.querySelector("main"), () => start({ way }))} />
          <MusicButton />
          <button className={shelf.sound} aria-pressed={sounds} aria-label="Sounds" title={sounds ? "Turn sounds off" : "Turn sounds on"} onClick={() => { soundSwitch.set(!sounds); playBook("page"); }}>
            {sounds ? <Volume2 size={21} aria-hidden /> : <VolumeX size={21} aria-hidden />}
          </button>
        </div>
      </header>

      <main className={styles.main}>
        {round && (
          <div className={styles.score}>
            <ol aria-label={`${scoreOf(round)} right so far`}>
              {round.questions.map((q, i) => <li key={q.id} data-now={i === here || undefined} data-wrong={(round.answers[i] && !round.answers[i].right) || undefined}><Ball full={round.answers[i]?.right} /></li>)}
            </ol>
            <p>{best > 0 && <>Best <b>{best}</b></>}</p>
          </div>
        )}
        {round && over ? (
          <Results round={round} names={names} best={best} onAgain={() => start()} />
        ) : (
          <div className={styles.game}>
            <Stage key={question?.id ?? "none"} who={who} clue={round?.clue ?? "shape"} answered={!!answer} right={answer?.right} />
            <section className={styles.side}>
              <h2 aria-live="polite" data-found={!!answer || undefined}>{answer && who ? <><small>{answer.right ? "It's" : "It was"}</small>{who.name}!</> : <><small>Who&apos;s that</small>Pokémon?</>}</h2>
              {round && question && who && (round.way === "pick"
                ? <Names key={question.id} question={question} names={names} picked={answer?.picked} answered={!!answer} onPick={(id) => say(id === question.id, id)} />
                : <Typing key={question.id} who={who} names={names} answered={answer} onAnswer={say} />)}
              {answer && who && (
                <div className={styles.after}>
                  <p>{who.genus}{who.types.map((t) => (
                    <span key={t} style={{ "--t": TYPE_COLOR[t] } as CSSProperties}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={typeIconUrl(t)} alt="" />{t}
                    </span>
                  ))}</p>
                  <div>
                    <button className={styles.go} onClick={next} autoFocus>{here + 1 < round!.questions.length ? "Next Pokémon" : "See your score"}</button>
                    <Link href={`/pokedex#${who.id}`}><BookOpen size={20} aria-hidden />Open its book</Link>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

/** Its shape, or only its cry. Once answered it steps into the light. */
function Stage({ who, clue, answered, right }: { who?: Player; clue: Clue; answered: boolean; right?: boolean }) {
  const [peeked, setPeeked] = useState(false), [heard, setHeard] = useState(clue === "cry");
  const picture = useRef<HTMLImageElement>(null);
  const seen = clue === "shape" || peeked || answered;
  useEffect(() => {
    if (!answered || still()) return;
    picture.current?.animate(right ? [
      { transform: "none" }, { transform: "scale(1.08, .88)", offset: 0.14 }, { transform: "translateY(-14%) scale(.96, 1.06)", offset: 0.42 },
      { transform: "scale(1.06, .92)", offset: 0.72 }, { transform: "none" },
    ] : [{ transform: "scale(.94)" }, { transform: "none" }], { duration: right ? 620 : 320, easing: "ease-out" });
  }, [answered, right]);
  const hear = () => { if (who) call(who.id); setHeard(true); };
  return (
    <div className={styles.stage} data-answered={answered || undefined} style={{ "--c": answered && who ? TYPE_COLOR[who.types[0]] : undefined } as CSSProperties}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d={SPLASH[0]} /><path d={SPLASH[1]} /></svg>
      {who && seen && (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={picture} src={homePicture(who.id)} alt={answered ? who.name : "The dark shape of a Pokémon"} draggable={false} />
      )}
      {who && !seen && <button className={styles.listen} onClick={hear}><Music size={54} aria-hidden /><span>Hear its cry</span></button>}
      {who && seen && <button className={styles.hint} onClick={hear}><Music size={19} aria-hidden />{heard || answered ? "Hear it again" : "Hear its cry"}</button>}
      {who && !seen && <button className={styles.hint} onClick={() => setPeeked(true)}><Eye size={19} aria-hidden />Show its shape</button>}
    </div>
  );
}

function Names({ question, names, picked, answered, onPick }: { question: Round["questions"][number]; names: Map<number, string>; picked?: number; answered: boolean; onPick: (id: number) => void }) {
  return (
    <div className={styles.names} role="group" aria-label="Which one is it?">
      {question.names.map((id, i) => (
        <button key={id} data-key={i + 1} disabled={answered} data-right={(answered && id === question.id) || undefined} data-wrong={(answered && id === picked && id !== question.id) || undefined} onClick={() => onPick(id)}>
          <kbd aria-hidden>{i + 1}</kbd><span>{names.get(id)}</span>
          {answered && id === question.id && <Check size={24} strokeWidth={3} aria-hidden />}
          {answered && id === picked && id !== question.id && <X size={24} strokeWidth={3} aria-hidden />}
        </button>
      ))}
    </div>
  );
}

function Typing({ who, names, answered, onAnswer }: { who: Player; names: Map<number, string>; answered?: { right: boolean }; onAnswer: (right: boolean) => void }) {
  const [text, setText] = useState(""), [wrong, setWrong] = useState<string[]>([]), [hints, setHints] = useState(0);
  const field = useRef<HTMLInputElement>(null);
  const left = TRIES - wrong.length;
  function guess() {
    if (!text.trim() || answered) return;
    if (isName(text, who.id, names)) return onAnswer(true);
    const next = [...wrong, text.trim()];
    setWrong(next);
    setText("");
    if (next.length >= TRIES) return onAnswer(false);
    playBook("land");
    field.current?.focus();
    if (!still()) field.current?.parentElement?.animate([0, -9, 8, -6, 4, 0].map((x) => ({ translate: `${x}px 0` })), { duration: 340 });
  }
  if (answered) return null;
  return (
    <form className={styles.typing} onSubmit={(e) => { e.preventDefault(); guess(); }}>
      <div><input ref={field} value={text} onChange={(e) => setText(e.target.value)} placeholder="Its name" aria-label="Its name" maxLength={20} autoFocus autoComplete="off" autoCorrect="off" spellCheck={false} /><button className={styles.go}>Guess</button></div>
      <p role="status">{wrong.length > 0 ? <>Not {wrong[wrong.length - 1]}. {left} {left === 1 ? "try" : "tries"} left.</> : "Small spelling slips are fine."}</p>
      {hints > 0 && <p className={styles.hinted}>{hints > 1 && <i>Starts with <b>{who.name[0]}</b>, {who.name.replace(/[^\p{L}\p{N}♀♂]/gu, "").length} letters. </i>}{who.types.map((t) => (
        <span key={t} style={{ "--t": TYPE_COLOR[t] } as CSSProperties}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={typeIconUrl(t)} alt="" />{t}
        </span>
      ))}</p>}
      <div className={styles.helps}>
        <button type="button" disabled={hints > 1} onClick={() => setHints(hints + 1)}>{hints ? "Another hint" : "Give me a hint"}</button>
        <button type="button" onClick={() => onAnswer(false)}>I don&apos;t know</button>
      </div>
    </form>
  );
}

function Results({ round, names, best, onAgain }: { round: Round; names: Map<number, string>; best: number; onAgain: () => void }) {
  const score = scoreOf(round), of = round.questions.length;
  return (
    <section className={styles.results}>
      <h2><small>You knew</small>{score} of {of}</h2>
      <p>{score === of ? "Every single one!" : score >= best && score > 0 ? "That's your best so far." : `Your best is ${best}.`}</p>
      <button className={styles.go} onClick={onAgain} autoFocus><RotateCcw size={20} aria-hidden />Play again</button>
      <ul>
        {round.questions.map((q, i) => (
          <li key={q.id}>
            <Link href={`/pokedex#${q.id}`} data-right={round.answers[i]?.right || undefined} title={`Open ${names.get(q.id)}'s book`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={homePicture(q.id)} alt="" /><span>{names.get(q.id)}</span><Ball full={round.answers[i]?.right} />
              <span className="sr-only">{round.answers[i]?.right ? ", right" : ", missed"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Switch<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: [T, string][]; onPick: (value: T) => void }) {
  return (
    <div data-switch className={styles.switch} role="group" aria-label={label}>
      {options.map(([key, name]) => <button key={key} aria-pressed={value === key} onClick={() => value !== key && onPick(key)}>{name}</button>)}
    </div>
  );
}

function FromMenu({ from, caught, total, onPick }: { from: string; caught: number; total: number; onPick: (from: string) => void }) {
  const [open, setOpen] = useState(false), ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  const pick = (next: string) => { setOpen(false); ref.current?.querySelector("button")?.focus(); if (next !== from) onPick(next); };
  const dex = GAME_DEXES.find((d) => d.code === from);
  return (
    <div className={styles.from} ref={ref} onKeyDown={(e) => { if (e.key === "Escape" && open) { setOpen(false); ref.current?.querySelector("button")?.focus(); } }}>
      <button className={shelf.tool} aria-expanded={open} onClick={() => setOpen(!open)}>{from === "caught" ? "Your caught" : dex ? dex.games : from || "Everyone"}<ChevronDown size={18} aria-hidden /></button>
      {open && (
        <div ref={goodbye} className={styles.menu} role="group" aria-label="Who to ask">
          <button aria-pressed={!from} onClick={() => pick("")}>Everyone<small>{total}</small></button>
          <button aria-pressed={from === "caught"} disabled={!caught} onClick={() => pick("caught")}><Ball full={caught > 0} />{caught ? "Your caught" : "No one caught yet"}{caught > 0 && <small>{caught}</small>}</button>
          <h3>Regions</h3>
          {DEX_REGIONS.map((r) => (
            <button key={r.name} aria-pressed={from === r.name} onClick={() => pick(r.name)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={menuIcon(r.hosts[0])} alt="" />{r.name}
            </button>
          ))}
          <h3>Games</h3>
          {GAME_DEXES.map((d) => <button key={d.code} aria-pressed={from === d.code} onClick={() => pick(d.code)} title={d.games} aria-label={d.games}><b style={{ background: d.color }}>{d.code}</b></button>)}
        </div>
      )}
    </div>
  );
}
